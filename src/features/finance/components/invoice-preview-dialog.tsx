"use client";

import React from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatInvoiceDateUk,
  formatInvoiceGbp,
  type CreatedInvoiceRecord,
} from "@/features/finance/lib/invoice-branding";
import { downloadBrandedInvoicePdf } from "@/features/finance/lib/invoice-pdf-generator";
import { cn } from "@/lib/utils";

export function InvoicePaymentStatusBadge({
  status,
}: {
  status: CreatedInvoiceRecord["paymentStatus"];
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        status === "Paid" && "border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]",
        status === "Pending" && "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]",
        status === "Overdue" && "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
      )}
    >
      {status}
    </span>
  );
}

interface InvoicePreviewDialogProps {
  invoice: CreatedInvoiceRecord | null;
  onOpenChange: (open: boolean) => void;
}

export function InvoicePreviewDialog({
  invoice,
  onOpenChange,
}: InvoicePreviewDialogProps) {
  return (
    <Dialog open={Boolean(invoice)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        {invoice && (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2 text-[#102541]">
                <span>Invoice {invoice.reference}</span>
                <InvoicePaymentStatusBadge status={invoice.paymentStatus} />
                {invoice.propertySource === "custom" && (
                  <span className="inline-flex items-center rounded-full border border-[#E5DCCB] bg-[#FAF8F4] px-2 py-0.5 text-[11px] font-medium text-[#7C6746]">
                    Custom Property
                  </span>
                )}
              </DialogTitle>
              <DialogDescription>
                {invoice.branchDisplayName} · Issued {formatInvoiceDateUk(invoice.invoiceDate)} ·
                Due {formatInvoiceDateUk(invoice.dueDate)}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] p-3.5 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                    Property Address
                  </p>
                  <p className="mt-0.5 font-semibold text-[#102541]">
                    {invoice.propertyCode ? `${invoice.propertyCode} — ` : ""}
                    {invoice.propertyAddress}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                    Invoice To
                  </p>
                  <p className="mt-0.5 font-semibold text-[#102541]">{invoice.recipientName}</p>
                  <p className="text-xs text-[#4B5563] whitespace-pre-line">
                    {invoice.recipientAddress}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] bg-[#F8F9FA] font-semibold text-[#252B35]">
                      <th className="px-3 py-2">Description</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Unit Price</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF0F4]">
                    {invoice.items.map((item, idx) => (
                      <tr key={`${invoice.id}-item-${idx}`}>
                        <td className="px-3 py-2 text-[#1E242E]">{item.description}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{item.quantity}</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatInvoiceGbp(item.unitPrice)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold text-[#102541] tabular-nums">
                          {formatInvoiceGbp(item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[#E5E7EB] bg-[#FAF8F4] font-bold text-[#102541]">
                      <td colSpan={3} className="px-3 py-2.5 text-right">
                        Total (GBP)
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {formatInvoiceGbp(invoice.total)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-white p-3 text-xs text-[#4B5563]">
                <p className="font-semibold text-[#102541]">Bank Details</p>
                <p className="mt-1">
                  {invoice.bankDetails.accountName} · {invoice.bankDetails.bankName} · Sort Code{" "}
                  {invoice.bankDetails.sortCode} · Account {invoice.bankDetails.accountNumber}
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const filename = downloadBrandedInvoicePdf(invoice);
                  toast.success(`Downloaded ${filename}`);
                }}
                className="bg-[#102541] text-white hover:bg-[#19355B]"
              >
                <Download className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
                Download PDF
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
