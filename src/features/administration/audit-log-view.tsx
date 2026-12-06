"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft, FileText } from "lucide-react";
import { ModuleRouteTabs } from "@/components/navigation/module-tabs";
import { RoleGuard } from "@/components/shared/role-guard";
import { ADMIN_TABS } from "@/features/administration/admin-settings-view";
import { AuditLogPanel } from "@/features/administration/components/audit-log-panel";

export function AuditLogView() {
  return (
    <RoleGuard requiredPermission="admin:view">
      <div className="space-y-5">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 font-medium text-[#64748B] transition-colors hover:text-[#102541]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Admin
          </Link>
          <span className="text-[#9CA3AF]">/</span>
          <span className="font-semibold text-[#102541]">Activity / Audit Log</span>
        </nav>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#B8955C]/25 bg-[#F7EFE1] text-[#B8955C]">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#102541] sm:text-[28px]">
              Activity / Audit Log
            </h1>
            <p className="mt-0.5 text-sm text-[#64748B]">
              Review read-only system, employee, permission, and branch audit events.
            </p>
          </div>
        </div>

        <ModuleRouteTabs items={ADMIN_TABS} ariaLabel="Administration sections" />

        <AuditLogPanel />
      </div>
    </RoleGuard>
  );
}
