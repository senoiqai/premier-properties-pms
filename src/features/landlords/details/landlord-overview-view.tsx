"use client";

import React, { useMemo, useState } from "react";
import { SafePropertyLink } from "@/features/properties/shared/safe-property-link";
import {
  AlertCircle,
  Building2,
  ClipboardList,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Landmark,
  Lock,
  Mail,
  Receipt,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useFinanceStore } from "@/features/finance/context/finance-store-context";
import {
  InvoicePaymentStatusBadge,
  InvoicePreviewDialog,
} from "@/features/finance/components/invoice-preview-dialog";
import {
  formatInvoiceDateUk,
  formatInvoiceGbp,
  type CreatedInvoiceRecord,
} from "@/features/finance/lib/invoice-branding";
import { downloadBrandedInvoicePdf } from "@/features/finance/lib/invoice-pdf-generator";
import { InvoiceEmailComposerDialog } from "@/features/landlords/components/invoice-email-composer-dialog";
import { useLandlordsStore } from "@/features/landlords/context/landlords-store-context";
import {
  formatGbp,
  formatLandlordAddress,
  type LandlordRecord,
} from "@/features/landlords/data/landlords-module-data";
import { formatDate } from "@/lib/utils";

function invoiceBelongsToLandlord(
  invoice: CreatedInvoiceRecord,
  landlord: LandlordRecord
): boolean {
  if (invoice.landlordId) {
    return invoice.landlordId === landlord.id;
  }
  const normalizedLandlordName = landlord.profile.fullName.trim().toLowerCase();
  if (
    normalizedLandlordName &&
    invoice.recipientName.trim().toLowerCase() === normalizedLandlordName
  ) {
    return true;
  }
  if (invoice.propertySource === "registered") {
    const invAddr = invoice.propertyAddress.trim().toLowerCase();
    return landlord.linkedProperties.some((prop) => {
      const propAddr = prop.propertyAddress.trim().toLowerCase();
      return propAddr.length > 0 && invAddr.includes(propAddr);
    });
  }
  return false;
}

