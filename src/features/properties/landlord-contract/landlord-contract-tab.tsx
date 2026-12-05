"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Banknote,
  Calendar,
  Download,
  Eye,
  EyeOff,
  FileText,
  Pencil,
  User,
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
import {
  DocumentPreviewDialog,
  type PreviewDocumentData,
} from "@/features/properties/shared/document-preview-dialog";
import { triggerMockPdfDownload } from "@/features/properties/shared/download-helper";
import {
  formatLongUKDate,
  getInitialLandlordContract,
  maskAccountNumber,
  type PropertyLandlordContractData,
} from "@/features/properties/landlord-contract/types";
import type { Property } from "@/types/entities";
import { cn, formatCurrency } from "@/lib/utils";

const editSchema = z.object({
  landlordName: z.string().min(2, "Landlord name is required"),
  bankName: z.string().min(2, "Bank name is required"),
  accountHolderName: z.string().min(2, "Account holder name is required"),
  accountNumber: z.string().min(4, "Account number must be at least 4 digits"),
  sortCode: z.string().min(6, "Sort code is required"),
  contractStartDate: z.string().min(1, "Start date is required"),
  contractEndDate: z.string().min(1, "End date is required"),
  guaranteedRentAmount: z.coerce.number().min(1, "Guaranteed rent amount is required"),
  contractStatus: z.enum(["Active", "Expiring Soon", "Expired"]),
});

type EditFormInput = z.input<typeof editSchema>;
type EditFormValues = z.output<typeof editSchema>;

