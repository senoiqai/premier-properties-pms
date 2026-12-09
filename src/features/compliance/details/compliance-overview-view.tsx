"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  Download,
  Eye,
  FileText,
  History,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PermissionGate } from "@/components/shared/permission-gate";
import {
  DocumentPreviewDialog,
  type PreviewDocumentData,
} from "@/features/properties/shared/document-preview-dialog";
import { triggerMockPdfDownload } from "@/features/properties/shared/download-helper";
import { SafePropertyLink } from "@/features/properties/shared/safe-property-link";
import { ComplianceStatusBadge } from "@/features/compliance/components/compliance-status-badge";
import { useComplianceStore } from "@/features/compliance/context/compliance-store-context";
import {
  calculateDaysRemaining,
  computeExpiryStatus,
  formatDaysLeftLabel,
  formatUkDate,
  type CertificateDocumentVersion,
} from "@/features/compliance/data/compliance-module-data";
import { cn } from "@/lib/utils";

export function ComplianceOverviewView({ recordId }: { recordId: string }) {
  const { getRecordById } = useComplianceStore();
  const record = getRecordById(recordId);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentData | null>(null);

  if (!record) return null;

  const daysLeft = calculateDaysRemaining(record.expiryDate);
  const status = computeExpiryStatus(record.expiryDate);

  const openDocumentPreview = (doc: CertificateDocumentVersion) => {
    setPreviewDoc({
      name: doc.fileName,
      category: doc.certificateType,
      fileSize: doc.fileSize,
      subtitle: `${record.propertyName} · ${record.unitName}`,
      metadata: [
        { label: "Document Name", value: doc.fileName },
        { label: "File Type", value: doc.fileType },
        { label: "Issue Date", value: formatUkDate(doc.issueDate) },
        { label: "Expiry Date", value: formatUkDate(doc.expiryDate) },
        { label: "Uploaded Date", value: formatUkDate(doc.uploadedDate) },
        { label: "Uploaded By", value: doc.uploadedBy },
      ],
    });
  };

  const handleDownloadDoc = (doc: CertificateDocumentVersion) => {
    triggerMockPdfDownload(doc.fileName, `${doc.certificateType} — ${record.propertyName}`, [
      `Property: ${record.propertyName} (${record.unitName})`,
      `Related Party: ${record.relatedParty} (${record.relatedPartyRole})`,
      `Issue Date: ${formatUkDate(doc.issueDate)}`,
      `Expiry Date: ${formatUkDate(doc.expiryDate)}`,
      `Uploaded By: ${doc.uploadedBy}`,
    ]);
    toast.success(`Downloaded ${doc.fileName} (Mock preview)`);
  };

  const warningBannerClass =
    status === "Expired / Overdue"
      ? "border-[#DC2626]/25 bg-[#DC2626]/10 text-[#991B1B]"
      : status === "Expiring Soon"
        ? "border-[#D97706]/30 bg-[#FEF3C7] text-[#92400E]"
        : status === "Upcoming"
          ? "border-[#2563EB]/25 bg-[#2563EB]/10 text-[#1E40AF]"
          : "border-[#16A34A]/25 bg-[#16A34A]/10 text-[#166534]";

  const warningMessage =
    daysLeft <= 0
      ? `This certificate expired ${Math.abs(daysLeft)} day${Math.abs(daysLeft) === 1 ? "" : "s"} ago (${formatUkDate(record.expiryDate)}).`
      : `This certificate expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"} (${formatUkDate(record.expiryDate)}).`;

  return (
    <div className="space-y-5">
      {/* Top 2-Column Layout matching Screenshot 3 */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left Card: Compliance Details */}
        <section className="rounded-xl border border-[#E5E0D8] bg-white px-6 py-5 shadow-xs lg:col-span-7">
          <div className="mb-3 flex items-center gap-2.5 text-[#222222]">
            <AlertCircle className="h-5 w-5 text-[#222222]" aria-hidden="true" />
            <h2 className="text-base font-bold">Compliance Details</h2>
          </div>

          <dl className="divide-y divide-[#EEF0F4] text-sm">
            <DetailRow label="Record Type" value={record.recordType} />
            <DetailRow label="Certificate Type" value={record.certificateType} />
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#222222]">Property</dt>
              <dd className="text-right">
                <SafePropertyLink
                  reference={{ propertyName: record.propertyName }}
                  showUnlinkedBadge
                  className="font-medium text-[#0D203B] hover:underline"
                  unresolvedClassName="justify-end font-medium text-[#252B35]"
                >
                  {record.propertyName}
                </SafePropertyLink>
              </dd>
            </div>
            <DetailRow label="Unit" value={record.unitName} />
            <DetailRow
              label="Related Party"
              value={`${record.relatedParty} (${record.relatedPartyRole})`}
            />
            <DetailRow label="Issue Date" value={formatUkDate(record.issueDate)} />
            <DetailRow label="Expiry Date" value={formatUkDate(record.expiryDate)} />
            <DetailRow label="Days Left" value={formatDaysLeftLabel(record.expiryDate)} />
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#222222]">Status</dt>
              <dd>
                <ComplianceStatusBadge status={status} />
              </dd>
            </div>
          </dl>
        </section>

        {/* Right Column: Current Certificate + Next Action */}
        <div className="space-y-5 lg:col-span-5">
          {/* Current Certificate Card */}
          <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 text-[#222222]">
              <FileText className="h-5 w-5 text-[#222222]" aria-hidden="true" />
              <h2 className="text-base font-bold">Current Certificate</h2>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-4">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#DC2626]/10 text-[#DC2626]">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#222222]">
                    {record.currentDocument.fileName}
                  </p>
                  <p className="mt-1 text-xs text-[#666666]">
                    {record.currentDocument.fileType} · {record.currentDocument.fileSize} ·
                    Uploaded Date: {formatUkDate(record.currentDocument.uploadedDate)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Preview current certificate"
                  onClick={() => openDocumentPreview(record.currentDocument)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#DCD6CC] bg-white text-[#4B5563] hover:text-[#0D203B] cursor-pointer"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Download current certificate"
                  onClick={() => handleDownloadDoc(record.currentDocument)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#DCD6CC] bg-white text-[#4B5563] hover:text-[#0D203B] cursor-pointer"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          {/* Next Action Card */}
          <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 text-[#222222]">
              <Calendar className="h-5 w-5 text-[#222222]" aria-hidden="true" />
              <h2 className="text-base font-bold">Next Action</h2>
            </div>

            <div
              className={cn(
                "rounded-lg border px-4 py-3 text-center text-sm font-semibold",
                warningBannerClass
              )}
            >
              {warningMessage}
            </div>

            <PermissionGate permission="compliance:write">
              <div className="flex justify-center">
                <Button
                  asChild
                  className="h-10 rounded-lg bg-[#0D203B] px-6 text-sm font-medium text-white hover:bg-[#17335C]"
                >
                  <Link href={`/compliance/${record.id}/replace`}>
                    Renew / Update Certificate
                  </Link>
                </Button>
              </div>
            </PermissionGate>
          </section>
        </div>
      </div>

      {/* Bottom Full-Width Card: Renewal History Preview */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-[#222222]">
            <History className="h-5 w-5 text-[#222222]" aria-hidden="true" />
            <h2 className="text-base font-bold">Renewal History</h2>
          </div>
          <Link
            href={`/compliance/${record.id}/history`}
            className="text-xs font-semibold text-[#0D203B] underline underline-offset-4 hover:text-[#B89256]"
          >
            View Full History
          </Link>
        </div>

        {record.renewalHistory.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#DCD6CC] bg-[#FAF8F4] px-4 py-5 text-center text-sm text-[#666666]">
            No renewals recorded yet. When this certificate is replaced, the previous
            version will appear here automatically.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#EEF0F4]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EDF3] bg-[#F7F8FA] text-[#222222]">
                  <th className="px-4 py-3 font-semibold">Issue Date</th>
                  <th className="px-4 py-3 font-semibold">Expiry Date</th>
                  <th className="px-4 py-3 text-center font-semibold">Previous Document</th>
                  <th className="px-4 py-3 text-center font-semibold">Updated By</th>
                  <th className="px-4 py-3 text-center font-semibold">Renewal Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {record.renewalHistory.map((entry) => (
                  <tr key={entry.id} className="transition-colors hover:bg-[#FAF8F4]">
                    <td className="px-4 py-3.5 text-[#222222]">
                      {formatUkDate(entry.issueDate)}
                    </td>
                    <td className="px-4 py-3.5 text-[#222222]">
                      {formatUkDate(entry.expiryDate)}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => openDocumentPreview(entry.previousDocument)}
                        className="font-medium text-[#2563EB] underline underline-offset-2 hover:text-[#0D203B] cursor-pointer"
                      >
                        {entry.previousDocument.fileName}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-center text-[#222222]">
                      {entry.updatedBy}
                    </td>
                    <td className="px-4 py-3.5 text-center text-[#666666]">
                      {formatUkDate(entry.renewalDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <DocumentPreviewDialog
        document={previewDoc}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
      />
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="font-medium text-[#222222]">{label}</dt>
      <dd className="text-right text-[#666666]">{value}</dd>
    </div>
  );
}
