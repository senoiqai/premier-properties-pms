"use client";

import React from "react";
import { Eye } from "lucide-react";
import { EmptyState } from "@/components/shared/state-views";
import type { PreviousTenantRecord } from "@/features/properties/tenants-history/types";
import { formatDate } from "@/lib/utils";

interface PreviousTenantsTableProps {
  records: PreviousTenantRecord[];
  onViewDetails: (record: PreviousTenantRecord) => void;
}

export function PreviousTenantsTable({
  records,
  onViewDetails,
}: PreviousTenantsTableProps) {
  if (records.length === 0) {
    return (
      <EmptyState
        title="No previous tenant records"
        description="Completed and historical tenancies for this property will appear here."
      />
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Previous tenants table"
      className="table-scroll-region rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
    >
      <table className="w-full min-w-[680px] border-separate border-spacing-0 text-sm">
        <caption className="sr-only">Previous tenants for this property</caption>
        <thead>
          <tr>
            <th scope="col" className="border-b border-[#EFECE6] px-4 py-3 text-left text-xs font-semibold text-[#1F2937]">
              Tenant Name
            </th>
            <th scope="col" className="border-b border-[#EFECE6] px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Unit
            </th>
            <th scope="col" className="border-b border-[#EFECE6] px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Move-in Date
            </th>
            <th scope="col" className="border-b border-[#EFECE6] px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Move-out Date
            </th>
            <th scope="col" className="border-b border-[#EFECE6] px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Tenancy Status
            </th>
            <th scope="col" className="border-b border-[#EFECE6] px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.id} className="transition-colors hover:bg-[#FAF8F4]">
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-left font-medium text-[#1F2937] whitespace-nowrap">
                {record.tenantName}
              </td>
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center text-[#2F2F2F] whitespace-nowrap">
                {record.unit}
              </td>
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center text-[#2F2F2F] whitespace-nowrap">
                {formatDate(record.moveInDate)}
              </td>
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center text-[#2F2F2F] whitespace-nowrap">
                {formatDate(record.moveOutDate)}
              </td>
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center font-medium text-[#2F2F2F] whitespace-nowrap">
                {record.tenancyStatus}
              </td>
              <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center">
                <button
                  type="button"
                  onClick={() => onViewDetails(record)}
                  aria-label={`View details for ${record.tenantName}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#2F2F2F] transition-colors hover:bg-[#F4EFE6] hover:text-[#0B1F3B] cursor-pointer"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