function LandlordInformationCard({
  data,
  revealBanking,
  onToggleReveal,
}: {
  data: PropertyLandlordContractData;
  revealBanking: boolean;
  onToggleReveal: () => void;
}) {
  return (
    <div className="rounded-xl border border-[#DDDDDD] bg-white p-5">
      <div className="mb-3 flex items-center gap-2 rounded-lg bg-[#F5F6F8] px-3.5 py-2.5 text-sm font-semibold text-[#111111]">
        <User className="h-4 w-4 text-[#111111]" aria-hidden="true" />
        <span>Landlord Information</span>
      </div>

      <dl className="divide-y divide-[#EFECE6] text-sm">
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="font-semibold text-[#111111]">Landlord Name</dt>
          <dd className="text-right text-[#4B5563]">{data.landlordName}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="font-semibold text-[#111111]">Bank Name</dt>
          <dd className="text-right text-[#4B5563]">{data.bankName}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="font-semibold text-[#111111]">Account Holder Name</dt>
          <dd className="text-right text-[#4B5563]">{data.accountHolderName}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="font-semibold text-[#111111]">Account Number</dt>
          <dd className="flex items-center gap-2 text-right font-medium text-[#4B5563]">
            <span className="font-mono">
              {revealBanking ? data.accountNumber : maskAccountNumber(data.accountNumber)}
            </span>
            <button
              type="button"
              onClick={onToggleReveal}
              aria-label={revealBanking ? "Hide banking details" : "Reveal banking details"}
              className="rounded p-1 text-[#666666] hover:bg-[#F5F6F8] hover:text-[#102440] cursor-pointer"
            >
              {revealBanking ? (
                <Eye className="h-4 w-4" aria-hidden="true" />
              ) : (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="font-semibold text-[#111111]">Sort Code</dt>
          <dd className="font-mono text-right text-[#4B5563]">
            {revealBanking ? data.sortCode : "**-**-**"}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function GuaranteedRentCard({
  data,
  onViewPdf,
  onDownloadPdf,
}: {
  data: PropertyLandlordContractData;
  onViewPdf: () => void;
  onDownloadPdf: () => void;
}) {
  return (
    <div className="rounded-xl border border-[#DDDDDD] bg-white p-5">
      <div className="mb-3 flex items-center gap-2 rounded-lg bg-[#F5F6F8] px-3.5 py-2.5 text-sm font-semibold text-[#111111]">
        <FileText className="h-4 w-4 text-[#111111]" aria-hidden="true" />
        <span>Guaranteed Rent Agreement</span>
      </div>

      <dl className="divide-y divide-[#EFECE6] text-sm">
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="font-semibold text-[#111111]">Contract Start Date</dt>
          <dd className="inline-flex items-center gap-2 text-[#4B5563]">
            <Calendar className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
            <span>{formatLongUKDate(data.contractStartDate)}</span>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="font-semibold text-[#111111]">Contract End Date</dt>
          <dd className="inline-flex items-center gap-2 text-[#4B5563]">
            <Calendar className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
            <span>{formatLongUKDate(data.contractEndDate)}</span>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="font-semibold text-[#111111]">Guaranteed Rent Amount</dt>
          <dd className="inline-flex items-center gap-2 font-medium text-[#111111]">
            <Banknote className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
            <span>{formatCurrency(data.guaranteedRentAmount)} / Month</span>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="font-semibold text-[#111111]">Contract Status</dt>
          <dd>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 font-semibold",
                data.contractStatus === "Active"
                  ? "text-[#2E7D32]"
                  : data.contractStatus === "Expiring Soon"
                    ? "text-[#D99B26]"
                    : "text-[#C62828]"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  data.contractStatus === "Active"
                    ? "bg-[#2E7D32]"
                    : data.contractStatus === "Expiring Soon"
                      ? "bg-[#D99B26]"
                      : "bg-[#C62828]"
                )}
                aria-hidden="true"
              />
              {data.contractStatus}
            </span>
          </dd>
        </div>
      </dl>

      {/* Contract Document Footer Row matching screenshot */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE6] pt-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="h-6 w-6 shrink-0 text-[#111111]" strokeWidth={1.6} aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#111111]">Contract Document</p>
            <p className="truncate text-[11px] text-[#666666]">
              {data.documentName} ({data.documentSize})
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onViewPdf}
            className="h-8 border-[#DDDDDD] px-3 text-xs font-medium text-[#111111]"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            View PDF
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={onDownloadPdf}
            aria-label="Download contract PDF"
            className="h-8 w-8 border-[#DDDDDD] text-[#111111]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}

interface LandlordContractTabProps {
  property: Property;
}

export function LandlordContractTab({ property }: LandlordContractTabProps) {
  const [data, setData] = useState<PropertyLandlordContractData>(() =>
    getInitialLandlordContract(property.id, property.landlordName)
  );
  const [revealBanking, setRevealBanking] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentData | null>(null);

  const form = useForm<EditFormInput, unknown, EditFormValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      landlordName: data.landlordName,
      bankName: data.bankName,
      accountHolderName: data.accountHolderName,
      accountNumber: data.accountNumber,
      sortCode: data.sortCode,
      contractStartDate: data.contractStartDate,
      contractEndDate: data.contractEndDate,
      guaranteedRentAmount: data.guaranteedRentAmount,
      contractStatus: data.contractStatus,
    },
  });

  const handleOpenEdit = () => {
    form.reset({
      landlordName: data.landlordName,
      bankName: data.bankName,
      accountHolderName: data.accountHolderName,
      accountNumber: data.accountNumber,
      sortCode: data.sortCode,
      contractStartDate: data.contractStartDate,
      contractEndDate: data.contractEndDate,
      guaranteedRentAmount: data.guaranteedRentAmount,
      contractStatus: data.contractStatus,
    });
    setEditOpen(true);
  };

  const handleSave = (values: EditFormValues) => {
    setData((prev) => ({
      ...prev,
      ...values,
    }));
    setEditOpen(false);
    toast.success("Landlord & contract details updated (Mock preview)");
  };

  const handleViewPdf = () => {
    setPreviewDoc({
      name: data.documentName,
      category: "Guaranteed Rent Agreement",
      fileSize: data.documentSize,
      subtitle: property.title,
      metadata: [
        { label: "Landlord", value: data.landlordName },
        { label: "Contract Start", value: formatLongUKDate(data.contractStartDate) },
        { label: "Contract End", value: formatLongUKDate(data.contractEndDate) },
        { label: "Guaranteed Rent", value: `${formatCurrency(data.guaranteedRentAmount)} / Month` },
        { label: "Status", value: data.contractStatus },
      ],
    });
  };

  const handleDownloadPdf = () => {
    triggerMockPdfDownload(data.documentName, "Guaranteed Rent Agreement", [
      `Property: ${property.title}`,
      `Landlord: ${data.landlordName}`,
      `Start Date: ${formatLongUKDate(data.contractStartDate)}`,
      `End Date: ${formatLongUKDate(data.contractEndDate)}`,
      `Guaranteed Rent: ${formatCurrency(data.guaranteedRentAmount)} / Month`,
      `Status: ${data.contractStatus}`,
    ]);
    toast.success(`Downloaded ${data.documentName} (Mock demonstration)`);
  };

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      {/* Header Row matching Landlord & Contract screenshot */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />
            <h2 className="text-lg font-bold tracking-tight text-[#111111] sm:text-xl">
              Landlord &amp; Contract
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#666666] sm:text-[13px]">
            View landlord information and guaranteed rent agreement details.
          </p>
        </div>

        <PermissionGate permission="landlords:write">
          <Button
            variant="gold"
            onClick={handleOpenEdit}
            className="h-10 self-start rounded-md px-5 font-medium"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit Details
          </Button>
        </PermissionGate>
      </div>

      {/* Side-by-side equal white bordered cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <LandlordInformationCard
          data={data}
          revealBanking={revealBanking}
          onToggleReveal={() => setRevealBanking((prev) => !prev)}
        />
        <GuaranteedRentCard
          data={data}
          onViewPdf={handleViewPdf}
          onDownloadPdf={handleDownloadPdf}
        />
      </div>

      {/* Edit Landlord & Contract Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Landlord &amp; Contract Details</DialogTitle>
            <DialogDescription>
              Update landlord banking details and guaranteed rent terms for {property.title}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleSave)} className="space-y-4">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="lc-name">Landlord Name</Label>
                <Input id="lc-name" {...form.register("landlordName")} />
                {form.formState.errors.landlordName && (
                  <p className="text-xs text-red-600">{form.formState.errors.landlordName.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lc-bank">Bank Name</Label>
                <Input id="lc-bank" {...form.register("bankName")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lc-holder">Account Holder Name</Label>
                <Input id="lc-holder" {...form.register("accountHolderName")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lc-acct">Account Number</Label>
                <Input id="lc-acct" {...form.register("accountNumber")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lc-sort">Sort Code</Label>
                <Input id="lc-sort" placeholder="20-45-67" {...form.register("sortCode")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lc-start">Contract Start Date</Label>
                <Input id="lc-start" type="date" {...form.register("contractStartDate")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lc-end">Contract End Date</Label>
                <Input id="lc-end" type="date" {...form.register("contractEndDate")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lc-rent">Guaranteed Rent (£ / Month)</Label>
                <Input id="lc-rent" type="number" min={1} {...form.register("guaranteedRentAmount")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lc-status">Contract Status</Label>
                <select
                  id="lc-status"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...form.register("contractStatus")}
                >
                  <option value="Active">Active</option>
                  <option value="Expiring Soon">Expiring Soon</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="gold">
                Save Details
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <DocumentPreviewDialog
        document={previewDoc}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
      />
    </Card>
  );
}
