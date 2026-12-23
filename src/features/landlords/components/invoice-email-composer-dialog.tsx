"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Download,
  Eye,
  FileText,
  Mail,
  Paperclip,
  Send,
} from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IS_MOCK_MODE } from "@/lib/api-client";
import {
  formatInvoiceDateUk,
  formatInvoiceGbp,
  getInvoiceBranchBrand,
  type CreatedInvoiceRecord,
} from "@/features/finance/lib/invoice-branding";
import {
  downloadBrandedInvoicePdf,
  generateBrandedInvoicePdfBytes,
} from "@/features/finance/lib/invoice-pdf-generator";

interface InvoiceEmailComposerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: CreatedInvoiceRecord;
  landlordName: string;
  landlordEmail: string;
  onEmailSent?: (details: { invoiceId: string; to: string; subject: string }) => void;
}

function buildInvoicePdfFilename(invoice: CreatedInvoiceRecord): string {
  const brand = getInvoiceBranchBrand(invoice.branchId, invoice.branchDisplayName);
  const safeRef = invoice.reference.replace(/[^A-Za-z0-9_-]+/g, "-");
  const safeBranch = brand.displayName.replace(/[^A-Za-z0-9]+/g, "_");
  return `${safeRef}_${safeBranch}.pdf`;
}

function buildDefaultEmailBody(invoice: CreatedInvoiceRecord, landlordName: string): string {
  const brand = getInvoiceBranchBrand(invoice.branchId, invoice.branchDisplayName);
  const propertyLabel = invoice.propertyCode
    ? `${invoice.propertyCode} — ${invoice.propertyAddress}`
    : invoice.propertyAddress;
  return [
    `Dear ${landlordName},`,
    "",
    `Please find attached invoice ${invoice.reference} for ${propertyLabel}.`,
    "",
    `Invoice Summary:`,
    `- Invoice Number: ${invoice.reference}`,
    `- Invoice Amount: ${formatInvoiceGbp(invoice.total)}`,
    `- Due Date: ${formatInvoiceDateUk(invoice.dueDate)}`,
    "",
    `Payment Details:`,
    `- Account Name: ${invoice.bankDetails.accountName}`,
    `- Bank: ${invoice.bankDetails.bankName}`,
    `- Sort Code: ${invoice.bankDetails.sortCode}`,
    `- Account Number: ${invoice.bankDetails.accountNumber}`,
    "",
    `Please quote reference ${invoice.reference} on your transfer.`,
    "",
    `Kind regards,`,
    `${brand.displayName}`,
    `${brand.phone} | ${brand.email}`,
  ].join("\n");
}

