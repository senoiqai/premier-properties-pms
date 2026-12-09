"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, Eye, FileText, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PermissionGate } from "@/components/shared/permission-gate";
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

export function ComplianceDocumentsView({ recordId }: { recordId: string }) {
  const { getRecordById } = useComplianceStore();
  const record = getRecordById(recordId);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentData | null>(null);

  if (!record) return null;

  const openPreview = (doc: CertificateDocumentVersion) => {
    setPreviewDoc({
      name: doc.fileName,
      category: doc.certificateType,
      fileSize: doc.fileSize,
      subtitle: `${record.propertyName} · ${doc.isCurrent ? "Current Certificate" : "Archived Previous Version"}`,
      metadata: [
        { label: "Document Name", value: doc.fileName },
        { label: "Certificate Type", value: doc.certificateType },
        { label: "Issue Date", value: formatUkDate(doc.issueDate) },
        { label: "Expiry Date", value: formatUkDate(doc.expiryDate) },
        { label: "Uploaded Date", value: formatUkDate(doc.uploadedDate) },
        { label: "Uploaded By", value: doc.uploadedBy },
      ],
    });
  };

  const handleDownload = (doc: CertificateDocumentVersion) => {
    triggerMockPdfDownload(doc.fileName, `${doc.certificateType} — ${record.propertyName}`, [
      `Property: ${record.propertyName} (${record.unitName})`,
      `Version: ${doc.isCurrent ? "Current" : "Previous Archived Version"}`,
      `Issue Date: ${formatUkDate(doc.issueDate)}`,
      `Expiry Date: ${formatUkDate(doc.expiryDate)}`,
      `Uploaded By: ${doc.uploadedBy}`,
    ]);
    toast.success(`Downloaded ${doc.fileName} (Mock preview)`);
  };

  return (
    <div className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5 text-[#222222]">
            <FileText className="h-5 w-5 text-[#222222]" aria-hidden="true" />
            <h2 className="text-base font-bold">Certificate Documents</h2>
          </div>
          <p className="mt-0.5 text-sm text-[#666666]">
            Current and previous certificate versions linked to this compliance record.
          </p>
        </div>

        <PermissionGate permission="compliance:write">
          <Button
            asChild
            className="h-10 rounded-lg bg-[#0D203B] px-4 text-sm font-medium text-white hover:bg-[#17335C]"
          >
            <Link href={`/compliance/${record.id}/replace`}>
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload Replacement
            </Link>
          </Button>
        </PermissionGate>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[#EEF0F4]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E8EDF3] bg-[#F7F8FA] text-[#222222]">
              <th className="px-4 py-3.5 font-semibold">Document Name</th>
              <th className="px-4 py-3.5 text-center font-semibold">Certificate Type</th>
              <th className="px-4 py-3.5 text-center font-semibold">Issue Date</th>
              <th className="px-4 py-3.5 text-center font-semibold">Expiry Date</th>
              <th className="px-4 py-3.5 text-center font-semibold">Uploaded Date</th>
              <th className="px-4 py-3.5 text-center font-semibold">Uploaded By</th>
              <th className="px-4 py-3.5 text-center font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF0F4]">
            {record.documents.map((doc) => (
              <tr key={doc.id} className="transition-colors hover:bg-[#FAF8F4]">
                <td className="px-4 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[#222222]">{doc.fileName}</span>
                    <span
                      className={
                        doc.isCurrent
                          ? "rounded-full bg-[#16A34A]/10 px-2 py-0.5 text-[11px] font-semibold text-[#16A34A]"
                          : "rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#64748B]"
                      }
                    >
                      {doc.isCurrent ? "Current" : "Previous"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#666666]">
                    {doc.fileType} · {doc.fileSize}
                  </p>
                </td>
                <td className="px-4 py-4 text-center text-[#222222]">
                  {doc.certificateType}
                </td>
                <td className="px-4 py-4 text-center whitespace-nowrap text-[#222222]">
                  {formatUkDate(doc.issueDate)}
                </td>
                <td className="px-4 py-4 text-center whitespace-nowrap text-[#222222]">
                  {formatUkDate(doc.expiryDate)}
                </td>
                <td className="px-4 py-4 text-center whitespace-nowrap text-[#666666]">
                  {formatUkDate(doc.uploadedDate)}
                </td>
                <td className="px-4 py-4 text-center text-[#222222]">
                  {doc.uploadedBy}
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center justify-center gap-2.5 text-xs font-medium text-[#4B5563]">
                    <button
                      type="button"
                      onClick={() => openPreview(doc)}
                      className="inline-flex items-center gap-1 transition-colors hover:text-[#0D203B] cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      View
                    </button>
                    <span className="text-[#CBD5E1]" aria-hidden="true">
                      |
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDownload(doc)}
                      className="inline-flex items-center gap-1 transition-colors hover:text-[#0D203B] cursor-pointer"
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

      <DocumentPreviewDialog
        document={previewDoc}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
      />
    </div>
  );
}
