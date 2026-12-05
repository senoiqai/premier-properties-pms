"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  CloudUpload,
  Download,
  Eye,
  FileText,
  History,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DocumentPreviewDialog,
  type PreviewDocumentData,
} from "@/features/properties/shared/document-preview-dialog";
import { triggerMockPdfDownload } from "@/features/properties/shared/download-helper";
import { ComplianceStatusBadge } from "@/features/compliance/components/compliance-status-badge";
import { useComplianceStore } from "@/features/compliance/context/compliance-store-context";
import {
  COMPLIANCE_CERTIFICATE_TYPES,
  COMPLIANCE_PROPERTIES,
  calculateDaysRemaining,
  computeExpiryStatus,
  formatDaysLeftLabel,
  formatUkDate,
  isoDaysFromToday,
  todayIsoDate,
  type ComplianceRecordType,
} from "@/features/compliance/data/compliance-module-data";
import { cn } from "@/lib/utils";

const ACCEPTED_EXTS = [".pdf", ".jpg", ".jpeg", ".png"];
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function detectFileType(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf")) return "PDF";
  if (lower.endsWith(".png")) return "PNG";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "JPG";
  return "FILE";
}

export function UploadCertificateView({ recordId }: { recordId?: string }) {
  const router = useRouter();
  const { getRecordById, createRecord, replaceCertificate } = useComplianceStore();
  const existingRecord = recordId ? getRecordById(recordId) : undefined;
  const isReplaceMode = Boolean(existingRecord);

  // New upload fields
  const [recordType, setRecordType] = useState<ComplianceRecordType>("Compliance");
  const [certificateType, setCertificateType] = useState<string>("Gas Safety (CP12)");
  const [propertyId, setPropertyId] = useState<string>("");
  const [unitName, setUnitName] = useState<string>("Whole Property");
  const [relatedParty, setRelatedParty] = useState<string>("");
  const [relatedPartyRole, setRelatedPartyRole] = useState<
    "Landlord" | "Tenant" | "Council" | "Contractor"
  >("Landlord");

  // Shared date & file fields
  const [issueDate, setIssueDate] = useState<string>(todayIsoDate());
  const [expiryDate, setExpiryDate] = useState<string>(isoDaysFromToday(365));
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentData | null>(null);

  const selectedProperty = useMemo(
    () => COMPLIANCE_PROPERTIES.find((p) => p.propertyId === propertyId) ?? null,
    [propertyId]
  );

  const handlePropertyChange = (nextPropId: string) => {
    setPropertyId(nextPropId);
    const prop = COMPLIANCE_PROPERTIES.find((p) => p.propertyId === nextPropId);
    setUnitName(prop?.units[0] ?? "Whole Property");
    if (prop && !relatedParty.trim()) {
      setRelatedParty(prop.defaultLandlord);
    }
  };

  const handleFilePicked = (file: File | null) => {
    setError(null);
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!ACCEPTED_EXTS.some((ext) => lower.endsWith(ext))) {
      setError("Unsupported file format. Please upload PDF, JPG, or PNG.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("File exceeds the 20 MB maximum upload size.");
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isReplaceMode) {
      if (!propertyId) {
        setError("Please select a property.");
        return;
      }
      if (!relatedParty.trim()) {
        setError("Please enter the related party name.");
        return;
      }
    }

    if (!issueDate || !expiryDate) {
      setError("Both Issue Date and Expiry Date are required.");
      return;
    }
    if (expiryDate <= issueDate) {
      setError("Expiry Date must be later than Issue Date.");
      return;
    }
    if (!selectedFile) {
      setError("Please upload a certificate document (PDF, JPG, or PNG).");
      return;
    }

    const fileToSave = selectedFile;
    setUploadProgress(40);
    window.setTimeout(() => setUploadProgress(85), 160);
    window.setTimeout(() => {
      if (isReplaceMode && existingRecord) {
        replaceCertificate(existingRecord.id, {
          issueDate,
          expiryDate,
          fileName: fileToSave.name,
          fileType: detectFileType(fileToSave.name),
          fileSize: formatBytes(fileToSave.size),
        });
        setUploadProgress(100);
        toast.success(
          `Certificate updated for ${existingRecord.certificateType}. Previous version preserved in Renewals History.`
        );
        router.push(`/compliance/${existingRecord.id}`);
      } else {
        const created = createRecord({
          recordType,
          certificateType,
          propertyId,
          unitName,
          relatedParty,
          relatedPartyRole,
          issueDate,
          expiryDate,
          fileName: fileToSave.name,
          fileType: detectFileType(fileToSave.name),
          fileSize: formatBytes(fileToSave.size),
        });
        setUploadProgress(100);
        toast.success(
          `${created.certificateType} uploaded for ${created.propertyName} (Mock preview)`
        );
        router.push(`/compliance/${created.id}`);
      }
    }, 340);
  };

  const inputClass =
    "h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#222222] placeholder:text-[#9CA3AF] focus:border-[#0D203B] focus:outline-none focus:ring-2 focus:ring-[#0D203B]/15";

  const previewNewStatus =
    expiryDate && issueDate && expiryDate > issueDate
      ? computeExpiryStatus(expiryDate)
      : null;

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm">
        <Link
          href="/compliance"
          className="inline-flex items-center gap-1 text-[#666666] transition-colors hover:text-[#0D203B]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Compliance &amp; Renewals
        </Link>
        {isReplaceMode && existingRecord && (
          <>
            <span className="text-[#9CA3AF]">/</span>
            <Link
              href={`/compliance/${existingRecord.id}`}
              className="text-[#666666] transition-colors hover:text-[#0D203B]"
            >
              Compliance Record Details
            </Link>
          </>
        )}
        <span className="text-[#9CA3AF]">/</span>
        <span className="font-semibold text-[#222222]">
          {isReplaceMode ? "Upload / Replace Certificate" : "Upload New Certificate"}
        </span>
      </nav>

      {/* Heading */}
      <div>
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#222222]">
          {isReplaceMode ? "Upload / Replace Certificate" : "Upload New Certificate"}
        </h1>
        <p className="mt-0.5 text-sm text-[#666666]">
          {isReplaceMode
            ? "Upload a new certificate to update the compliance record."
            : "Add a new compliance certificate or contract expiry record to a property."}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        {/* Left Card: Certificate Details */}
        <section className="space-y-4 rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center gap-2.5 text-[#222222]">
            <FileText className="h-5 w-5 text-[#222222]" aria-hidden="true" />
            <h2 className="text-base font-bold">Certificate Details</h2>
          </div>

          {isReplaceMode && existingRecord ? (
            <dl className="divide-y divide-[#EEF0F4] text-sm">
              <DetailRow label="Record Type" value={existingRecord.recordType} />
              <DetailRow label="Certificate Type" value={existingRecord.certificateType} />
              <DetailRow label="Property" value={existingRecord.propertyName} />
              <DetailRow label="Unit" value={existingRecord.unitName} />
              <DetailRow
                label="Related Party"
                value={`${existingRecord.relatedParty} (${existingRecord.relatedPartyRole})`}
              />
            </dl>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="up-record-type"
                  className="block text-sm font-semibold text-[#222222]"
                >
                  Record Type *
                </label>
                <select
                  id="up-record-type"
                  value={recordType}
                  onChange={(e) =>
                    setRecordType(e.target.value as ComplianceRecordType)
                  }
                  className={inputClass}
                >
                  <option value="Compliance">Compliance</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="up-cert-type"
                  className="block text-sm font-semibold text-[#222222]"
                >
                  Certificate / Agreement Type *
                </label>
                <select
                  id="up-cert-type"
                  value={certificateType}
                  onChange={(e) => setCertificateType(e.target.value)}
                  className={inputClass}
                >
                  {COMPLIANCE_CERTIFICATE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="up-property"
                  className="block text-sm font-semibold text-[#222222]"
                >
                  Property *
                </label>
                <select
                  id="up-property"
                  value={propertyId}
                  onChange={(e) => handlePropertyChange(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select Property</option>
                  {COMPLIANCE_PROPERTIES.map((prop) => (
                    <option key={prop.propertyId} value={prop.propertyId}>
                      {prop.propertyName} ({prop.branch})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="up-unit"
                  className="block text-sm font-semibold text-[#222222]"
                >
                  Unit
                </label>
                <select
                  id="up-unit"
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  disabled={!selectedProperty}
                  className={cn(
                    inputClass,
                    !selectedProperty && "bg-[#F8F9FA] text-[#9CA3AF] cursor-not-allowed"
                  )}
                >
                  {(selectedProperty?.units ?? ["Whole Property"]).map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="up-party"
                  className="block text-sm font-semibold text-[#222222]"
                >
                  Related Party *
                </label>
                <input
                  id="up-party"
                  type="text"
                  value={relatedParty}
                  onChange={(e) => setRelatedParty(e.target.value)}
                  placeholder="Enter landlord, tenant, or party name"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="up-party-role"
                  className="block text-sm font-semibold text-[#222222]"
                >
                  Party Role *
                </label>
                <select
                  id="up-party-role"
                  value={relatedPartyRole}
                  onChange={(e) =>
                    setRelatedPartyRole(
                      e.target.value as "Landlord" | "Tenant" | "Council" | "Contractor"
                    )
                  }
                  className={inputClass}
                >
                  <option value="Landlord">Landlord</option>
                  <option value="Tenant">Tenant</option>
                  <option value="Council">Council</option>
                  <option value="Contractor">Contractor</option>
                </select>
              </div>
            </div>
          )}

          {/* Issue Date & Expiry Date */}
          <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="up-issue-date"
                className="block text-sm font-semibold text-[#222222]"
              >
                Issue Date *
              </label>
              <input
                id="up-issue-date"
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="up-expiry-date"
                className="block text-sm font-semibold text-[#222222]"
              >
                Expiry Date *
              </label>
              <input
                id="up-expiry-date"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Upload Certificate Zone */}
          <div className="space-y-2 pt-1">
            <span className="block text-sm font-semibold text-[#222222]">
              Upload Certificate *
            </span>
            <label
              htmlFor="up-cert-file"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFilePicked(e.dataTransfer.files?.[0] ?? null);
              }}
              className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#C9C1B4] bg-[#FAF8F4]/60 px-4 py-7 text-center transition-colors hover:bg-[#FAF8F4] cursor-pointer"
            >
              <input
                id="up-cert-file"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
              <div className="flex items-center gap-3">
                <CloudUpload className="h-6 w-6 text-[#222222]" aria-hidden="true" />
                <div className="text-left">
                  <p className="text-sm font-semibold text-[#222222]">
                    Drag &amp; Drop Files or <span className="underline">Browse</span>
                  </p>
                  <p className="text-xs text-[#666666]">PDF, JPG or PNG (Max 20 MB)</p>
                </div>
              </div>
            </label>

            {selectedFile && (
              <div className="flex items-center gap-2 rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-xs text-[#222222]">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-[#16A34A]"
                  aria-hidden="true"
                />
                <span className="truncate font-medium">{selectedFile.name}</span>
                <span className="shrink-0 text-[#666666]">
                  ({formatBytes(selectedFile.size)})
                </span>
              </div>
            )}
          </div>

          {uploadProgress !== null && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-[#666666]">
                <span>Uploading certificate...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8EDF3]">
                <div
                  className="h-full rounded-full bg-[#0D203B] transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}
        </section>

        {/* Right Column: Current Certificate (To Be Replaced) OR Live Expiry Preview + Actions */}
        <div className="space-y-4 lg:col-span-5">
          {isReplaceMode && existingRecord ? (
            <section className="space-y-3 rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2.5 text-[#222222]">
                <FileText className="h-5 w-5 text-[#222222]" aria-hidden="true" />
                <h2 className="text-base font-bold">
                  Current Certificate (To Be Replaced)
                </h2>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-4">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#DC2626]/10 text-[#DC2626]">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#222222]">
                      {existingRecord.currentDocument.fileName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#666666]">
                      {existingRecord.currentDocument.fileType} ·{" "}
                      {existingRecord.currentDocument.fileSize} · Issued:{" "}
                      {formatUkDate(existingRecord.issueDate)}
                    </p>
                    <p className="mt-0.5 text-xs text-[#666666]">
                      Expires {formatUkDate(existingRecord.expiryDate)}{" "}
                      <span
                        className={cn(
                          "font-semibold",
                          calculateDaysRemaining(existingRecord.expiryDate) <= 0
                            ? "text-[#DC2626]"
                            : calculateDaysRemaining(existingRecord.expiryDate) <= 30
                              ? "text-[#D97706]"
                              : "text-[#2563EB]"
                        )}
                      >
                        ({formatDaysLeftLabel(existingRecord.expiryDate)})
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Preview current certificate"
                    onClick={() =>
                      setPreviewDoc({
                        name: existingRecord.currentDocument.fileName,
                        category: existingRecord.certificateType,
                        fileSize: existingRecord.currentDocument.fileSize,
                        subtitle: `${existingRecord.propertyName} · ${existingRecord.unitName}`,
                        metadata: [
                          { label: "Document", value: existingRecord.currentDocument.fileName },
                          { label: "Issue Date", value: formatUkDate(existingRecord.issueDate) },
                          { label: "Expiry Date", value: formatUkDate(existingRecord.expiryDate) },
                          { label: "Uploaded By", value: existingRecord.currentDocument.uploadedBy },
                        ],
                      })
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#DCD6CC] bg-white text-[#4B5563] hover:text-[#0D203B] cursor-pointer"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Download current certificate"
                    onClick={() => {
                      triggerMockPdfDownload(
                        existingRecord.currentDocument.fileName,
                        `${existingRecord.certificateType} — ${existingRecord.propertyName}`,
                        [
                          `Property: ${existingRecord.propertyName} (${existingRecord.unitName})`,
                          `Issue Date: ${formatUkDate(existingRecord.issueDate)}`,
                          `Expiry Date: ${formatUkDate(existingRecord.expiryDate)}`,
                        ]
                      );
                      toast.success(
                        `Downloaded ${existingRecord.currentDocument.fileName} (Mock preview)`
                      );
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#DCD6CC] bg-white text-[#4B5563] hover:text-[#0D203B] cursor-pointer"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2.5 text-xs text-[#666666]">
                <History className="mt-0.5 h-4 w-4 shrink-0 text-[#0D203B]" aria-hidden="true" />
                <p>
                  Previous versions are never deleted. Replacing this certificate archives{" "}
                  <strong className="text-[#222222]">
                    {existingRecord.currentDocument.fileName}
                  </strong>{" "}
                  in Documents and Renewals History.
                </p>
              </div>
            </section>
          ) : (
            <section className="space-y-3 rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2.5 text-[#222222]">
                <FileText className="h-5 w-5 text-[#222222]" aria-hidden="true" />
                <h2 className="text-base font-bold">Calculated Expiry Summary</h2>
              </div>

              <dl className="divide-y divide-[#EEF0F4] text-sm">
                <DetailRow label="Issue Date" value={formatUkDate(issueDate)} />
                <DetailRow label="Expiry Date" value={formatUkDate(expiryDate)} />
                <DetailRow
                  label="Days Remaining"
                  value={expiryDate ? formatDaysLeftLabel(expiryDate) : "—"}
                />
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="font-medium text-[#222222]">Calculated Status</dt>
                  <dd>
                    {previewNewStatus ? (
                      <ComplianceStatusBadge status={previewNewStatus} />
                    ) : (
                      <span className="text-xs text-[#DC2626]">Invalid dates</span>
                    )}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                router.push(
                  isReplaceMode && existingRecord
                    ? `/compliance/${existingRecord.id}`
                    : "/compliance"
                )
              }
              className="h-10 rounded-lg border-[#DCD6CC] bg-white px-5 text-sm font-medium text-[#222222] hover:bg-[#FAF8F4]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={uploadProgress !== null}
              className="h-10 rounded-lg bg-[#0D203B] px-5 text-sm font-medium text-white hover:bg-[#17335C]"
            >
              {isReplaceMode ? "Upload & Update Certificate" : "Upload Certificate"}
            </Button>
          </div>
        </div>
      </form>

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
