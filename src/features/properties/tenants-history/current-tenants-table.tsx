"use client";

import React from "react";
import { Check, Clock, Pencil } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/shared/state-views";
import { PermissionGate } from "@/components/shared/permission-gate";
import {
  formatGBPExact,
  formatGBPMonthly,
  type PropertyTenantRecord,
} from "@/features/properties/tenants-history/types";
import { cn, formatDate } from "@/lib/utils";

interface CurrentTenantsTableProps {
  tenants: PropertyTenantRecord[];
  selectedIds: string[];
  onToggleSelectAll: () => void;
  onToggleSelectOne: (id: string) => void;
  onEdit: (tenant: PropertyTenantRecord) => void;
}

export function CurrentTenantsTable({
  tenants,
  selectedIds,
  onToggleSelectAll,
  onToggleSelectOne,
  onEdit,
}: CurrentTenantsTableProps) {
  const allSelected =
    tenants.length > 0 && tenants.every((t) => selectedIds.includes(t.id));
  const someSelected =
    !allSelected && tenants.some((t) => selectedIds.includes(t.id));

  if (tenants.length === 0) {
    return (
      <EmptyState
        title="No current tenants"
        description="Assign a private tenant or council placement to this property to track their lease and rent."
      />
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Current tenants table"
      className="table-scroll-region rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
    >
      <table className="w-full min-w-[920px] border-separate border-spacing-0 text-sm">
        <caption className="sr-only">Current tenants for this property</caption>
        <thead>
          <tr className="bg-[#E5E5E5]">
            <th scope="col" className="w-12 rounded-l-lg px-4 py-3 text-center">
              <div className="flex justify-center">
                <Checkbox
                  checked={allSelected ? true : someSelected ? "indeterminate" : false}
                  onCheckedChange={onToggleSelectAll}
                  aria-label="Select all current tenants"
                />
              </div>
            </th>
            <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Unit
            </th>
            <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Tenant Name
            </th>
            <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Type
            </th>
            <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Move-in Date
            </th>
            <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Lease End
            </th>
            <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Rent Amount
            </th>
            <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Balance
            </th>
            <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#1F2937]">
              E-Signature
            </th>
            <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Status
            </th>
            <th scope="col" className="rounded-r-lg px-3 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {tenants.map((tenant) => {
            const isSelected = selectedIds.includes(tenant.id);
            return (
              <tr
                key={tenant.id}
                className={cn(
                  "transition-colors hover:bg-[#FAF8F4]",
                  isSelected && "bg-[#F4EFE6]/60"
                )}
              >
                <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center">
                  <div className="flex justify-center">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onToggleSelectOne(tenant.id)}
                      aria-label={`Select ${tenant.tenantName}`}
                    />
                  </div>
                </td>
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-[#1F2937] whitespace-nowrap">
                  {tenant.unit}
                </td>
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center font-medium text-[#1F2937] whitespace-nowrap">
                  {tenant.tenantName}
                </td>
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-[#2F2F2F] whitespace-nowrap">
                  {tenant.type}
                </td>
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-[#2F2F2F] whitespace-nowrap">
                  {formatDate(tenant.moveInDate)}
                </td>
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-[#2F2F2F] whitespace-nowrap">
                  {formatDate(tenant.leaseEndDate)}
                </td>
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center font-medium text-[#1F2937] whitespace-nowrap">
                  {formatGBPMonthly(tenant.rentAmount)}
                </td>
                <td
                  className={cn(
                    "border-b border-[#EFECE6] px-3 py-3.5 text-center font-medium whitespace-nowrap",
                    tenant.balance > 0 ? "text-[#C62828]" : "text-[#1F2937]"
                  )}
                >
                  {formatGBPExact(tenant.balance)}
                </td>
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center whitespace-nowrap">
                  {tenant.eSignature === "Signed" ? (
                    <span className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#1F2937]">
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#2E7D32] text-white">
                        <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                      </span>
                      Signed
                    </span>
                  ) : (
                    <span className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-amber-700">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      Pending
                    </span>
                  )}
                </td>
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center whitespace-nowrap">
                  <span
                    className={cn(
                      "inline-flex items-center justify-center gap-1.5 text-xs font-medium",
                      tenant.status === "Active"
                        ? "text-[#2E7D32]"
                        : tenant.status === "Arrears"
                          ? "text-[#C62828]"
                          : "text-amber-700"
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        tenant.status === "Active"
                          ? "bg-[#2E7D32]"
                          : tenant.status === "Arrears"
                            ? "bg-[#C62828]"
                            : "bg-amber-600"
                      )}
                      aria-hidden="true"
                    />
                    {tenant.status}
                  </span>
                </td>
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center">
                  <PermissionGate
                    permission="tenants:write"
                    fallback={<span className="text-xs text-[#8A8F98]">–</span>}
                  >
                    <button
                      type="button"
                      onClick={() => onEdit(tenant)}
                      aria-label={`Edit ${tenant.tenantName}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#2F2F2F] transition-colors hover:bg-[#F4EFE6] hover:text-[#0B1F3B] cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </PermissionGate>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
