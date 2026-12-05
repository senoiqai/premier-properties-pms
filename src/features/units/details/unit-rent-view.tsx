"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Calendar,
  CheckCheck,
  Coins,
  Layers,
  Pencil,
  Plus,
  PoundSterling,
} from "lucide-react";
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
import type { UnitPaymentRow } from "@/features/units/data/units-module-data";
import { formatCurrency, formatDate } from "@/lib/utils";

const addPaymentSchema = z.object({
  paymentDate: z.string().min(1, "Payment date is required"),
  period: z.string().min(2, "Payment period is required"),
  amount: z.coerce.number().min(1, "Payment amount is required"),
  type: z.enum(["Rent", "Deposit", "Adjustment"]),
  status: z.enum(["Paid", "Pending", "Overdue"]),
  reference: z.string().min(2, "Payment reference is required"),
});

type AddPaymentInput = z.input<typeof addPaymentSchema>;
type AddPaymentValues = z.output<typeof addPaymentSchema>;

const editRentSchema = z.object({
  targetRent: z.coerce.number().min(1),
  currentRent: z.coerce.number().min(1),
  paymentFrequency: z.enum(["Monthly", "Weekly", "Quarterly"]),
  rentReviewDate: z.string().min(1),
  lastRentChange: z.string().min(1),
  rentIncreaseNext: z.string().optional(),
});

type EditRentInput = z.input<typeof editRentSchema>;
type EditRentValues = z.output<typeof editRentSchema>;

