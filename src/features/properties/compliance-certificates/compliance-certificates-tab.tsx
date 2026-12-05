"use client";

import React, { useRef, useState } from "react";
import { CloudUpload, Eye, FileSearch, FileText, Plus, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PermissionGate } from "@/components/shared/permission-gate";
import {
  DocumentPreviewDialog,
  type PreviewDocumentData,
} from "@/features/properties/shared/document-preview-dialog";
import {
  CERTIFICATE_TYPES,
  computeCertificateStatus,
  getInitialPropertyCertificates,
  type CertificateStatus,
  type PropertyCertificateRecord,
} from "@/features/properties/compliance-certificates/types";
import type { Property } from "@/types/entities";
import { cn, formatDate } from "@/lib/utils";

const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

function getCertStatusClass(status: CertificateStatus): string {
  switch (status) {
    case "Valid":
      return "text-[#2E7D32] font-medium";
    case "Expiring Soon":
      return "text-[#D99B26] font-medium";
    case "Expired":
      return "text-[#C62828] font-medium";
  }
}

function CertificateRecordsTable({
  records,
  onUploadClick,
  onViewCertificate,
}: {
  records: PropertyCertificateRecord[];
  onUploadClick: () => void;
  onViewCertificate: (record: PropertyCertificateRecord) => void;
}) {
  return (
    <div className="rounded-xl border border-[#DDDDDD] bg-white p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FileText className="h-5 w-5 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />
          <h3 className="text-lg font-bold text-[#111111]">certificate records</h3>
        </div>

        <PermissionGate permission="compliance:write">
          <Button
            onClick={onUploadClick}
            size="sm"
            className="h-9 rounded-md bg-[#0B1F3B] px-4 text-xs font-medium text-white hover:bg-[#132F57] sm:text-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Upload Certificate
          </Button>
        </PermissionGate>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Certificate records table"
        className="table-scroll-region rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
      >
        <table className="w-full min-w-[540px] border-separate border-spacing-0 text-xs sm:text-sm">
          <caption className="sr-only">Property compliance certificates</caption>
          <thead>
            <tr className="bg-[#F5F6F8]">
              <th scope="col" className="rounded-l-lg px-3 py-3 text-left font-semibold text-[#111111]">
                Certificate Type
              </th>
              <th scope="col" className="px-3 py-3 text-center font-semibold text-[#111111]">
                Issue Date
              </th>
              <th scope="col" className="px-3 py-3 text-center font-semibold text-[#111111]">
                Expiry Date
              </th>
              <th scope="col" className="px-3 py-3 text-center font-semibold text-[#111111]">
                Status
              </th>
              <th scope="col" className="rounded-r-lg px-3 py-3 text-center font-semibold text-[#111111]">
                Document
              </th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id} className="transition-colors hover:bg-[#FAF8F4]">
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-left text-[#111111]">
                  <div className="flex items-center gap-2 max-w-[205px]">
                    <FileText className="h-4 w-4 shrink-0 text-[#4B5563]" aria-hidden="true" />
                    <span className="truncate font-medium" title={record.certificateType}>
                      {record.certificateType}
                    </span>
                  </div>
                </td>
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-[#1F2937] whitespace-nowrap">
                  {formatDate(record.issueDate)}
                </td>
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-[#1F2937] whitespace-nowrap">
                  {formatDate(record.expiryDate)}
                </td>
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center whitespace-nowrap">
                  <span className={getCertStatusClass(record.status)}>{record.status}</span>
                </td>
                <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onViewCertificate(record)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-white px-2.5 py-1 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F5F6F8] cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface CertificateUploadFormProps {
  selectRef: React.RefObject<HTMLSelectElement | null>;
  onSaveCertificate: (record: PropertyCertificateRecord) => void;
}

function CertificateUploadForm({
  selectRef,
  onSaveCertificate,
}: CertificateUploadFormProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [certificateType, setCertificateType] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const validateAndAttachFile = (file: File | null) => {
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    const validExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!validExt) {
      setFormError("Unsupported file type. Please upload a PDF, JPG, or PNG file.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFormError("File exceeds the 10 MB maximum size limit.");
      return;
    }
    setFormError(null);
    setSelectedFile(file);
  };

  const resetForm = () => {
    setCertificateType("");
    setIssueDate("");
    setExpiryDate("");
    setNotes("");
    setSelectedFile(null);
    setFormError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certificateType) {
      setFormError("Please select a certificate type.");
      return;
    }
    if (!issueDate || !expiryDate) {
      setFormError("Both Issue Date and Expiry Date are required.");
      return;
    }
    if (new Date(expiryDate) < new Date(issueDate)) {
      setFormError("Expiry Date must be on or after Issue Date.");
      return;
    }

    const computedStatus = computeCertificateStatus(expiryDate);
    const created: PropertyCertificateRecord = {
      id: `pcert-${Date.now()}`,
      certificateType,
      issueDate,
      expiryDate,
      status: computedStatus,
      fileName: selectedFile?.name ?? `${certificateType.replace(/\s+/g, "_")}.pdf`,
      fileSize: selectedFile
        ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB`
        : "480 KB",
      notes: notes.trim() || undefined,
    };

    onSaveCertificate(created);
    resetForm();
  };

  return (
    <div className="rounded-xl border border-[#DDDDDD] bg-white p-5">
      <div className="mb-4 flex items-center gap-2.5">
        <Upload className="h-5 w-5 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />
        <h3 className="text-lg font-bold text-[#111111]">certificate records</h3>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {formError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {formError}
          </div>
        )}

        {/* Certificate Type */}
        <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[130px_1fr]">
          <Label htmlFor="cc-type" className="text-xs font-semibold text-[#111111] sm:text-sm">
            Certificate Type <span className="text-[#C62828]">*</span>
          </Label>
          <select
            ref={selectRef}
            id="cc-type"
            required
            value={certificateType}
            onChange={(e) => {
              setCertificateType(e.target.value);
              setFormError(null);
            }}
            className="flex h-10 w-full rounded-lg border border-[#DDDDDD] bg-white px-3 text-sm text-[#111111]"
          >
            <option value="">select certificate type</option>
            {CERTIFICATE_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        {/* Drag & Drop File Upload */}
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="sr-only"
            onChange={(e) => validateAndAttachFile(e.target.files?.[0] ?? null)}
          />
          {selectedFile ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#B08D57]/50 bg-[#FAF8F4] px-3.5 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="h-5 w-5 shrink-0 text-[#B08D57]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#111111]">
                    {selectedFile.name}
                  </p>
                  <p className="text-[11px] text-[#666666]">
                    {(selectedFile.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                aria-label="Remove selected certificate file"
                className="rounded p-1 text-[#666666] hover:bg-white hover:text-[#C62828] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                validateAndAttachFile(e.dataTransfer.files?.[0] ?? null);
              }}
              className={cn(
                "flex w-full items-center justify-center gap-3 rounded-lg border border-dashed border-[#CCCCCC] bg-[#FCFCFC] px-4 py-6 text-left transition-colors hover:border-[#B08D57] hover:bg-[#FAF8F4] cursor-pointer",
                isDragging && "border-[#0B1F3B] bg-[#F4EFE6]"
              )}
            >
              <CloudUpload className="h-7 w-7 shrink-0 text-[#111111]" strokeWidth={1.6} aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#111111]">
                  Drag &amp; Drop Files or <span className="underline">Browse</span>
                </p>
                <p className="mt-0.5 text-xs text-[#666666]">
                  PDF, JPG or PNG (Max 10 MB)
                </p>
              </div>
            </button>
          )}
        </div>

        {/* Issue & Expiry Dates */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="cc-issue" className="text-xs font-semibold text-[#111111] sm:text-sm">
              Issue Date <span className="text-[#C62828]">*</span>
            </Label>
            <Input
              id="cc-issue"
              type="date"
              required
              value={issueDate}
              onChange={(e) => {
                setIssueDate(e.target.value);
                setFormError(null);
              }}
              className="border-[#DDDDDD]"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cc-expiry" className="text-xs font-semibold text-[#111111] sm:text-sm">
              Expiry Date <span className="text-[#C62828]">*</span>
            </Label>
            <Input
              id="cc-expiry"
              type="date"
              required
              value={expiryDate}
              onChange={(e) => {
                setExpiryDate(e.target.value);
                setFormError(null);
              }}
              className="border-[#DDDDDD]"
            />
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-1.5">
          <Label htmlFor="cc-notes" className="text-xs font-semibold text-[#111111] sm:text-sm">
            Notes
          </Label>
          <Textarea
            id="cc-notes"
            placeholder="Enter notes..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[72px] border-[#DDDDDD]"
          />
        </div>

        {/* Form Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetForm}
            className="h-9 border-[#DDDDDD] px-4 text-xs font-medium text-[#111111]"
          >
            Cancel
          </Button>
          <PermissionGate permission="compliance:write">
            <Button
              type="submit"
              variant="gold"
              size="sm"
              className="h-9 rounded-md px-4 text-xs font-semibold"
            >
              Save Certificate
            </Button>
          </PermissionGate>
        </div>
      </form>
    </div>
  );
}

interface ComplianceCertificatesTabProps {
  property: Property;
}

export function ComplianceCertificatesTab({ property }: ComplianceCertificatesTabProps) {
  const selectRef = useRef<HTMLSelectElement | null>(null);
  const [records, setRecords] = useState<PropertyCertificateRecord[]>(() =>
    getInitialPropertyCertificates(property.id)
  );
  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentData | null>(null);

  const handleUploadFocus = () => {
    selectRef.current?.focus();
    selectRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleSaveCertificate = (record: PropertyCertificateRecord) => {
    setRecords((prev) => [record, ...prev]);
    toast.success(`${record.certificateType} saved (Mock preview)`);
  };

  const handleViewCertificate = (record: PropertyCertificateRecord) => {
    setPreviewDoc({
      name: record.fileName,
      category: record.certificateType,
      fileSize: record.fileSize,
      subtitle: property.title,
      metadata: [
        { label: "Certificate Type", value: record.certificateType },
        { label: "Issue Date", value: formatDate(record.issueDate) },
        { label: "Expiry Date", value: formatDate(record.expiryDate) },
        { label: "Status", value: record.status },
        ...(record.notes ? [{ label: "Notes", value: record.notes }] : []),
      ],
    });
  };

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      {/* Section Header */}
      <div>
        <div className="flex items-center gap-2">
          <FileSearch className="h-5 w-5 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />
          <h2 className="text-lg font-bold tracking-tight text-[#111111] sm:text-xl">
            Compliance &amp; Certificates
          </h2>
        </div>
        <p className="mt-1 text-xs text-[#666666] sm:text-[13px]">
          Manage property certificates and compliance documents.
        </p>
      </div>

      {/* Two side-by-side cards matching screenshot */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr] items-start">
        <CertificateRecordsTable
          records={records}
          onUploadClick={handleUploadFocus}
          onViewCertificate={handleViewCertificate}
        />
        <CertificateUploadForm
          selectRef={selectRef}
          onSaveCertificate={handleSaveCertificate}
        />
      </div>

      <DocumentPreviewDialog
        document={previewDoc}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
      />
    </Card>
  );
}
