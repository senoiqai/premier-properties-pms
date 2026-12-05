"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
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
import {
  formatGBPExact,
  formatGBPMonthly,
  type PreviousTenantRecord,
  type PropertyTenantRecord,
} from "@/features/properties/tenants-history/types";
import { formatDate } from "@/lib/utils";

const tenantSchema = z.object({
  unit: z.string().min(1, "Select a unit"),
  tenantName: z.string().min(2, "Tenant name is required"),
  type: z.enum(["Private", "Council"]),
  councilAuthority: z.string().optional(),
  moveInDate: z.string().min(1, "Move-in date is required"),
  leaseEndDate: z.string().min(1, "Lease end date is required"),
  rentAmount: z.coerce.number().min(1, "Monthly rent is required"),
  balance: z.coerce.number().min(0).default(0),
  eSignature: z.enum(["Signed", "Pending"]),
  status: z.enum(["Active", "Notice Given", "Arrears"]),
});

type TenantFormInput = z.input<typeof tenantSchema>;
type TenantFormValues = z.output<typeof tenantSchema>;

interface AssignTenantDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unitOptions: string[];
  propertyTitle: string;
  onSave: (record: Omit<PropertyTenantRecord, "id">) => void;
}

export function AssignTenantDialog({
  open,
  onOpenChange,
  unitOptions,
  propertyTitle,
  onSave,
}: AssignTenantDialogProps) {
  const form = useForm<TenantFormInput, unknown, TenantFormValues>({
    resolver: zodResolver(tenantSchema),
    defaultValues: {
      unit: unitOptions[0] ?? "Unit 1",
      tenantName: "",
      type: "Private",
      councilAuthority: "",
      moveInDate: "2026-06-01",
      leaseEndDate: "2027-05-31",
      rentAmount: 1300,
      balance: 0,
      eSignature: "Signed",
      status: "Active",
    },
  });

  const watchedType = form.watch("type");

  const handleSubmit = (values: TenantFormValues) => {
    onSave({
      unit: values.unit,
      tenantName: values.tenantName.trim(),
      type: values.type,
      councilAuthority:
        values.type === "Council"
          ? values.councilAuthority?.trim() || "Local Housing Authority"
          : null,
      moveInDate: values.moveInDate,
      leaseEndDate: values.leaseEndDate,
      rentAmount: values.rentAmount,
      balance: values.balance,
      eSignature: values.eSignature,
      status: values.status,
    });
    form.reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Assign Tenant</DialogTitle>
          <DialogDescription>
            Assign a new tenant or council placement to {propertyTitle}.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="assign-unit">Property Unit</Label>
              <select
                id="assign-unit"
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                {...form.register("unit")}
              >
                {unitOptions.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="assign-type">Tenancy Type</Label>
              <select
                id="assign-type"
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                {...form.register("type")}
              >
                <option value="Private">Private</option>
                <option value="Council">Council</option>
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="assign-name">Tenant Name</Label>
              <Input
                id="assign-name"
                placeholder="e.g. Sarah Wilson"
                {...form.register("tenantName")}
              />
              {form.formState.errors.tenantName && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.tenantName.message}
                </p>
              )}
            </div>

            {watchedType === "Council" && (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="assign-council">Council Authority (Optional)</Label>
                <Input
                  id="assign-council"
                  placeholder="Local Housing Authority"
                  {...form.register("councilAuthority")}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="assign-movein">Move-in Date</Label>
              <Input id="assign-movein" type="date" {...form.register("moveInDate")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="assign-leaseend">Lease End Date</Label>
              <Input id="assign-leaseend" type="date" {...form.register("leaseEndDate")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="assign-rent">Monthly Rent (£)</Label>
              <Input id="assign-rent" type="number" min={1} {...form.register("rentAmount")} />
              {form.formState.errors.rentAmount && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.rentAmount.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="assign-esig">E-Signature</Label>
              <select
                id="assign-esig"
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                {...form.register("eSignature")}
              >
                <option value="Signed">Signed</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gold">
              Assign Tenant
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface EditTenantDialogProps {
  tenant: PropertyTenantRecord | null;
  onOpenChange: (open: boolean) => void;
  unitOptions: string[];
  onSave: (updated: PropertyTenantRecord) => void;
}

export function EditTenantDialog({
  tenant,
  onOpenChange,
  unitOptions,
  onSave,
}: EditTenantDialogProps) {
  const form = useForm<TenantFormInput, unknown, TenantFormValues>({
    resolver: zodResolver(tenantSchema),
    defaultValues: {
      unit: unitOptions[0] ?? "Unit 1",
      tenantName: "",
      type: "Private",
      councilAuthority: "",
      moveInDate: "",
      leaseEndDate: "",
      rentAmount: 1250,
      balance: 0,
      eSignature: "Signed",
      status: "Active",
    },
  });

  useEffect(() => {
    if (!tenant) return;
    form.reset({
      unit: tenant.unit,
      tenantName: tenant.tenantName,
      type: tenant.type,
      councilAuthority: tenant.councilAuthority ?? "",
      moveInDate: tenant.moveInDate,
      leaseEndDate: tenant.leaseEndDate,
      rentAmount: tenant.rentAmount,
      balance: tenant.balance,
      eSignature: tenant.eSignature,
      status: tenant.status,
    });
  }, [tenant, form]);

  const watchedType = form.watch("type");

  const handleSubmit = (values: TenantFormValues) => {
    if (!tenant) return;
    onSave({
      ...tenant,
      unit: values.unit,
      tenantName: values.tenantName.trim(),
      type: values.type,
      councilAuthority:
        values.type === "Council"
          ? values.councilAuthority?.trim() || "Local Housing Authority"
          : null,
      moveInDate: values.moveInDate,
      leaseEndDate: values.leaseEndDate,
      rentAmount: values.rentAmount,
      balance: values.balance,
      eSignature: values.eSignature,
      status: values.status,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={tenant !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Tenant</DialogTitle>
          <DialogDescription>
            Update tenancy details for {tenant?.tenantName ?? "this tenant"}.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-unit">Unit</Label>
              <select
                id="edit-unit"
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                {...form.register("unit")}
              >
                {Array.from(new Set([...unitOptions, ...(tenant ? [tenant.unit] : [])])).map(
                  (u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-type">Tenancy Type</Label>
              <select
                id="edit-type"
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                {...form.register("type")}
              >
                <option value="Private">Private</option>
                <option value="Council">Council</option>
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="edit-name">Tenant Name</Label>
              <Input id="edit-name" {...form.register("tenantName")} />
              {form.formState.errors.tenantName && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.tenantName.message}
                </p>
              )}
            </div>

            {watchedType === "Council" && (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="edit-council">Council Authority</Label>
                <Input id="edit-council" {...form.register("councilAuthority")} />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="edit-movein">Move-in Date</Label>
              <Input id="edit-movein" type="date" {...form.register("moveInDate")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-leaseend">Lease End</Label>
              <Input id="edit-leaseend" type="date" {...form.register("leaseEndDate")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-rent">Rent Amount (£ / month)</Label>
              <Input id="edit-rent" type="number" min={1} {...form.register("rentAmount")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-balance">Balance (£)</Label>
              <Input id="edit-balance" type="number" min={0} step="0.01" {...form.register("balance")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-esig">E-Signature</Label>
              <select
                id="edit-esig"
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                {...form.register("eSignature")}
              >
                <option value="Signed">Signed</option>
                <option value="Pending">Pending</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-status">Status</Label>
              <select
                id="edit-status"
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                {...form.register("status")}
              >
                <option value="Active">Active</option>
                <option value="Notice Given">Notice Given</option>
                <option value="Arrears">Arrears</option>
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gold">
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface PreviousTenantDetailsDialogProps {
  record: PreviousTenantRecord | null;
  onOpenChange: (open: boolean) => void;
}

export function PreviousTenantDetailsDialog({
  record,
  onOpenChange,
}: PreviousTenantDetailsDialogProps) {
  return (
    <Dialog open={record !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        {record && (
          <>
            <DialogHeader>
              <DialogTitle>Previous Tenant Details</DialogTitle>
              <DialogDescription>
                Read-only historical tenancy record for {record.tenantName} ({record.unit}).
              </DialogDescription>
            </DialogHeader>
            <dl className="divide-y divide-[#EFECE6] text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#6E6A63]">Tenant Name</dt>
                <dd className="font-semibold text-[#0B1F3B]">{record.tenantName}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#6E6A63]">Unit</dt>
                <dd className="font-medium text-[#1F2937]">{record.unit}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#6E6A63]">Tenancy Type</dt>
                <dd className="text-[#1F2937]">{record.type}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#6E6A63]">Move-in Date</dt>
                <dd className="text-[#1F2937]">{formatDate(record.moveInDate)}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#6E6A63]">Move-out Date</dt>
                <dd className="text-[#1F2937]">{formatDate(record.moveOutDate)}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#6E6A63]">Monthly Rent</dt>
                <dd className="font-medium text-[#1F2937]">{formatGBPMonthly(record.monthlyRent)}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#6E6A63]">Final Balance</dt>
                <dd className="font-medium text-[#1F2937]">{formatGBPExact(record.finalBalance)}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#6E6A63]">Deposit Status</dt>
                <dd className="text-[#2E7D32] font-medium">{record.depositStatus}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#6E6A63]">Tenancy Status</dt>
                <dd className="font-medium text-[#1F2937]">{record.tenancyStatus}</dd>
              </div>
              <div className="py-2.5">
                <dt className="text-[#6E6A63]">End Reason</dt>
                <dd className="mt-1 text-[#1F2937]">{record.endReason}</dd>
              </div>
              <div className="py-2.5">
                <dt className="text-[#6E6A63]">Notes</dt>
                <dd className="mt-1 text-[#5C5346]">{record.notes}</dd>
              </div>
            </dl>
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
