"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/hooks/use-permissions";
import type { Permission, UserRole } from "@/types/entities";

interface RoleGuardProps {
  allowedRoles?: UserRole[];
  requiredPermission?: Permission;
  children: React.ReactNode;
}

/**
 * Presentation-level route/section guard.
 * Authoritative access control is enforced by the separate backend API.
 */
export function RoleGuard({
  allowedRoles,
  requiredPermission,
  children,
}: RoleGuardProps) {
  const { hasRole, can, role } = usePermissions();

  const roleOk = allowedRoles ? hasRole(allowedRoles) : true;
  const permOk = requiredPermission ? can(requiredPermission) : true;

  if (!roleOk || !permOk) {
    return (
      <div className="mx-auto my-12 max-w-lg rounded-xl border border-[#E5E0D8] bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#F4EFE6] text-[#B08D57]">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold text-[#0B1F3B]">Restricted View</h2>
        <p className="mt-2 text-sm text-[#8A8F98]">
          Your current preview role (<span className="font-medium text-[#2F2F2F]">{role ?? "Guest"}</span>)
          does not have access to this module. Switch preview role from your profile menu or return to the dashboard.
        </p>
        <div className="mt-6 flex justify-center">
          <Button asChild>
            <Link href="/dashboard">Return to Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