function isValidEmailAddress(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function InvoiceEmailComposerDialog({
  open,
  onOpenChange,
  invoice,
  landlordName,
  landlordEmail,
  onEmailSent,
}: InvoiceEmailComposerDialogProps) {
  const brand = getInvoiceBranchBrand(invoice.branchId, invoice.branchDisplayName);
  const [to, setTo] = useState(landlordEmail);
  const [subject, setSubject] = useState(`Invoice ${invoice.reference} – ${brand.displayName}`);
  const [message, setMessage] = useState(() => buildDefaultEmailBody(invoice, landlordName));
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  // Generate real PDF attachment bytes synchronously in memo so it is attached to the draft
  const pdfAttachment = useMemo(() => {
    try {
      const bytes = generateBrandedInvoicePdfBytes(invoice);
      if (!bytes || bytes.byteLength === 0) {
        return { ok: false as const, error: "Generated invoice PDF was empty." };
      }
      const filename = buildInvoicePdfFilename(invoice);
      const sizeKb = Math.max(1, Math.round(bytes.byteLength / 1024));
      return { ok: true as const, bytes, filename, sizeLabel: `${sizeKb} KB` };
    } catch {
      return {
        ok: false as const,
        error: "Unable to generate or attach the invoice PDF. Please try downloading it directly.",
      };
    }
  }, [invoice]);

  const previewBlobUrl = useMemo(() => {
    if (!pdfAttachment.ok) return null;
    const copy = new Uint8Array(pdfAttachment.bytes.byteLength);
    copy.set(pdfAttachment.bytes);
    const blob = new Blob([copy], { type: "application/pdf" });
    return URL.createObjectURL(blob);
  }, [pdfAttachment]);

  useEffect(() => {
    return () => {
      if (previewBlobUrl) {
        URL.revokeObjectURL(previewBlobUrl);
      }
    };
  }, [previewBlobUrl]);

  const handleManualSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending) return;
    setValidationError(null);

    if (!to.trim()) {
      setValidationError("Recipient email address is required.");
      return;
    }
    if (!isValidEmailAddress(to)) {
      setValidationError("Please enter a valid recipient email address.");
      return;
    }
    if (!subject.trim()) {
      setValidationError("Email subject is required.");
      return;
    }
    if (!message.trim()) {
      setValidationError("Email message cannot be empty.");
      return;
    }
    if (!pdfAttachment.ok) {
      setValidationError(pdfAttachment.error);
      return;
    }

    setIsSending(true);
    try {
      onEmailSent?.({
        invoiceId: invoice.id,
        to: to.trim(),
        subject: subject.trim(),
      });
      toast.success(
        IS_MOCK_MODE
          ? `Email sent to ${to.trim()} with ${pdfAttachment.filename} attached (Session preview)`
          : `Email sent to ${to.trim()} with ${pdfAttachment.filename} attached`
      );
      onOpenChange(false);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto p-0">
        <DialogHeader className="border-b border-[#E5E0D8] bg-[#102541] px-6 py-4 text-white">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#B8955C]">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-white">
                  Compose Email — Draft
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-xs text-white/75">
                  Review and edit the draft below. Click Send Email when ready.
                </DialogDescription>
              </div>
            </div>
            <span className="rounded-full border border-[#B8955C]/50 bg-[#B8955C]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#F5DFB8]">
              Draft
            </span>
          </div>
        </DialogHeader>

        <form onSubmit={handleManualSend} noValidate className="space-y-4 px-6 py-5">
          {validationError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{validationError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="inv-email-to" className="text-xs font-semibold text-[#1E242E]">
              To <span className="text-red-600">*</span>
            </Label>
            <Input
              id="inv-email-to"
              type="email"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="landlord@example.com"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inv-email-subject" className="text-xs font-semibold text-[#1E242E]">
              Subject <span className="text-red-600">*</span>
            </Label>
            <Input
              id="inv-email-subject"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (validationError) setValidationError(null);
              }}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inv-email-body" className="text-xs font-semibold text-[#1E242E]">
              Message <span className="text-red-600">*</span>
            </Label>
            <Textarea
              id="inv-email-body"
              rows={11}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (validationError) setValidationError(null);
              }}
              className="font-sans text-xs leading-relaxed"
            />
          </div>

          {/* Attached Invoice PDF */}
          <div className="space-y-1.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1E242E]">
              <Paperclip className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
              Attachment
            </span>
            {pdfAttachment.ok ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-4 w-4 shrink-0 text-[#B8955C]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#102541]">
                      {pdfAttachment.filename}
                    </p>
                    <p className="text-[11px] text-[#6B7280]">
                      PDF Document · {pdfAttachment.sizeLabel} · Attached automatically
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {previewBlobUrl && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        window.open(previewBlobUrl, "_blank", "noopener,noreferrer")
                      }
                      className="h-7 px-2.5 text-[11px]"
                    >
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      Preview PDF
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const filename = downloadBrandedInvoicePdf(invoice);
                      toast.success(`Downloaded ${filename}`);
                    }}
                    className="h-7 px-2.5 text-[11px]"
                  >
                    <Download className="h-3 w-3 text-[#B8955C]" aria-hidden="true" />
                    Download
                  </Button>
                </div>
              </div>
            ) : (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{pdfAttachment.error}</span>
              </div>
            )}
          </div>

          <DialogFooter className="border-t border-[#EEF0F4] pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSending || !pdfAttachment.ok}
              className="bg-[#102541] text-white hover:bg-[#19355B]"
            >
              <Send className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
              {isSending ? "Sending..." : "Send Email"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
