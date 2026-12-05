"use client";

import React, { useState } from "react";
import { Building2, Eye, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTenantsStore } from "@/features/tenants/context/tenants-store-context";
import type { TenancyHistoryRecord } from "@/features/tenants/data/tenants-module-data";
import { cn } from "@/lib/utils";

export function TenantHistoryView({ tenantId }: { tenantId: string }) {
  const { getTenantById } = useTenantsStore();
  const tenant = getTenantById(tenantId);

  const [selectedRecord, setSelectedRecord] = useState<TenancyHistoryRecord | null>(null);

  if (!tenant) return null;

  return (
    <div className="space-y-5">
      {/* Top Card: Tenancy History (Read-Only) */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center gap-2.5 text-[#111827]">
          <Building2 className="h-6 w-6 text-[#1E242E]" aria-hidden="true" />
          <h2 className="text-lg font-bold">Tenancy History</h2>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#EEF0F4]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E8EDF3] bg-[#F7F8FA] text-[#111827]">
                <th className="px-4 py-3.5 font-semibold">Period</th>
                <th className="px-4 py-3.5 text-center font-semibold">Property / Unit</th>
                <th className="px-4 py-3.5 text-center font-semibold">Tenancy Type</th>
                <th className="px-4 py-3.5 text-center font-semibold">Rent</th>
                <th className="px-4 py-3.5 text-center font-semibold">Status</th>
                <th className="px-4 py-3.5 text-center font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0F4]">
              {tenant.tenancyHistory.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-[#FAF8F4]">
                  <td className="px-4 py-4 font-medium text-[#1E242E]">{row.period}</td>
                  <td className="px-4 py-4 text-center text-[#252B35]">
                    {row.propertyUnit}
                  </td>
                  <td className="px-4 py-4 text-center text-[#252B35]">
                    {row.tenancyType}
                  </td>
                  <td className="px-4 py-4 text-center text-[#252B35]">
                    {row.rentLabel}
                  </td>
                  <td className="px-4 py-4 text-center font-medium text-[#252B35]">
                    {row.status}
                  </td>
                  <td className="px-4 py-4 text-center">
                    <button
                      type="button"
                      onClick={() => setSelectedRecord(row)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] transition-colors hover:text-[#102541] cursor-pointer"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom Card: Record History Timeline */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center gap-2.5 text-[#111827]">
          <History className="h-6 w-6 text-[#1E242E]" aria-hidden="true" />
          <h2 className="text-lg font-bold">Record History</h2>
        </div>

        <ol className="relative space-y-0">
          {tenant.recordHistory.map((event, index) => {
            const isLast = index === tenant.recordHistory.length - 1;
            return (
              <li
                key={event.id}
                className={cn(
                  "relative flex items-center justify-between gap-4 py-3.5 pl-7",
                  !isLast && "border-b border-[#EEF0F4]"
                )}
              >
                {/* Vertical connector line segment */}
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[4px] top-6 bottom-[-14px] w-px bg-[#6B7280]"
                  />
                )}

                {/* Timeline status dot */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full",
                    event.recorded
                      ? "bg-[#15803D]"
                      : "border-2 border-[#4B5563] bg-white"
                  )}
                />

                <span className="text-sm font-medium text-[#111827]">{event.label}</span>
                <span
                  className={cn(
                    "shrink-0 text-sm font-medium",
                    event.recorded ? "text-[#111827]" : "text-[#4B5563]"
                  )}
                >
                  {event.dateLabel}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Strictly Read-Only Historical Tenancy Record Modal */}
      <Dialog
        open={selectedRecord !== null}
        onOpenChange={(open) => !open && setSelectedRecord(null)}
      >
        <DialogContent className="max-w-md">
          {selectedRecord && (
            <>
              <DialogHeader>
                <DialogTitle>Historical Tenancy Record</DialogTitle>
                <DialogDescription>
                  Read-only archive entry for {tenant.profile.fullName} ({tenant.tenantCode}).
                </DialogDescription>
              </DialogHeader>

              <dl className="divide-y divide-[#EEF0F4] text-sm">
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#6B7280]">Period</dt>
                  <dd className="font-medium text-[#111827]">{selectedRecord.period}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#6B7280]">Property / Unit</dt>
                  <dd className="font-medium text-[#111827]">
                    {selectedRecord.propertyUnit}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#6B7280]">Tenancy Type</dt>
                  <dd className="font-medium text-[#111827]">
                    {selectedRecord.tenancyType}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#6B7280]">Rent</dt>
                  <dd className="font-medium text-[#111827]">{selectedRecord.rentLabel}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#6B7280]">Lease ID</dt>
                  <dd className="font-medium text-[#111827]">{selectedRecord.leaseId}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#6B7280]">Deposit Scheme Ref</dt>
                  <dd className="font-medium text-[#111827]">
                    {selectedRecord.depositSchemeRef}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#6B7280]">Status</dt>
                  <dd className="font-medium text-[#111827]">{selectedRecord.status}</dd>
                </div>
                <div className="space-y-1 py-2.5">
                  <dt className="text-[#6B7280]">Archive Notes</dt>
                  <dd className="text-xs leading-relaxed text-[#4B5563]">
                    {selectedRecord.notes}
                  </dd>
                </div>
              </dl>

              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedRecord(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
