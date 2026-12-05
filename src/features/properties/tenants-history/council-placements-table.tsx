"use client";

import React from "react";
import { Landmark, Pencil } from "lucide-react";
import { EmptyState } from "@/components/shared/state-views";
import { PermissionGate } from "@/components/shared/permission-gate";
import {
  formatGBPMonthly,
  type PropertyTenantRecord,
} from "@/features/properties/tenants-history/types";
import { formatDate } from "@/lib/utils";

interface CouncilPlacementsTableProps {
  placements: PropertyTenantRecord[];
  onEdit: (placement: PropertyTenantRecord) => void;
}

export function CouncilPlacementsTable({
  placements,
  onEdit,
}: CouncilPlacementsTableProps) {
  if (placements.length === 0) {
    return (
      <EmptyState
        title="No council placements"
        description="No council-backed placements are currently assigned to this property."
      />
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Council placements table"
      className="table-scroll-region rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
    >
      <table className="w-full min-w-[820px] border-separate border-spacing-0 text-sm">
        <caption className="sr-only">Council placements for this property</caption>
        <thead>
          <tr className="bg-[#E5E5E5]">
            <th scope="col" className="rounded-l-lg px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Unit
            </th>
            <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Tenant / Placement Name
            </th>
            <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Council Authority
            </th>
            <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Move-in Date
            </th>
            <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Placement End Date
            </th>
            <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Rent Amount
            </th>
            <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Placement Status
            </th>
            <th scope="col" className="rounded-r-lg px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {placements.map((placement) => (
            <tr key={placement.id} className="transition-colors hover:bg-[#FAF8F4]">
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center text-[#1F2937] whitespace-nowrap">
                {placement.unit}
              </td>
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center font-medium text-[#1F2937] whitespace-nowrap">
                {placement.tenantName}
              </td>
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center text-[#2F2F2F] whitespace-nowrap">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F4EFE6] px-2.5 py-0.5 text-xs font-medium text-[#5C5346]">
                  <Landmark className="h-3.5 w-3.5 text-[#B08D57]" aria-hidden="true" />
                  {placement.councilAuthority || "Local Housing Authority"}
                </span>
              </td>
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center text-[#2F2F2F] whitespace-nowrap">
                {formatDate(placement.moveInDate)}
              </td>
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center text-[#2F2F2F] whitespace-nowrap">
                {formatDate(placement.leaseEndDate)}
              </td>
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center font-medium text-[#1F2937] whitespace-nowrap">
                {formatGBPMonthly(placement.rentAmount)}
              </td>
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center whitespace-nowrap">
                <span className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#2E7D32]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2E7D32]" aria-hidden="true" />
                  {placement.status}
                </span>
              </td>
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center">
                <PermissionGate
                  permission="tenants:write"
                  fallback={<span className="text-xs text-[#8A8F98]">–</span>}
                >
                  <button
                    type="button"
                    onClick={() => onEdit(placement)}
                    aria-label={`Edit placement for ${placement.tenantName}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#2F2F2F] transition-colors hover:bg-[#F4EFE6] hover:text-[#0B1F3B] cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                </PermissionGate>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