export function LandlordOverviewView({ landlordId }: { landlordId: string }) {
  const { getLandlordById } = useLandlordsStore();
  const { createdInvoices } = useFinanceStore();
  const landlord = getLandlordById(landlordId);

  const [previewInvoice, setPreviewInvoice] = useState<CreatedInvoiceRecord | null>(null);
  const [emailDraftInvoice, setEmailDraftInvoice] = useState<CreatedInvoiceRecord | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const landlordInvoices = useMemo(() => {
    if (!landlord) return [];
    return createdInvoices
      .filter((inv) => invoiceBelongsToLandlord(inv, landlord))
      .sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate));
  }, [createdInvoices, landlord]);

  if (!landlord) return null;

  const formattedAddress = formatLandlordAddress(landlord.profile.address);

  const handleOpenSendEmail = (inv: CreatedInvoiceRecord) => {
    setEmailError(null);
    const savedEmail = landlord.profile.email?.trim() ?? "";
    if (!savedEmail) {
      const msg =
        "Cannot compose email: this landlord does not have a saved email address. Please add an email address in Edit Landlord first.";
      setEmailError(msg);
      toast.error(msg);
      return;
    }
    setEmailDraftInvoice(inv);
  };

  return (
    <div className="space-y-5">
      {/* Top 2-Column Cards: Landlord Information + Bank Details */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Landlord Information */}
        <section className="rounded-xl border border-[#E5E0D8] bg-white px-6 py-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2.5 text-[#111827]">
            <User className="h-5 w-5 text-[#1E242E]" aria-hidden="true" />
            <h2 className="text-sm font-bold">Landlord Information</h2>
          </div>
          <dl className="divide-y divide-[#EEF0F4] text-sm">
            <KeyValueRow
              label={
                landlord.profile.landlordType === "Company"
                  ? "Company Name"
                  : "Full Name"
              }
              value={landlord.profile.fullName}
            />
            {landlord.profile.landlordType === "Company" &&
              landlord.profile.companyRegistrationNumber && (
                <KeyValueRow
                  label="Company Reg. No."
                  value={landlord.profile.companyRegistrationNumber}
                />
              )}
            {landlord.profile.landlordType === "Company" &&
              landlord.profile.primaryContactName && (
                <KeyValueRow
                  label="Primary Contact"
                  value={landlord.profile.primaryContactName}
                />
              )}
            <KeyValueRow label="Email" value={landlord.profile.email} />
            <KeyValueRow label="Phone" value={landlord.profile.phone} />
            <KeyValueRow label="Address" value={formattedAddress} />
          </dl>
        </section>

        {/* Bank Details */}
        <section className="rounded-xl border border-[#E5E0D8] bg-white px-6 py-5 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 text-[#111827]">
              <Landmark className="h-5 w-5 text-[#1E242E]" aria-hidden="true" />
              <h2 className="text-sm font-bold">Bank Details (Can be added later)</h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-medium text-[#92400E]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Confidential
            </span>
          </div>
          <dl className="divide-y divide-[#EEF0F4] text-sm">
            <KeyValueRow label="Bank Name" value={landlord.bankDetails.bankName} />
            <KeyValueRow
              label="Account Holder"
              value={landlord.bankDetails.accountHolder}
            />
            <KeyValueRow
              label="Account Number"
              value={landlord.bankDetails.maskedAccountNumber}
            />
            <KeyValueRow
              label="Sort Code"
              value={landlord.bankDetails.maskedSortCode}
            />
          </dl>
        </section>
      </div>

      {/* Tenancy & Assignment Card */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white px-6 py-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2.5 text-[#111827]">
          <ClipboardList className="h-5 w-5 text-[#1E242E]" aria-hidden="true" />
          <h2 className="text-sm font-bold">Tenancy &amp; Assignment</h2>
        </div>

        {landlord.tenancyAssignment ? (
          <div className="grid grid-cols-1 gap-4 divide-y divide-[#E5E7EB] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
            <div className="pt-2 lg:pt-0 lg:pr-4">
              <p className="text-xs text-[#6B7280]">Tenant Type</p>
              <span
                className={
                  landlord.tenancyAssignment.tenantType === "Council"
                    ? "mt-1.5 inline-flex items-center rounded-full border border-[#B8955C]/45 bg-[#FAF8F4] px-2.5 py-0.5 text-xs font-semibold text-[#102541]"
                    : "mt-1.5 inline-flex items-center rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-semibold text-[#15803D]"
                }
              >
                {landlord.tenancyAssignment.tenantType}
              </span>
            </div>
            <div className="pt-3 lg:pt-0 lg:px-5">
              <p className="text-xs text-[#6B7280]">Property</p>
              <p className="mt-1.5 text-sm font-bold text-[#111827]">
                {landlord.tenancyAssignment.propertyAddress}
              </p>
            </div>
            <div className="pt-3 lg:pt-0 lg:px-5">
              <p className="text-xs text-[#6B7280]">Unit / Room</p>
              <p className="mt-1.5 text-sm font-bold text-[#111827]">
                {landlord.tenancyAssignment.unitLabel ?? "Whole property"}
              </p>
            </div>
            <div className="pt-3 lg:pt-0 lg:px-5">
              <p className="text-xs text-[#6B7280]">Move-in Date</p>
              <p className="mt-1.5 text-sm font-bold text-[#111827]">
                {landlord.tenancyAssignment.moveInDate
                  ? formatDate(landlord.tenancyAssignment.moveInDate)
                  : "—"}
              </p>
            </div>
            <div className="pt-3 lg:pt-0 lg:px-5">
              <p className="text-xs text-[#6B7280]">Lease End Date</p>
              <p className="mt-1.5 text-sm font-bold text-[#111827]">
                {landlord.tenancyAssignment.leaseEndDate
                  ? formatDate(landlord.tenancyAssignment.leaseEndDate)
                  : "—"}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[#6B7280]">
            No tenancy &amp; assignment details recorded for this landlord yet. Use Edit Landlord
            to assign a property, unit/room, and lease dates.
          </p>
        )}
      </section>

      {/* Middle Full-Width Card: Linked Properties */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white px-6 py-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2.5 text-[#111827]">
          <Building2 className="h-5 w-5 text-[#1E242E]" aria-hidden="true" />
          <h2 className="text-sm font-bold">Linked Properties</h2>
        </div>

        {landlord.linkedProperties.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#DCD6CC] bg-[#FAF8F4] px-4 py-6 text-center text-sm text-[#6B7280]">
            No properties are currently linked to this landlord record.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#EEF0F4]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EDF3] bg-[#F7F8FA] text-[#111827]">
                  <th className="px-4 py-3 font-semibold">Property Address</th>
                  <th className="px-4 py-3 text-center font-semibold">Type</th>
                  <th className="px-4 py-3 text-center font-semibold">Branch</th>
                  <th className="px-4 py-3 text-center font-semibold">
                    Guaranteed Rent Agreement
                  </th>
                  <th className="px-4 py-3 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {landlord.linkedProperties.map((prop) => (
                  <tr
                    key={`${prop.propertyId}-${prop.propertyAddress}`}
                    className="transition-colors hover:bg-[#FAF8F4]"
                  >
                    <td className="px-4 py-3.5 font-medium text-[#1E242E]">
                      {prop.propertyAddress}
                    </td>
                    <td className="px-4 py-3.5 text-center text-[#252B35]">
                      {prop.propertyType}
                    </td>
                    <td className="px-4 py-3.5 text-center text-[#252B35]">
                      {prop.branch}
                    </td>
                    <td className="px-4 py-3.5 text-center font-medium text-[#252B35]">
                      {prop.guaranteedRentStatus}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <SafePropertyLink
                        reference={{ propertyName: prop.propertyAddress }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] transition-colors hover:text-[#102541]"
                        unresolvedFallback={
                          <span className="inline-flex items-center rounded border border-[#E5E7EB] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                            Not linked
                          </span>
                        }
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        View Property
                      </SafePropertyLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Bottom Full-Width Card: Guaranteed Rent Agreement */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white px-6 py-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2.5 text-[#111827]">
          <FileText className="h-5 w-5 text-[#1E242E]" aria-hidden="true" />
          <h2 className="text-sm font-bold">Guaranteed Rent Agreement</h2>
        </div>

        {landlord.guaranteedRentAgreement ? (
          <div className="grid grid-cols-1 gap-4 divide-y divide-[#E5E7EB] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
            <AgreementMetric
              label="Contract Start Date"
              value={landlord.guaranteedRentAgreement.contractStartDate}
              first
            />
            <AgreementMetric
              label="Contract End Date"
              value={landlord.guaranteedRentAgreement.contractEndDate}
            />
            <AgreementMetric
              label="Payout Amount"
              value={formatGbp(landlord.guaranteedRentAgreement.payoutAmount)}
            />
            <AgreementMetric
              label="Payout Frequency"
              value={landlord.guaranteedRentAgreement.payoutFrequency}
            />
            <AgreementMetric
              label="Paid During Void Periods"
              value={landlord.guaranteedRentAgreement.paidDuringVoidPeriods}
            />
          </div>
        ) : (
          <p className="text-sm text-[#6B7280]">
            No active Guaranteed Rent Agreement is linked to this landlord record.
          </p>
        )}
      </section>

      {/* Invoices Section (immediately below Guaranteed Rent Agreement) */}
      <section
        aria-labelledby="landlord-invoices-heading"
        className="rounded-xl border border-[#E5E0D8] bg-white px-6 py-5 shadow-xs"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-[#111827]">
            <Receipt className="h-5 w-5 text-[#1E242E]" aria-hidden="true" />
            <h2 id="landlord-invoices-heading" className="text-sm font-bold">
              Invoices
            </h2>
            <span className="inline-flex items-center rounded-full border border-[#E5E0D8] bg-[#FAF8F4] px-2 py-0.5 text-[11px] font-semibold text-[#102541] tabular-nums">
              {landlordInvoices.length}
            </span>
          </div>
          <p className="text-xs text-[#6B7280]">
            Sorted by invoice date (newest first) · Includes registered and custom properties
          </p>
        </div>

        {emailError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{emailError}</span>
          </div>
        )}

        {landlordInvoices.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#DCD6CC] bg-[#FAF8F4] px-4 py-6 text-center text-sm text-[#6B7280]">
            No invoices found for this landlord.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#EEF0F4]">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EDF3] bg-[#F7F8FA] text-xs font-semibold text-[#111827]">
                  <th className="px-4 py-3 whitespace-nowrap">Invoice Number</th>
                  <th className="px-4 py-3 whitespace-nowrap">Invoice Date</th>
                  <th className="px-4 py-3">Property Address / Custom Property Name</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Invoice Amount</th>
                  <th className="px-4 py-3 whitespace-nowrap">Due Date</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Payment Status</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {landlordInvoices.map((inv) => (
                  <tr key={inv.id} className="transition-colors hover:bg-[#FAF8F4]">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-mono text-xs font-bold text-[#102541]">
                        {inv.reference}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-[#252B35]">
                      {formatInvoiceDateUk(inv.invoiceDate)}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#1E242E]">
                        {inv.propertyCode ? `${inv.propertyCode} — ` : ""}
                        {inv.propertyAddress}
                      </p>
                      {inv.propertySource === "custom" && (
                        <span className="mt-1 inline-flex items-center rounded-full border border-[#E5DCCB] bg-[#FAF8F4] px-2 py-0.5 text-[10px] font-medium text-[#7C6746]">
                          Custom Property
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-[#102541] whitespace-nowrap tabular-nums">
                      {formatInvoiceGbp(inv.total)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-[#252B35]">
                      {formatInvoiceDateUk(inv.dueDate)}
                    </td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap">
                      <InvoicePaymentStatusBadge status={inv.paymentStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewInvoice(inv)}
                          className="h-8 border-[#DCD6CC] bg-white px-2.5 text-xs font-semibold text-[#102541] hover:border-[#B8955C] hover:bg-[#FAF8F4]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          View Invoice
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            try {
                              const filename = downloadBrandedInvoicePdf(inv);
                              toast.success(`Downloaded ${filename}`);
                            } catch {
                              toast.error("Unable to generate invoice PDF.");
                            }
                          }}
                          className="h-8 border-[#DCD6CC] bg-white px-2.5 text-xs font-semibold text-[#102541] hover:border-[#B8955C] hover:bg-[#FAF8F4]"
                        >
                          <Download className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
                          Download
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleOpenSendEmail(inv)}
                          className="h-8 bg-[#102541] px-2.5 text-xs font-semibold text-white hover:bg-[#19355B]"
                        >
                          <Mail className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
                          Send Email
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Shared Invoice Preview Dialog */}
      <InvoicePreviewDialog
        invoice={previewInvoice}
        onOpenChange={(open) => {
          if (!open) setPreviewInvoice(null);
        }}
      />

      {/* Pre-Filled Email Draft Composer Dialog (never sends automatically) */}
      {emailDraftInvoice && (
        <InvoiceEmailComposerDialog
          key={emailDraftInvoice.id}
          open={Boolean(emailDraftInvoice)}
          onOpenChange={(open) => {
            if (!open) setEmailDraftInvoice(null);
          }}
          invoice={emailDraftInvoice}
          landlordName={landlord.profile.fullName}
          landlordEmail={landlord.profile.email}
        />
      )}
    </div>
  );
}

function KeyValueRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="font-medium text-[#1E242E]">{label}</dt>
      <dd className="text-right text-[#4B5563]">{value}</dd>
    </div>
  );
}

function AgreementMetric({
  label,
  value,
  first = false,
}: {
  label: string;
  value: string;
  first?: boolean;
}) {
  return (
    <div className={first ? "pt-2 lg:pt-0 lg:pr-4" : "pt-3 lg:pt-0 lg:px-5"}>
      <p className="text-xs text-[#6B7280]">{label}</p>
      <p className="mt-1.5 text-sm font-bold text-[#111827]">{value}</p>
    </div>
  );
}