export function UnitRentView() {
  const { unit, rentInfo, updateRentInfo, payments, addPayment, upcomingPayments } =
    useUnitDetails();

  const [addPaymentOpen, setAddPaymentOpen] = useState(false);
  const [editRentOpen, setEditRentOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<UnitPaymentRow | null>(null);

  const paymentForm = useForm<AddPaymentInput, unknown, AddPaymentValues>({
    resolver: zodResolver(addPaymentSchema),
    defaultValues: {
      paymentDate: "2026-12-01",
      period: "Dec 2026",
      amount: rentInfo.currentRent,
      type: "Rent",
      status: "Paid",
      reference: `RP-0${288 + payments.length}`,
    },
  });

  const rentForm = useForm<EditRentInput, unknown, EditRentValues>({
    resolver: zodResolver(editRentSchema),
    defaultValues: {
      targetRent: rentInfo.targetRent,
      currentRent: rentInfo.currentRent,
      paymentFrequency: rentInfo.paymentFrequency,
      rentReviewDate: rentInfo.rentReviewDate,
      lastRentChange: rentInfo.lastRentChange,
      rentIncreaseNext: rentInfo.rentIncreaseNext === "–" ? "" : rentInfo.rentIncreaseNext,
    },
  });

  const handleOpenAddPayment = () => {
    paymentForm.reset({
      paymentDate: "2026-12-01",
      period: "Dec 2026",
      amount: rentInfo.currentRent,
      type: "Rent",
      status: "Paid",
      reference: `RP-0${284 + payments.length}`,
    });
    setAddPaymentOpen(true);
  };

  const handleAddPayment = (values: AddPaymentValues) => {
    addPayment({
      paymentDate: values.paymentDate,
      period: values.period.trim(),
      amount: values.amount,
      type: values.type,
      status: values.status,
      reference: values.reference.trim(),
    });
    setAddPaymentOpen(false);
    toast.success(`Payment ${values.reference.trim()} recorded (Mock preview)`);
  };

  const handleOpenEditRent = () => {
    rentForm.reset({
      targetRent: rentInfo.targetRent,
      currentRent: rentInfo.currentRent,
      paymentFrequency: rentInfo.paymentFrequency,
      rentReviewDate: rentInfo.rentReviewDate,
      lastRentChange: rentInfo.lastRentChange,
      rentIncreaseNext: rentInfo.rentIncreaseNext === "–" ? "" : rentInfo.rentIncreaseNext,
    });
    setEditRentOpen(true);
  };

  const handleSaveRent = (values: EditRentValues) => {
    updateRentInfo({
      targetRent: values.targetRent,
      currentRent: values.currentRent,
      paymentFrequency: values.paymentFrequency,
      rentReviewDate: values.rentReviewDate,
      lastRentChange: values.lastRentChange,
      rentIncreaseNext: values.rentIncreaseNext?.trim() || "–",
    });
    setEditRentOpen(false);
    toast.success("Rent terms updated (Mock preview)");
  };

  const outstandingOverview = Math.max(0, rentInfo.totalDueTenancy - rentInfo.totalPaidTenancy);
  const progressPct =
    rentInfo.totalDueTenancy > 0
      ? Math.min(100, Math.round((rentInfo.totalPaidTenancy / rentInfo.totalDueTenancy) * 100))
      : 100;
  const paymentStatusLabel = outstandingOverview === 0 ? "Up to Date" : "Balance Due";

  const kpiCards = [
    {
      label: "Target Rent",
      value: formatCurrency(rentInfo.targetRent),
      icon: <Layers className="h-6 w-6 text-[#111111]" strokeWidth={1.7} aria-hidden="true" />,
    },
    {
      label: "Current Rent Achieved",
      value: formatCurrency(rentInfo.currentRent),
      icon: <Coins className="h-6 w-6 text-[#111111]" strokeWidth={1.7} aria-hidden="true" />,
    },
    {
      label: "Next Payment Due",
      value: formatCurrency(rentInfo.nextPaymentDue),
      icon: <Calendar className="h-6 w-6 text-[#111111]" strokeWidth={1.7} aria-hidden="true" />,
    },
    {
      label: "Outstanding Balance",
      value: formatCurrency(rentInfo.outstandingKpiDisplay),
      icon: (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#111111] text-[#111111]">
          <PoundSterling className="h-3.5 w-3.5 stroke-[2.4]" aria-hidden="true" />
        </span>
      ),
    },
    {
      label: "Payment Status",
      value: paymentStatusLabel,
      icon: <CheckCheck className="h-6 w-6 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />,
    },
  ];

  return (
    <div className="space-y-5">
      {/* 5 KPI Cards matching Rent & Payments screenshot */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map((card) => (
          <Card key={card.label} className="flex items-center gap-3 px-4 py-4">
            <span className="shrink-0">{card.icon}</span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium leading-tight text-[#2F2F2F]">
                {card.label}
              </p>
              <p className="mt-1 text-base font-bold text-[#111111]">{card.value}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Two-column layout: Left (Rent Information + Payment History) | Right (Payment Overview + Upcoming Payments) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.45fr_1fr] items-start">
        {/* Left Column */}
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#111111]">Rent Information</h2>
              <PermissionGate permission="finance:write">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleOpenEditRent}
                  className="h-8 border-[#DDDDDD] px-3 text-xs font-medium text-[#4B5563]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit Tenancy
                </Button>
              </PermissionGate>
            </div>

            <dl className="divide-y divide-[#EFECE6] text-sm">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="font-medium text-[#111111]">Target Rent</dt>
                <dd className="text-right text-[#4B5563]">
                  {formatCurrency(rentInfo.targetRent)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="font-medium text-[#111111]">Current Rent (Achieved)</dt>
                <dd className="text-right text-[#4B5563]">
                  {formatCurrency(rentInfo.currentRent)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="font-medium text-[#111111]">Payment Frequency</dt>
                <dd className="text-right text-[#4B5563]">{rentInfo.paymentFrequency}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="font-medium text-[#111111]">Rent Review Date</dt>
                <dd className="text-right text-[#4B5563]">
                  {formatDate(rentInfo.rentReviewDate)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="font-medium text-[#111111]">Last Rent Change</dt>
                <dd className="text-right text-[#4B5563]">
                  {formatDate(rentInfo.lastRentChange)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="font-medium text-[#111111]">Rent Increase (Next)</dt>
                <dd className="text-right text-[#4B5563]">{rentInfo.rentIncreaseNext}</dd>
              </div>
            </dl>
          </Card>

          {/* Payment History Table */}
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#111111]">Payment History</h2>
              <PermissionGate permission="finance:write">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleOpenAddPayment}
                  className="h-8 border-[#DDDDDD] px-3 text-xs font-medium text-[#4B5563]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Payment
                </Button>
              </PermissionGate>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Unit payment history table"
              className="table-scroll-region rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
            >
              <table className="w-full min-w-[560px] border-separate border-spacing-0 text-xs sm:text-sm">
                <caption className="sr-only">Payment history for {unit.unitNumber}</caption>
                <thead>
                  <tr className="bg-[#F5F6F8]">
                    <th scope="col" className="rounded-l-lg px-3 py-2.5 text-left font-semibold text-[#111111]">
                      Payment Date
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Period
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Amount
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Type
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Status
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Reference
                    </th>
                    <th scope="col" className="rounded-r-lg px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id} className="transition-colors hover:bg-[#FAF8F4]">
                      <td className="border-b border-[#EFECE6] px-3 py-3 text-left text-[#111111] whitespace-nowrap">
                        {formatDate(payment.paymentDate)}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-3 text-center text-[#1F2937] whitespace-nowrap">
                        {payment.period}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-3 text-center font-medium text-[#111111] whitespace-nowrap">
                        {formatCurrency(payment.amount)}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-3 text-center text-[#2F2F2F] whitespace-nowrap">
                        {payment.type}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-3 text-center font-medium text-[#111111] whitespace-nowrap">
                        {payment.status}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-3 text-center font-mono text-xs text-[#2F2F2F] whitespace-nowrap">
                        {payment.reference}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedPayment(payment)}
                          className="text-xs font-medium text-[#4B5563] underline underline-offset-4 hover:text-[#0B1F3B] cursor-pointer"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-5">
          <Card className="p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-[#111111]">
              Payment Overview (Current Tenancy)
            </h2>

            <dl className="divide-y divide-[#E5E7EB] rounded-lg bg-[#F5F6F8] px-4 py-1 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-medium text-[#111111]">Total Due (This Tenancy)</dt>
                <dd className="font-semibold text-[#111111]">
                  {formatCurrency(rentInfo.totalDueTenancy)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-medium text-[#111111]">Total Paid</dt>
                <dd className="font-semibold text-[#111111]">
                  {formatCurrency(rentInfo.totalPaidTenancy)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-medium text-[#111111]">Outstanding Balance</dt>
                <dd className="font-semibold text-[#111111]">
                  {formatCurrency(outstandingOverview)}
                </dd>
              </div>
            </dl>

            {/* Payment Progress Bar */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111111]">Payment Progress</span>
                <span className="text-[#4B5563]">
                  {rentInfo.monthsPaid} of {rentInfo.totalMonths} months
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div
                  role="progressbar"
                  aria-valuenow={progressPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Tenancy payment progress"
                  className="h-2 flex-1 overflow-hidden rounded-full bg-[#E5E7EB]"
                >
                  <div
                    className="h-full rounded-full bg-[#388E3C] transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-[#111111]">{progressPct}%</span>
              </div>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="mb-3 text-base font-bold text-[#111111]">Upcoming Payments</h2>
            <div className="table-scroll-region rounded-lg">
              <table className="w-full min-w-[320px] border-separate border-spacing-0 text-xs sm:text-sm">
                <caption className="sr-only">Upcoming rent payments</caption>
                <thead>
                  <tr className="bg-[#F5F6F8]">
                    <th scope="col" className="rounded-l-lg px-3 py-2.5 text-left font-semibold text-[#111111]">
                      Due Date
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Period
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Amount
                    </th>
                    <th scope="col" className="rounded-r-lg px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {upcomingPayments.map((row) => (
                    <tr key={row.id}>
                      <td className="border-b border-[#EFECE6] px-3 py-3 text-left text-[#111111]">
                        {formatDate(row.dueDate)}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-3 text-center text-[#1F2937]">
                        {row.period}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-3 text-center font-medium text-[#111111]">
                        {formatCurrency(row.amount)}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-3 text-center font-medium text-[#D99B26]">
                        {row.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>

      {/* Add Payment Modal */}
      <Dialog open={addPaymentOpen} onOpenChange={setAddPaymentOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Payment</DialogTitle>
            <DialogDescription>
              Record a rent or deposit payment for {unit.unitNumber}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={paymentForm.handleSubmit(handleAddPayment)} className="space-y-4">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ap-date">Payment Date</Label>
                <Input id="ap-date" type="date" {...paymentForm.register("paymentDate")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ap-period">Period</Label>
                <Input id="ap-period" placeholder="e.g. Dec 2026" {...paymentForm.register("period")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ap-amount">Amount (£)</Label>
                <Input id="ap-amount" type="number" min={1} {...paymentForm.register("amount")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ap-type">Type</Label>
                <select
                  id="ap-type"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...paymentForm.register("type")}
                >
                  <option value="Rent">Rent</option>
                  <option value="Deposit">Deposit</option>
                  <option value="Adjustment">Adjustment</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ap-status">Status</Label>
                <select
                  id="ap-status"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...paymentForm.register("status")}
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ap-ref">Reference</Label>
                <Input id="ap-ref" placeholder="RP-0288" {...paymentForm.register("reference")} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddPaymentOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="gold">
                Save Payment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Rent Terms Modal */}
      <Dialog open={editRentOpen} onOpenChange={setEditRentOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Rent Information</DialogTitle>
            <DialogDescription>Update target rent, achieved rent, and review dates.</DialogDescription>
          </DialogHeader>
          <form onSubmit={rentForm.handleSubmit(handleSaveRent)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="er-target">Target Rent (£)</Label>
                <Input id="er-target" type="number" min={1} {...rentForm.register("targetRent")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="er-curr">Current Rent (£)</Label>
                <Input id="er-curr" type="number" min={1} {...rentForm.register("currentRent")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="er-freq">Payment Frequency</Label>
                <select
                  id="er-freq"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...rentForm.register("paymentFrequency")}
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Quarterly">Quarterly</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="er-next">Rent Increase (Next)</Label>
                <Input id="er-next" placeholder="e.g. £50" {...rentForm.register("rentIncreaseNext")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="er-rev">Rent Review Date</Label>
                <Input id="er-rev" type="date" {...rentForm.register("rentReviewDate")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="er-last">Last Rent Change</Label>
                <Input id="er-last" type="date" {...rentForm.register("lastRentChange")} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditRentOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="gold">
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Payment Details Modal */}
      <Dialog
        open={selectedPayment !== null}
        onOpenChange={(open) => !open && setSelectedPayment(null)}
      >
        <DialogContent className="max-w-sm">
          {selectedPayment && (
            <>
              <DialogHeader>
                <DialogTitle>Payment Receipt — {selectedPayment.reference}</DialogTitle>
                <DialogDescription>
                  {unit.unitNumber} · {unit.parentProperty}
                </DialogDescription>
              </DialogHeader>
              <dl className="divide-y divide-[#EFECE6] text-sm">
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Payment Date</dt>
                  <dd className="font-medium text-[#111111]">
                    {formatDate(selectedPayment.paymentDate)}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Period</dt>
                  <dd className="text-[#111111]">{selectedPayment.period}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Amount</dt>
                  <dd className="font-bold text-[#0B1F3B]">
                    {formatCurrency(selectedPayment.amount)}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Type</dt>
                  <dd className="text-[#111111]">{selectedPayment.type}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Status</dt>
                  <dd className="font-semibold text-[#2E7D32]">{selectedPayment.status}</dd>
                </div>
              </dl>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedPayment(null)}>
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
