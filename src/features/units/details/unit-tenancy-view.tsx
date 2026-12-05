"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PermissionGate } from "@/components/shared/permission-gate";
import { useUnitDetails } from "@/features/units/context/unit-details-context";
import type { UnitTenancyHistoryRow } from "@/features/units/data/units-module-data";
import { formatCurrency, formatDate } from "@/lib/utils";

const editTenancySchema = z.object({
  tenantName: z.string().min(2, "Tenant name is required"),
  tenancyType: z.enum(["Private Tenant", "Council Placement"]),
  placementSource: z.string().optional(),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  rentAmount: z.coerce.number().min(1, "Rent amount is required"),
  deposit: z.coerce.number().min(0),
  paymentFrequency: z.enum(["Monthly", "Weekly", "Quarterly"]),
  tenancyStatus: z.enum(["Active", "Notice Given", "Ended"]),
  contractRef: z.string().min(2, "Reference is required"),
  noticePeriod: z.string().min(1),
  responsibleParty: z.string().min(1),
});

type EditTenancyInput = z.input<typeof editTenancySchema>;
type EditTenancyValues = z.output<typeof editTenancySchema>;

export function UnitTenancyView() {
  const { unit, tenancy, updateTenancy, tenancyHistory, tenancyTimeline } = useUnitDetails();
  const [editOpen, setEditOpen] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<UnitTenancyHistoryRow | null>(null);

  const form = useForm<EditTenancyInput, unknown, EditTenancyValues>({
    resolver: zodResolver(editTenancySchema),
    defaultValues: {
      tenantName: tenancy.tenantName,
      tenancyType: tenancy.tenancyType,
      placementSource: tenancy.placementSource === "–" ? "" : tenancy.placementSource,
      startDate: tenancy.startDate,
      endDate: tenancy.endDate,
      rentAmount: tenancy.rentAmount,
      deposit: tenancy.deposit,
      paymentFrequency: tenancy.paymentFrequency,
      tenancyStatus: tenancy.tenancyStatus,
      contractRef: tenancy.contractRef,
      noticePeriod: tenancy.noticePeriod,
      responsibleParty: tenancy.responsibleParty,
    },
  });

  const openEditModal = () => {
    form.reset({
      tenantName: tenancy.tenantName,
      tenancyType: tenancy.tenancyType,
      placementSource: tenancy.placementSource === "–" ? "" : tenancy.placementSource,
      startDate: tenancy.startDate,
      endDate: tenancy.endDate,
      rentAmount: tenancy.rentAmount,
      deposit: tenancy.deposit,
      paymentFrequency: tenancy.paymentFrequency,
      tenancyStatus: tenancy.tenancyStatus,
      contractRef: tenancy.contractRef,
      noticePeriod: tenancy.noticePeriod,
      responsibleParty: tenancy.responsibleParty,
    });
    setEditOpen(true);
  };

  const handleSaveTenancy = (values: EditTenancyValues) => {
    updateTenancy({
      tenantName: values.tenantName.trim(),
      tenancyType: values.tenancyType,
      placementType: values.tenancyType === "Council Placement" ? "Council" : "Private",
      placementSource: values.placementSource?.trim() || "–",
      startDate: values.startDate,
      endDate: values.endDate,
      rentAmount: values.rentAmount,
      deposit: values.deposit,
      paymentFrequency: values.paymentFrequency,
      tenancyStatus: values.tenancyStatus,
      contractRef: values.contractRef.trim(),
      noticePeriod: values.noticePeriod.trim(),
      responsibleParty: values.responsibleParty.trim(),
    });
    setEditOpen(false);
    toast.success("Tenancy & placement details updated (Mock preview)");
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.55fr_1fr] items-start">
      {/* Left Column: Main Tenancy Details + Tenancy History */}
      <div className="space-y-5">
        <Card className="p-5 sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#111111]">
              Tenancy &amp; Placement Details
            </h2>
            <PermissionGate permission="tenants:write">
              <Button
                variant="outline"
                size="sm"
                onClick={openEditModal}
                className="h-8 border-[#DDDDDD] px-3 text-xs font-medium text-[#4B5563]"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Tenancy
              </Button>
            </PermissionGate>
          </div>

          <dl className="divide-y divide-[#EFECE6] text-sm">
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Tenant / Placement</dt>
              <dd className="text-right text-[#4B5563]">{tenancy.tenantName}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Tenancy Type</dt>
              <dd className="text-right text-[#4B5563]">{tenancy.tenancyType}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Placement Source</dt>
              <dd className="text-right text-[#4B5563]">{tenancy.placementSource || "–"}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Tenancy Start Date</dt>
              <dd className="text-right text-[#4B5563]">{formatDate(tenancy.startDate)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Tenancy End Date</dt>
              <dd className="text-right text-[#4B5563]">{formatDate(tenancy.endDate)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Rent Amount</dt>
              <dd className="text-right text-[#4B5563]">
                {formatCurrency(tenancy.rentAmount)} / month
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Deposit</dt>
              <dd className="text-right text-[#4B5563]">{formatCurrency(tenancy.deposit)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Payment Frequency</dt>
              <dd className="text-right text-[#4B5563]">{tenancy.paymentFrequency}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Tenancy Status</dt>
              <dd className="text-right font-medium text-[#111111]">{tenancy.tenancyStatus}</dd>
            </div>
          </dl>
        </Card>

        {/* Tenancy History Card */}
        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-bold text-[#111111]">Tenancy History</h2>
          <div
            tabIndex={0}
            role="region"
            aria-label="Unit tenancy history table"
            className="table-scroll-region rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            <table className="w-full min-w-[580px] border-separate border-spacing-0 text-xs sm:text-sm">
              <caption className="sr-only">Tenancy history for {unit.unitNumber}</caption>
              <thead>
                <tr className="bg-[#F5F6F8]">
                  <th scope="col" className="rounded-l-lg px-3 py-2.5 text-left font-semibold text-[#111111]">
                    Period
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                    Tenant / Placement
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                    Tenancy Type
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                    Rent Amount
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                    Status
                  </th>
                  <th scope="col" className="rounded-r-lg px-3 py-2.5 text-center font-semibold text-[#111111]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {tenancyHistory.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-[#FAF8F4]">
                    <td className="border-b border-[#EFECE6] px-3 py-3 text-left text-[#111111] whitespace-nowrap">
                      {row.period}
                    </td>
                    <td className="border-b border-[#EFECE6] px-3 py-3 text-center text-[#1F2937] whitespace-nowrap">
                      {row.tenantName}
                    </td>
                    <td className="border-b border-[#EFECE6] px-3 py-3 text-center text-[#2F2F2F] whitespace-nowrap">
                      {row.tenancyType}
                    </td>
                    <td className="border-b border-[#EFECE6] px-3 py-3 text-center text-[#1F2937] whitespace-nowrap">
                      {formatCurrency(row.rentAmount)} / month
                    </td>
                    <td className="border-b border-[#EFECE6] px-3 py-3 text-center font-medium text-[#111111] whitespace-nowrap">
                      {row.status}
                    </td>
                    <td className="border-b border-[#EFECE6] px-3 py-3 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedHistory(row)}
                        className="text-xs font-medium text-[#4B5563] underline underline-offset-4 hover:text-[#0B1F3B] cursor-pointer"
                      >
                        view
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Right Column: Summary Card + Tenancy Timeline */}
      <div className="space-y-5">
        <Card className="p-5 sm:p-6">
          <h2 className="mb-3 text-base font-bold text-[#111111]">
            Tenancy &amp; Placement Details
          </h2>
          <dl className="divide-y divide-[#EFECE6] text-sm">
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="font-medium text-[#111111]">Placement Type</dt>
              <dd className="text-right text-[#4B5563]">{tenancy.placementType}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="font-medium text-[#111111]">Reference / Contract No.</dt>
              <dd className="font-mono text-right text-xs text-[#4B5563] sm:text-sm">
                {tenancy.contractRef}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="font-medium text-[#111111]">Move-In Date</dt>
              <dd className="text-right text-[#4B5563]">{formatDate(tenancy.startDate)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="font-medium text-[#111111]">Move-Out Date</dt>
              <dd className="text-right text-[#4B5563]">{formatDate(tenancy.endDate)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="font-medium text-[#111111]">Notice Period</dt>
              <dd className="text-right text-[#4B5563]">{tenancy.noticePeriod}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="font-medium text-[#111111]">Responsible Party</dt>
              <dd className="text-right text-[#4B5563]">{tenancy.responsibleParty}</dd>
            </div>
          </dl>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 text-base font-bold text-[#111111]">Tenancy Timeline</h2>
          <ol className="space-y-4">
            {tenancyTimeline.map((item) => (
              <li key={item.id} className="grid grid-cols-[auto_88px_1fr] items-start gap-3">
                <span
                  className="mt-1 h-3.5 w-3.5 rounded-full border-2 border-[#4B5563] bg-white"
                  aria-hidden="true"
                />
                <span className="text-xs font-medium text-[#111111] whitespace-nowrap pt-0.5">
                  {item.date}
                </span>
                <div>
                  <p className="text-sm font-bold text-[#111111]">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#666666] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      {/* Edit Tenancy Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Tenancy &amp; Placement</DialogTitle>
            <DialogDescription>
              Update tenancy agreement terms for {unit.unitNumber} – {unit.parentProperty}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleSaveTenancy)} className="space-y-4">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="et-name">Tenant / Placement</Label>
                <Input id="et-name" {...form.register("tenantName")} />
                {form.formState.errors.tenantName && (
                  <p className="text-xs text-red-600">{form.formState.errors.tenantName.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="et-type">Tenancy Type</Label>
                <select
                  id="et-type"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...form.register("tenancyType")}
                >
                  <option value="Private Tenant">Private Tenant</option>
                  <option value="Council Placement">Council Placement</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="et-source">Placement Source</Label>
                <Input id="et-source" placeholder="Optional source" {...form.register("placementSource")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="et-start">Start Date</Label>
                <Input id="et-start" type="date" {...form.register("startDate")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="et-end">End Date</Label>
                <Input id="et-end" type="date" {...form.register("endDate")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="et-rent">Rent Amount (£)</Label>
                <Input id="et-rent" type="number" min={1} {...form.register("rentAmount")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="et-dep">Deposit (£)</Label>
                <Input id="et-dep" type="number" min={0} {...form.register("deposit")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="et-freq">Payment Frequency</Label>
                <select
                  id="et-freq"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...form.register("paymentFrequency")}
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Quarterly">Quarterly</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="et-status">Tenancy Status</Label>
                <select
                  id="et-status"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...form.register("tenancyStatus")}
                >
                  <option value="Active">Active</option>
                  <option value="Notice Given">Notice Given</option>
                  <option value="Ended">Ended</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="et-ref">Contract Reference</Label>
                <Input id="et-ref" {...form.register("contractRef")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="et-notice">Notice Period</Label>
                <Input id="et-notice" {...form.register("noticePeriod")} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="gold">
                Save Tenancy
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Historical Tenancy Details Read-Only Modal */}
      <Dialog
        open={selectedHistory !== null}
        onOpenChange={(open) => !open && setSelectedHistory(null)}
      >
        <DialogContent className="max-w-md">
          {selectedHistory && (
            <>
              <DialogHeader>
                <DialogTitle>Tenancy Record Details</DialogTitle>
                <DialogDescription>{selectedHistory.period}</DialogDescription>
              </DialogHeader>
              <dl className="divide-y divide-[#EFECE6] text-sm">
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Tenant / Placement</dt>
                  <dd className="font-semibold text-[#111111]">{selectedHistory.tenantName}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Tenancy Type</dt>
                  <dd className="text-[#111111]">{selectedHistory.tenancyType}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Rent Amount</dt>
                  <dd className="font-medium text-[#111111]">
                    {formatCurrency(selectedHistory.rentAmount)} / month
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Deposit</dt>
                  <dd className="text-[#111111]">{formatCurrency(selectedHistory.deposit)}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Status</dt>
                  <dd className="font-semibold text-[#111111]">{selectedHistory.status}</dd>
                </div>
                <div className="py-2.5">
                  <dt className="text-[#666666]">Notes</dt>
                  <dd className="mt-1 text-[#2F2F2F]">{selectedHistory.notes}</dd>
                </div>
              </dl>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedHistory(null)}>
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
