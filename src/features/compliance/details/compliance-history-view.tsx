"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ClipboardList, Download, Eye, History, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DocumentPreviewDialog,
  type PreviewDocumentData,
} from "@/features/properties/shared/document-preview-dialog";
import { triggerMockPdfDownload } from "@/features/properties/shared/download-helper";
import { useComplianceStore } from "@/features/compliance/context/compliance-store-context";
import {
  formatUkDate,
  type CertificateDocumentVersion,
} from "@/features/compliance/data/compliance-module-data";

export function ComplianceHistoryView({ recordId }: { recordId: string }) {
  const { getRecordById } = useComplianceStore();
  const record = getRecordById(recordId);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentData | null>(null);

  if (!record) return null;

  const openPreview = (doc: CertificateDocumentVersion) => {
    setPreviewDoc({
      name: doc.fileName,
      category: doc.certificateType,
      fileSize: doc.fileSize,
      subtitle: `${record.propertyName} · Archived Renewal Version`,
      metadata: [
        { label: "Document Name", value: doc.fileName },
        { label: "Issue Date", value: formatUkDate(doc.issueDate) },
        { label: "Expiry Date", value: formatUkDate(doc.expiryDate) },
        { label: "Uploaded By", value: doc.uploadedBy },
      ],
    });
  };

  const handleDownload = (doc: CertificateDocumentVersion) => {
    triggerMockPdfDownload(doc.fileName, `${doc.certificateType} — Archived Version`, [
      `Property: ${record.propertyName} (${record.unitName})`,
      `Issue Date: ${formatUkDate(doc.issueDate)}`,
      `Expiry Date: ${formatUkDate(doc.expiryDate)}`,
      `Uploaded By: ${doc.uploadedBy}`,
    ]);
    toast.success(`Downloaded ${doc.fileName} (Mock preview)`);
  };

  return (
    <div className="space-y-5">
      {/* Complete Renewals History Table */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5 text-[#222222]">
              <History className="h-5 w-5 text-[#222222]" aria-hidden="true" />
              <h2 className="text-base font-bold">Renewals History</h2>
            </div>
            <p className="mt-0.5 text-sm text-[#666666]">
              Every certificate replacement creates a permanent historical record below.
            </p>
          </div>

          <Button
            asChild
            className="h-10 rounded-lg bg-[#0D203B] px-4 text-sm font-medium text-white hover:bg-[#17335C]"
          >
            <Link href={`/compliance/${record.id}/replace`}>
              <Upload className="h-4 w-4" aria-hidden="true" />
              Renew / Replace Certificate
            </Link>
          </Button>
        </div>

        {record.renewalHistory.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#DCD6CC] bg-[#FAF8F4] px-4 py-8 text-center text-sm text-[#666666]">
            No previous certificate renewals recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#EEF0F4]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EDF3] bg-[#F7F8FA] text-[#222222]">
                  <th className="px-4 py-3.5 font-semibold">Issue Date</th>
                  <th className="px-4 py-3.5 font-semibold">Expiry Date</th>
                  <th className="px-4 py-3.5 font-semibold">Previous Document</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Updated By</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Renewal Date</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {record.renewalHistory.map((entry) => (
                  <tr key={entry.id} className="transition-colors hover:bg-[#FAF8F4]">
                    <td className="px-4 py-4 whitespace-nowrap text-[#222222]">
                      {formatUkDate(entry.issueDate)}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-[#222222]">
                      {formatUkDate(entry.expiryDate)}
                    </td>
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => openPreview(entry.previousDocument)}
                        className="font-medium text-[#2563EB] underline underline-offset-2 hover:text-[#0D203B] cursor-pointer"
                      >
                        {entry.previousDocument.fileName}
                      </button>
                      <span className="block text-xs text-[#666666]">
                        {entry.previousDocument.fileType} · {entry.previousDocument.fileSize}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-center text-[#222222]">
                      {entry.updatedBy}
                    </td>
                    <td className="px-4 py-4 text-center whitespace-nowrap font-medium text-[#222222]">
                      {formatUkDate(entry.renewalDate)}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-center gap-2.5 text-xs font-medium text-[#4B5563]">
                        <button
                          type="button"
                          onClick={() => openPreview(entry.previousDocument)}
                          className="inline-flex items-center gap-1 hover:text-[#0D203B] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Preview
                        </button>
                        <span className="text-[#CBD5E1]" aria-hidden="true">
                          |
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDownload(entry.previousDocument)}
                          className="inline-flex items-center gap-1 hover:text-[#0D203B] cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          Download
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Audit Trail Card */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 text-[#222222]">
          <ClipboardList className="h-5 w-5 text-[#222222]" aria-hidden="true" />
          <h2 className="text-base font-bold">Audit Trail</h2>
        </div>

        <ol className="relative space-y-0">
          {record.auditTrail.map((entry, idx) => {
            const isLast = idx === record.auditTrail.length - 1;
            return (
              <li
                key={entry.id}
                className={`relative pb-4 pl-7 ${isLast ? "pb-0" : ""}`}
              >
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[4px] top-4 bottom-0 w-px bg-[#CBD5E1]"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full bg-[#16A34A]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#222222]">
                    {entry.action}
                  </span>
                  <span className="text-xs font-medium text-[#666666]">
                    {entry.timestamp}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#666666]">{entry.detail}</p>
                <p className="mt-0.5 text-[11px] text-[#8A8F98]">By {entry.actor}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <DocumentPreviewDialog
        document={previewDoc}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
      />
    </div>
  );
}
