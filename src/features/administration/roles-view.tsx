"use client";

import React, { useState } from "react";
import { Shield } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ModuleRouteTabs } from "@/components/navigation/module-tabs";
import { RoleGuard } from "@/components/shared/role-guard";
import { PermissionGate } from "@/components/shared/permission-gate";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ADMIN_TABS } from "@/features/administration/admin-settings-view";
import { ALL_PERMISSIONS, ROLE_DEFINITIONS } from "@/config/permissions";
import type { Permission, UserRole } from "@/types/entities";

const ROLE_KEYS = Object.keys(ROLE_DEFINITIONS) as UserRole[];

export function RolesPermissionsView() {
  const [matrix, setMatrix] = useState<Record<UserRole, Permission[]>>(() => {
    const initial = {} as Record<UserRole, Permission[]>;
    for (const r of ROLE_KEYS) {
      initial[r] = [...ROLE_DEFINITIONS[r].permissions];
    }
    return initial;
  });

  const togglePermission = (role: UserRole, permission: Permission) => {
    if (role === "director") {
      toast.info("Director role retains full system access.");
      return;
    }
    setMatrix((prev) => {
      const current = prev[role];
      const exists = current.includes(permission);
      return {
        ...prev,
        [role]: exists ? current.filter((p) => p !== permission) : [...current, permission],
      };
    });
  };

  return (
    <RoleGuard requiredPermission="roles:view">
      <div className="space-y-6">
        <PageHeader
          title="Roles & Permissions"
          subtitle="Presentation permission matrix for all 7 Premier Properties roles. Authoritative enforcement is handled by the backend."
          icon={<Shield className="h-5 w-5" aria-hidden="true" />}
          actions={
            <PermissionGate permission="roles:write">
              <Button
                variant="gold"
                onClick={() =>
                  toast.success("Role matrix updated in mock preview (backend API integration pending)")
                }
              >
                Save Matrix
              </Button>
            </PermissionGate>
          }
        />

        <ModuleRouteTabs items={ADMIN_TABS} ariaLabel="Administration sections" />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {ROLE_KEYS.map((roleKey) => (
            <Card key={roleKey} className="p-4">
              <p className="text-sm font-semibold text-[#0B1F3B]">
                {ROLE_DEFINITIONS[roleKey].label}
              </p>
              <p className="mt-1 text-xs text-[#8A8F98] line-clamp-2">
                {ROLE_DEFINITIONS[roleKey].description}
              </p>
              <p className="mt-3 text-xs font-semibold text-[#B08D57]">
                {matrix[roleKey].length} / {ALL_PERMISSIONS.length} permissions enabled
              </p>
            </Card>
          ))}
        </div>

        <Card className="p-5">
          <div
            tabIndex={0}
            role="region"
            aria-label="Roles and permissions matrix"
            className="table-scroll-region"
          >
            <table className="w-full min-w-[820px] border-separate border-spacing-0 text-left text-xs">
              <thead>
                <tr className="bg-[#F4EFE6]">
                  <th scope="col" className="sticky left-0 z-10 rounded-l-lg bg-[#F4EFE6] px-4 py-3 font-semibold text-[#0B1F3B]">
                    Module / Permission
                  </th>
                  {ROLE_KEYS.map((rk, idx) => (
                    <th
                      key={rk}
                      scope="col"
                      className={`px-3 py-3 text-center font-semibold text-[#5C5346] ${
                        idx === ROLE_KEYS.length - 1 ? "rounded-r-lg" : ""
                      }`}
                    >
                      {ROLE_DEFINITIONS[rk].label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4]">
                {ALL_PERMISSIONS.map((perm) => (
                  <tr key={perm.key} className="hover:bg-[#FAF7F2]">
                    <td className="sticky left-0 border-b border-[#F0ECE4] bg-white px-4 py-2.5">
                      <span className="font-semibold text-[#0B1F3B]">{perm.module}</span>
                      <span className="mx-1.5 text-[#8A8F98]">·</span>
                      <span className="text-[#5C5346]">{perm.label}</span>
                    </td>
                    {ROLE_KEYS.map((rk) => {
                      const checked = matrix[rk].includes(perm.key);
                      return (
                        <td
                          key={rk}
                          className="border-b border-[#F0ECE4] px-3 py-2.5 text-center"
                        >
                          <div className="flex justify-center">
                            <Checkbox
                              checked={checked}
                              disabled={rk === "director"}
                              onCheckedChange={() => togglePermission(rk, perm.key)}
                              aria-label={`${ROLE_DEFINITIONS[rk].label}: ${perm.label}`}
                            />
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </RoleGuard>
  );
}
