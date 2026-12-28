"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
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
import { RoleGuard } from "@/components/shared/role-guard";
import {
  MultiDocumentUpload,
  type StagedDocumentItem,
} from "@/components/forms/multi-document-upload";
import {
  DocumentPreviewDialog,
  type PreviewDocumentData,
} from "@/features/properties/shared/document-preview-dialog";
import { triggerMockPdfDownload } from "@/features/properties/shared/download-helper";
import { getAccessibleComplianceBranches } from "@/features/compliance/components/compliance-record-branch-guard";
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
import { useBranch } from "@/hooks/use-branch";
import { IS_MOCK_MODE } from "@/lib/api-client";
import { propertiesService } from "@/services/api";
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

function guessCertificateTypeFromFilename(fileName: string, fallback: string): string {
  const lower = fileName.toLowerCase();
  if (lower.includes("cp12") || lower.includes("gas")) return "Gas Safety (CP12)";
  if (lower.includes("eicr") || lower.includes("electric")) return "EICR";
  if (lower.includes("epc") || lower.includes("energy")) return "EPC";
  if (lower.includes("fire") || lower.includes("fra")) return "Fire Safety Certificate";
  if (lower.includes("hmo")) return "HMO Licence";
  if (lower.includes("pat")) return "PAT Testing";
  if (lower.includes("legionella")) return "Legionella Risk Assessment";
  if (lower.includes("lease") || lower.includes("ast")) return "Tenant Lease";
  return fallback;
}

interface StagedComplianceCert extends StagedDocumentItem {
  recordType: ComplianceRecordType;
  certificateType: string;
  issueDate: string;
  expiryDate: string;
}

interface BatchUploadResult {
  fileName: string;
  certificateType: string;
  ok: boolean;
  message: string;
  createdRecordId?: string;
  createdRecordCode?: string;
}

export function UploadCertificateView({ recordId }: { recordId?: string }) {
  return (
    <RoleGuard requiredPermission="compliance:write">
      <UploadCertificateViewContent recordId={recordId} />
    </RoleGuard>
  );
}

function UploadCertificateViewContent({ recordId }: { recordId?: string }) {
  const router = useRouter();
  const { accessibleBranches, canAccessAllBranches, hasBranchAssignment } = useBranch();
  const { records, getRecordById, createRecord, replaceCertificate } = useComplianceStore();
  const existingRecord = recordId ? getRecordById(recordId) : undefined;
  const isReplaceMode = Boolean(existingRecord);

  const [dbProperties, setDbProperties] = useState<
    Array<{
      propertyId: string;
      propertyName: string;
      branchId: string;
      branch: "London" | "Essex" | "Kent";
      units: string[];
      defaultLandlord: string;
    }>
  >([]);

  useEffect(() => {
    if (IS_MOCK_MODE) return;
    let active = true;
    propertiesService
      .list()
      .then((items) => {
        if (!active) return;
        setDbProperties(
          items.map((p) => {
            const b = p.branchName ?? "";
            const mappedBranch: "London" | "Essex" | "Kent" = b.includes("Essex")
              ? "Essex"
              : b.includes("Kent")
              ? "Kent"
              : "London";
            return {
              propertyId: p.id,
              propertyName: p.title,
              branchId: p.branchId,
              branch: mappedBranch,
              units: ["Whole Property"],
              defaultLandlord: p.landlordName ?? "",
            };
          })
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const accessibleComplianceProperties = useMemo(() => {
    if (!IS_MOCK_MODE && dbProperties.length > 0) {
      return dbProperties.map((p) => ({
        ...p,
        postcode: "",
      }));
    }
    const allowedBranches = getAccessibleComplianceBranches(
      accessibleBranches.map((b) => b.id),
      canAccessAllBranches,
      hasBranchAssignment
    );
    return COMPLIANCE_PROPERTIES.filter((p) => allowedBranches.includes(p.branch)).map(
      (p) => ({ ...p, branchId: "" })
    );
  }, [accessibleBranches, canAccessAllBranches, hasBranchAssignment, dbProperties]);

  // Shared new-upload fields
  const [defaultRecordType, setDefaultRecordType] =
    useState<ComplianceRecordType>("Compliance");
  const [defaultCertificateType, setDefaultCertificateType] =
    useState<string>("Gas Safety (CP12)");
  const [propertyId, setPropertyId] = useState<string>("");
  const [unitName, setUnitName] = useState<string>("Whole Property");
  const [relatedParty, setRelatedParty] = useState<string>("");
  const [relatedPartyRole, setRelatedPartyRole] = useState<
    "Landlord" | "Tenant" | "Council" | "Contractor"
  >("Landlord");

  // Multi-certificate staging (new upload mode)
  const [stagedCerts, setStagedCerts] = useState<StagedComplianceCert[]>([]);
  const [batchResults, setBatchResults] = useState<BatchUploadResult[]>([]);

  // Replace-mode fields (single replacement file preserving version history)
  const [replaceIssueDate, setReplaceIssueDate] = useState<string>(todayIsoDate());
  const [replaceExpiryDate, setReplaceExpiryDate] = useState<string>(isoDaysFromToday(365));
  const [replaceFile, setReplaceFile] = useState<File | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentData | null>(null);

  const selectedProperty = useMemo(
    () =>
      accessibleComplianceProperties.find((p) => p.propertyId === propertyId) ?? null,
    [accessibleComplianceProperties, propertyId]
  );

  const handlePropertyChange = (nextPropId: string) => {
    setPropertyId(nextPropId);
    const prop = accessibleComplianceProperties.find((p) => p.propertyId === nextPropId);
    setUnitName(prop?.units[0] ?? "Whole Property");
    if (prop && !relatedParty.trim()) {
      setRelatedParty(prop.defaultLandlord);
    }
  };

  const handleReplaceFilePicked = (file: File | null) => {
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
    setReplaceFile(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isReplaceMode && existingRecord) {
      if (!replaceIssueDate || !replaceExpiryDate) {
        setError("Both Issue Date and Expiry Date are required.");
        return;
      }
      if (replaceExpiryDate <= replaceIssueDate) {
        setError("Expiry Date must be later than Issue Date.");
        return;
      }
      if (!replaceFile) {
        setError("Please upload a certificate document (PDF, JPG, or PNG).");
        return;
      }

      const fileToSave = replaceFile;
      setUploadProgress(40);
      window.setTimeout(() => setUploadProgress(85), 160);
      window.setTimeout(() => {
        replaceCertificate(existingRecord.id, {
          issueDate: replaceIssueDate,
          expiryDate: replaceExpiryDate,
          fileName: fileToSave.name,
          fileType: detectFileType(fileToSave.name),
          fileSize: formatBytes(fileToSave.size),
        });
        setUploadProgress(100);
        toast.success(
          `Certificate updated for ${existingRecord.certificateType}. Previous version preserved in Renewals History (Session preview).`
        );
        router.push(`/compliance/${existingRecord.id}`);
      }, 320);
      return;
    }

    // Multi-certificate (or individual) new upload validation
    if (!propertyId || !selectedProperty) {
      setError("Please select an accessible property.");
      return;
    }
    if (!relatedParty.trim()) {
      setError("Please enter the related party name.");
      return;
    }
    if (stagedCerts.length === 0) {
      setError("Please select at least one certificate file (PDF, JPG, or PNG).");
      return;
    }

    const existingSignatures = new Set(
      records
        .filter((r) => r.propertyId === propertyId)
        .map((r) => `${r.currentDocument.fileName.toLowerCase()}::${r.certificateType.toLowerCase()}`)
    );

    const results: BatchUploadResult[] = [];
    const failedIds = new Set<string>();
    let successCount = 0;

    for (const item of stagedCerts) {
      if (!item.issueDate || !item.expiryDate) {
        results.push({
          fileName: item.fileName,
          certificateType: item.certificateType,
          ok: false,
          message: "Issue Date and Expiry Date are both required.",
        });
        failedIds.add(item.id);
        continue;
      }
      if (item.expiryDate <= item.issueDate) {
        results.push({
          fileName: item.fileName,
          certificateType: item.certificateType,
          ok: false,
          message: "Expiry Date must be later than Issue Date.",
        });
        failedIds.add(item.id);
        continue;
      }

      const sig = `${item.fileName.toLowerCase()}::${item.certificateType.toLowerCase()}`;
      if (existingSignatures.has(sig)) {
        results.push({
          fileName: item.fileName,
          certificateType: item.certificateType,
          ok: false,
          message: `Skipped — "${item.fileName}" is already recorded under ${item.certificateType} for ${selectedProperty.propertyName}.`,
        });
        failedIds.add(item.id);
        continue;
      }

      const created = createRecord({
        recordType: item.recordType,
        certificateType: item.certificateType,
        propertyId: selectedProperty.propertyId,
        propertyTitle: selectedProperty.propertyName,
        branchId: selectedProperty.branchId,
        branchName: selectedProperty.branch,
        unitName,
        relatedParty,
        relatedPartyRole,
        issueDate: item.issueDate,
        expiryDate: item.expiryDate,
        fileName: item.fileName,
        fileType: item.fileType,
        fileSize: item.fileSize,
        file: item.file,
      });

      existingSignatures.add(sig);
      successCount += 1;
      results.push({
        fileName: item.fileName,
        certificateType: item.certificateType,
        ok: true,
        message: IS_MOCK_MODE
          ? `Added as ${created.recordCode} (expires ${formatUkDate(item.expiryDate)}) — temporary browser session preview.`
          : `Saved as ${created.recordCode} (expires ${formatUkDate(item.expiryDate)}) to database.`,
        createdRecordId: created.id,
        createdRecordCode: created.recordCode,
      });
    }

    setBatchResults(results);
    setStagedCerts((prev) => prev.filter((c) => failedIds.has(c.id)));

    if (successCount > 0 && failedIds.size === 0) {
      toast.success(
        IS_MOCK_MODE
          ? `${successCount} ${successCount === 1 ? "certificate" : "certificates"} added for ${selectedProperty.propertyName} (Temporary browser session preview)`
          : `${successCount} ${successCount === 1 ? "certificate" : "certificates"} saved for ${selectedProperty.propertyName}`
      );
    } else if (successCount > 0) {
      toast.warning(
        `${successCount} added, ${failedIds.size} require attention. Review per-file results below.`
      );
    } else {
      toast.error("No certificates were added. Review the per-file errors below.");
    }
  };

  const inputClass =
    "h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#222222] placeholder:text-[#9CA3AF] focus:border-[#0D203B] focus:outline-none focus:ring-2 focus:ring-[#0D203B]/15";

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
          {isReplaceMode ? "Upload / Replace Certificate" : "Upload Certificates"}
        </span>
      </nav>

      {/* Heading */}
      <div>
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#222222]">
          {isReplaceMode ? "Upload / Replace Certificate" : "Upload Property Certificates"}
        </h1>
        <p className="mt-0.5 text-sm text-[#666666]">
          {isReplaceMode
            ? "Upload a renewed certificate to update this compliance record while preserving prior history."
            : "Attach one or several compliance certificates to a property in a single upload session, or add certificates individually as they arrive. A complete set is optional."}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        {/* Left Card: Certificate Details & Multi-File Picker */}
        <section className="space-y-4 rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center gap-2.5 text-[#222222]">
            <FileText className="h-5 w-5 text-[#222222]" aria-hidden="true" />
            <h2 className="text-base font-bold">
              {isReplaceMode ? "Certificate Details" : "Property & Upload Details"}
            </h2>
          </div>

          {isReplaceMode && existingRecord ? (
            <>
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
                    value={replaceIssueDate}
                    onChange={(e) => setReplaceIssueDate(e.target.value)}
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
                    value={replaceExpiryDate}
                    onChange={(e) => setReplaceExpiryDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <span className="block text-sm font-semibold text-[#222222]">
                  Upload Replacement Certificate *
                </span>
                <label
                  htmlFor="up-cert-file"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleReplaceFilePicked(e.dataTransfer.files?.[0] ?? null);
                  }}
                  className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#C9C1B4] bg-[#FAF8F4]/60 px-4 py-7 text-center transition-colors hover:bg-[#FAF8F4] cursor-pointer"
                >
                  <input
                    id="up-cert-file"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => handleReplaceFilePicked(e.target.files?.[0] ?? null)}
                    className="sr-only"
                  />
                  <div className="flex items-center gap-3">
                    <CloudUpload className="h-6 w-6 text-[#222222]" aria-hidden="true" />
                    <div className="text-left">
                      <p className="text-sm font-semibold text-[#222222]">
                        Drag &amp; Drop File or <span className="underline">Browse</span>
                      </p>
                      <p className="text-xs text-[#666666]">PDF, JPG or PNG (Max 20 MB)</p>
                    </div>
                  </div>
                </label>

                {replaceFile && (
                  <div className="flex items-center gap-2 rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-xs text-[#222222]">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#16A34A]"
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium">{replaceFile.name}</span>
                    <span className="shrink-0 text-[#666666]">
                      ({formatBytes(replaceFile.size)})
                    </span>
                  </div>
                )}

                <p className="rounded-lg border border-[#DDD6FE] bg-[#F5F3FF]/60 px-3 py-2 text-[11px] text-[#5B21B6]">
                  {IS_MOCK_MODE
                    ? "Temporary browser session preview — replacement certificates are kept in frontend session state only until backend file storage is connected."
                    : "Replacement certificate will be uploaded and saved to the database."}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                    {accessibleComplianceProperties.map((prop) => (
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
                    Unit / Scope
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

                <div className="space-y-1.5">
                  <label
                    htmlFor="up-record-type"
                    className="block text-sm font-semibold text-[#222222]"
                  >
                    Default Record Type
                  </label>
                  <select
                    id="up-record-type"
                    value={defaultRecordType}
                    onChange={(e) =>
                      setDefaultRecordType(e.target.value as ComplianceRecordType)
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
                    Default Certificate Type
                  </label>
                  <select
                    id="up-cert-type"
                    value={defaultCertificateType}
                    onChange={(e) => setDefaultCertificateType(e.target.value)}
                    className={inputClass}
                  >
                    {COMPLIANCE_CERTIFICATE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <span className="block text-sm font-semibold text-[#222222]">
                  Certificate Files (Select Multiple or Add Individually) *
                </span>
                <MultiDocumentUpload
                  id="compliance-multi-cert-input"
                  items={stagedCerts}
                  acceptedExtensions={ACCEPTED_EXTS}
                  maxSizeBytes={MAX_UPLOAD_BYTES}
                  label="Drag & drop one or multiple certificates here, or browse"
                  helperText="Select several certificates together (e.g. CP12, EICR, EPC) or add them individually as they arrive"
                  onAddItems={(newItems) => {
                    setError(null);
                    setBatchResults([]);
                    setStagedCerts((prev) => [
                      ...prev,
                      ...newItems.map((item) => ({
                        ...item,
                        recordType: defaultRecordType,
                        certificateType: guessCertificateTypeFromFilename(
                          item.fileName,
                          defaultCertificateType
                        ),
                        issueDate: todayIsoDate(),
                        expiryDate: isoDaysFromToday(365),
                      })),
                    ]);
                  }}
                  onRemoveItem={(id) =>
                    setStagedCerts((prev) => prev.filter((item) => item.id !== id))
                  }
                  renderItemControls={(item) => {
                    const entry = stagedCerts.find((c) => c.id === item.id);
                    if (!entry) return null;
                    const validDates =
                      entry.issueDate && entry.expiryDate && entry.expiryDate > entry.issueDate;
                    const calcStatus = validDates ? computeExpiryStatus(entry.expiryDate) : null;
                    return (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div className="space-y-1">
                            <label
                              htmlFor={`ctype-${item.id}`}
                              className="block text-[11px] font-semibold text-[#222222]"
                            >
                              Certificate / Agreement Type *
                            </label>
                            <select
                              id={`ctype-${item.id}`}
                              value={entry.certificateType}
                              onChange={(e) =>
                                setStagedCerts((prev) =>
                                  prev.map((c) =>
                                    c.id === item.id
                                      ? { ...c, certificateType: e.target.value }
                                      : c
                                  )
                                )
                              }
                              className="h-9 w-full rounded-md border border-[#DCD6CC] bg-white px-2.5 text-xs text-[#222222]"
                            >
                              {COMPLIANCE_CERTIFICATE_TYPES.map((type) => (
                                <option key={type} value={type}>
                                  {type}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label
                              htmlFor={`rtype-${item.id}`}
                              className="block text-[11px] font-semibold text-[#222222]"
                            >
                              Record Type *
                            </label>
                            <select
                              id={`rtype-${item.id}`}
                              value={entry.recordType}
                              onChange={(e) =>
                                setStagedCerts((prev) =>
                                  prev.map((c) =>
                                    c.id === item.id
                                      ? {
                                          ...c,
                                          recordType: e.target.value as ComplianceRecordType,
                                        }
                                      : c
                                  )
                                )
                              }
                              className="h-9 w-full rounded-md border border-[#DCD6CC] bg-white px-2.5 text-xs text-[#222222]"
                            >
                              <option value="Compliance">Compliance</option>
                              <option value="Contract">Contract</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label
                              htmlFor={`issue-${item.id}`}
                              className="block text-[11px] font-semibold text-[#222222]"
                            >
                              Issue Date *
                            </label>
                            <input
                              id={`issue-${item.id}`}
                              type="date"
                              value={entry.issueDate}
                              onChange={(e) =>
                                setStagedCerts((prev) =>
                                  prev.map((c) =>
                                    c.id === item.id ? { ...c, issueDate: e.target.value } : c
                                  )
                                )
                              }
                              className="h-9 w-full rounded-md border border-[#DCD6CC] bg-white px-2.5 text-xs text-[#222222]"
                            />
                          </div>

                          <div className="space-y-1">
                            <label
                              htmlFor={`expiry-${item.id}`}
                              className="block text-[11px] font-semibold text-[#222222]"
                            >
                              Expiry Date *
                            </label>
                            <input
                              id={`expiry-${item.id}`}
                              type="date"
                              value={entry.expiryDate}
                              onChange={(e) =>
                                setStagedCerts((prev) =>
                                  prev.map((c) =>
                                    c.id === item.id ? { ...c, expiryDate: e.target.value } : c
                                  )
                                )
                              }
                              className="h-9 w-full rounded-md border border-[#DCD6CC] bg-white px-2.5 text-xs text-[#222222]"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="text-[#666666]">
                            {validDates
                              ? `Remaining: ${formatDaysLeftLabel(entry.expiryDate)}`
                              : "Expiry Date must be later than Issue Date"}
                          </span>
                          {calcStatus ? (
                            <ComplianceStatusBadge status={calcStatus} />
                          ) : (
                            <span className="font-semibold text-[#DC2626]">Invalid dates</span>
                          )}
                        </div>
                      </div>
                    );
                  }}
                />
              </div>
            </>
          )}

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

          {error && (
            <p role="alert" className="text-xs font-medium text-[#DC2626]">
              {error}
            </p>
          )}
        </section>

        {/* Right Column: Replace Preview OR Batch Review Summary + Results + Actions */}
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
                <h2 className="text-base font-bold">Upload Batch Summary</h2>
              </div>

              <dl className="divide-y divide-[#EEF0F4] text-sm">
                <DetailRow
                  label="Target Property"
                  value={selectedProperty ? selectedProperty.propertyName : "Not selected"}
                />
                <DetailRow label="Unit / Scope" value={unitName} />
                <DetailRow
                  label="Related Party"
                  value={relatedParty.trim() ? `${relatedParty} (${relatedPartyRole})` : "Not set"}
                />
                <DetailRow
                  label="Files Ready to Upload"
                  value={`${stagedCerts.length} ${stagedCerts.length === 1 ? "file" : "files"}`}
                />
              </dl>

              {batchResults.length > 0 && (
                <div className="space-y-2 rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] p-3.5 text-xs">
                  <p className="font-semibold text-[#102541]">Per-File Upload Results</p>
                  {batchResults.map((res, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-2 rounded-md border border-[#EFECE6] bg-white px-2.5 py-2"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        {res.ok ? (
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]"
                            aria-hidden="true"
                          />
                        ) : (
                          <AlertTriangle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B91C1C]"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#102541]">{res.fileName}</p>
                          <p className={res.ok ? "text-[#15803D]" : "text-[#B91C1C]"}>
                            {res.certificateType} — {res.message}
                          </p>
                        </div>
                      </div>
                      {res.ok && res.createdRecordId && (
                        <Link
                          href={`/compliance/${res.createdRecordId}`}
                          className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#102541] underline decoration-[#B8955C]"
                        >
                          View
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  ))}
                  <div className="pt-1">
                    <Link
                      href="/compliance"
                      className="inline-flex items-center gap-1 font-semibold text-[#102541] underline decoration-[#B8955C]"
                    >
                      Return to Compliance &amp; Renewals
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}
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
              {batchResults.some((r) => r.ok) ? "Back to Compliance" : "Cancel"}
            </Button>
            <Button
              type="submit"
              disabled={uploadProgress !== null || (!isReplaceMode && stagedCerts.length === 0)}
              className="h-10 rounded-lg bg-[#0D203B] px-5 text-sm font-medium text-white hover:bg-[#17335C]"
            >
              {isReplaceMode
                ? "Upload & Update Certificate"
                : stagedCerts.length > 1
                  ? `Upload ${stagedCerts.length} Certificates`
                  : "Upload Certificate"}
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
