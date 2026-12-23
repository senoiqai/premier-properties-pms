"use client";

import React, { useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { IS_MOCK_MODE } from "@/lib/api-client";
import { cn, formatDate } from "@/lib/utils";
import type { DocumentFile } from "@/types/entities";
import {
  PROPERTY_DOCUMENT_SLOTS,
  type CanonicalDocumentRecord,
  type CustomPropertyDocumentSection,
  type PropertyDocumentSlot,
} from "@/types/property-architecture";

const ACCEPTED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const ACCEPTED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB (matches /api/v1/files MAX_PDF_BYTES)

export interface StagedSlotFile {
  file: File;
  previewUrl: string;
  fileSize: string;
  fileType: DocumentFile["fileType"];
}

export interface ComplianceSlotMetadata {
  epcRating?: string;
  expiryDate?: string;
  contractorName?: string;
  contractorId?: string;
}

export type PropertyDocumentsDraftMap = Partial<Record<PropertyDocumentSlot, StagedSlotFile>>;
export type PropertySlotMetadataMap = Partial<
  Record<PropertyDocumentSlot, ComplianceSlotMetadata>
>;

export function formatSlotFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function inferSlotFileType(fileName: string): DocumentFile["fileType"] {
  const ext = fileName.split(".").pop()?.toUpperCase();
  if (ext === "JPG" || ext === "JPEG" || ext === "PNG" || ext === "WEBP") {
    return "JPG";
  }
  return "PDF";
}

function validatePropertyDocFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  const hasValidExt = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const hasValidMime = !file.type || ACCEPTED_MIME_TYPES.has(file.type);
  if (!hasValidExt || !hasValidMime) {
    return "Unsupported file format. Please upload a PDF, JPG, PNG, or WEBP file.";
  }
  if (file.size > MAX_FILE_BYTES) {
    return "File exceeds the 20 MB maximum size limit.";
  }
  return null;
}

export function validateCustomSectionName(
  rawName: string,
  existingCustomSections: CustomPropertyDocumentSection[],
  ignoreSectionId?: string
): string | null {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return "Section name is required.";
  }
  if (trimmed.length > 80) {
    return "Section name must be 80 characters or fewer.";
  }
  const normalized = trimmed.toLowerCase();
  if (PROPERTY_DOCUMENT_SLOTS.some((slot) => slot.toLowerCase() === normalized)) {
    return "This name is already used by a standard document section.";
  }
  if (
    existingCustomSections.some(
      (sec) => sec.id !== ignoreSectionId && sec.name.trim().toLowerCase() === normalized
    )
  ) {
    return "A custom section with this name already exists on this property.";
  }
  return null;
}

interface PropertyDocumentsSectionProps {
  mode: "add" | "edit";
  /** Newly staged uploads keyed by document slot. */
  stagedFiles: PropertyDocumentsDraftMap;
  /** Optional compliance metadata keyed by document slot (EPC rating, expiry date, contractor). */
  slotMetadata?: PropertySlotMetadataMap;
  /** Callback when compliance metadata fields change. */
  onChangeSlotMetadata?: (
    slot: PropertyDocumentSlot,
    patch: Partial<ComplianceSlotMetadata>
  ) => void;
  /** Optional contractor suggestions for EPC / EICR / Gas Safety. */
  contractors?: { id: string; companyName: string }[];
  /** Existing saved documents on the property keyed by slot (Edit mode). */
  existingBySlot?: Partial<Record<PropertyDocumentSlot, CanonicalDocumentRecord>>;
  /** Slots whose existing document is marked for removal on save (Edit mode). */
  removedSlots?: Partial<Record<PropertyDocumentSlot, boolean>>;
  /** Per-property custom document sections created by staff. */
  customSections?: CustomPropertyDocumentSection[];
  /** Newly staged uploads keyed by custom section ID. */
  stagedCustomFiles?: Record<string, StagedSlotFile>;
  /** Existing saved documents on the property keyed by custom section ID (Edit mode). */
  existingCustomById?: Record<string, CanonicalDocumentRecord>;
  /** Custom section IDs whose existing document is marked for removal on save (Edit mode). */
  removedCustomIds?: Record<string, boolean>;
  /** Whether the user can upload/replace documents. Defaults to true. */
  canUpload?: boolean;
  /** Whether the user can remove existing documents. Defaults to true. */
  canRemove?: boolean;
  onSelectFile: (slot: PropertyDocumentSlot, staged: StagedSlotFile) => void;
  onClearStagedFile: (slot: PropertyDocumentSlot) => void;
  onMarkRemoveExisting?: (slot: PropertyDocumentSlot) => void;
  onUndoRemoveExisting?: (slot: PropertyDocumentSlot) => void;
  onAddCustomSection?: (name: string) => { ok: boolean; error?: string };
  onRenameCustomSection?: (sectionId: string, newName: string) => { ok: boolean; error?: string };
  onSelectCustomFile?: (sectionId: string, staged: StagedSlotFile) => void;
  onClearStagedCustomFile?: (sectionId: string) => void;
  onMarkRemoveExistingCustom?: (sectionId: string) => void;
  onUndoRemoveExistingCustom?: (sectionId: string) => void;
  onViewExisting?: (doc: CanonicalDocumentRecord) => void;
  onDownloadExisting?: (doc: CanonicalDocumentRecord) => void;
}

export function PropertyDocumentsSection({
  mode,
  stagedFiles,
  slotMetadata,
  onChangeSlotMetadata,
  contractors = [],
  existingBySlot = {},
  removedSlots = {},
  customSections = [],
  stagedCustomFiles = {},
  existingCustomById = {},
  removedCustomIds = {},
  canUpload = true,
  canRemove = true,
  onSelectFile,
  onClearStagedFile,
  onMarkRemoveExisting,
  onUndoRemoveExisting,
  onAddCustomSection,
  onRenameCustomSection,
  onSelectCustomFile,
  onClearStagedCustomFile,
  onMarkRemoveExistingCustom,
  onUndoRemoveExistingCustom,
  onViewExisting,
  onDownloadExisting,
}: PropertyDocumentsSectionProps) {
  const inputRefs = useRef<Partial<Record<PropertyDocumentSlot, HTMLInputElement | null>>>({});
  const customInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [slotErrors, setSlotErrors] = useState<Partial<Record<PropertyDocumentSlot, string>>>({});
  const [customFileErrors, setCustomFileErrors] = useState<Record<string, string | undefined>>({});
  const [internalMetadata, setInternalMetadata] = useState<PropertySlotMetadataMap>({});

  const effectiveMetadata = slotMetadata ?? internalMetadata;
  const updateSlotMeta = (
    slot: PropertyDocumentSlot,
    patch: Partial<ComplianceSlotMetadata>
  ) => {
    if (onChangeSlotMetadata) {
      onChangeSlotMetadata(slot, patch);
    } else {
      setInternalMetadata((prev) => ({
        ...prev,
        [slot]: { ...prev[slot], ...patch },
      }));
    }
  };

  // Inline "Add New" custom section form state
  const [addingSection, setAddingSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState("");
  const [newSectionError, setNewSectionError] = useState<string | null>(null);

  // Inline "Rename" state for a custom section
  const [renamingSectionId, setRenamingSectionId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [renameError, setRenameError] = useState<string | null>(null);

  const standardUploadedCount = PROPERTY_DOCUMENT_SLOTS.filter((slot) => {
    const staged = stagedFiles[slot];
    const existing = existingBySlot[slot];
    const isRemoved = Boolean(removedSlots[slot]);
    return Boolean(staged || (existing && !isRemoved));
  }).length;

  const customUploadedCount = customSections.filter((sec) => {
    const staged = stagedCustomFiles[sec.id];
    const existing = existingCustomById[sec.id];
    const isRemoved = Boolean(removedCustomIds[sec.id]);
    return Boolean(staged || (existing && !isRemoved));
  }).length;

  const uploadedCount = standardUploadedCount + customUploadedCount;
  const totalSectionsCount = PROPERTY_DOCUMENT_SLOTS.length + customSections.length;

  const handleFileChange = (slot: PropertyDocumentSlot, file: File | null) => {
    if (!file) return;
    const error = validatePropertyDocFile(file);
    if (error) {
      setSlotErrors((prev) => ({ ...prev, [slot]: error }));
      return;
    }
    setSlotErrors((prev) => ({ ...prev, [slot]: undefined }));

    // Revoke previous object URL if replacing a staged file
    const previous = stagedFiles[slot];
    if (previous?.previewUrl) {
      URL.revokeObjectURL(previous.previewUrl);
    }

    const previewUrl = URL.createObjectURL(file);
    onSelectFile(slot, {
      file,
      previewUrl,
      fileSize: formatSlotFileSize(file.size),
      fileType: inferSlotFileType(file.name),
    });
  };

  const handleCustomFileChange = (sectionId: string, file: File | null) => {
    if (!file || !onSelectCustomFile) return;
    const error = validatePropertyDocFile(file);
    if (error) {
      setCustomFileErrors((prev) => ({ ...prev, [sectionId]: error }));
      return;
    }
    setCustomFileErrors((prev) => ({ ...prev, [sectionId]: undefined }));

    const previous = stagedCustomFiles[sectionId];
    if (previous?.previewUrl) {
      URL.revokeObjectURL(previous.previewUrl);
    }

    const previewUrl = URL.createObjectURL(file);
    onSelectCustomFile(sectionId, {
      file,
      previewUrl,
      fileSize: formatSlotFileSize(file.size),
      fileType: inferSlotFileType(file.name),
    });
  };

  const triggerFileInput = (slot: PropertyDocumentSlot) => {
    const el = inputRefs.current[slot];
    if (!el) return;
    el.value = "";
    el.click();
  };

  const triggerCustomFileInput = (sectionId: string) => {
    const el = customInputRefs.current[sectionId];
    if (!el) return;
    el.value = "";
    el.click();
  };

  const handleSaveNewSection = () => {
    if (!onAddCustomSection) return;
    const validationError = validateCustomSectionName(newSectionName, customSections);
    if (validationError) {
      setNewSectionError(validationError);
      return;
    }
    const result = onAddCustomSection(newSectionName.trim());
    if (!result.ok) {
      setNewSectionError(result.error ?? "Unable to add section.");
      return;
    }
    setNewSectionName("");
    setNewSectionError(null);
    setAddingSection(false);
  };

  const handleCancelNewSection = () => {
    setNewSectionName("");
    setNewSectionError(null);
    setAddingSection(false);
  };

  const startRenameSection = (section: CustomPropertyDocumentSection) => {
    setRenamingSectionId(section.id);
    setRenameDraft(section.name);
    setRenameError(null);
  };

  const handleSaveRename = (sectionId: string) => {
    if (!onRenameCustomSection) return;
    const validationError = validateCustomSectionName(renameDraft, customSections, sectionId);
    if (validationError) {
      setRenameError(validationError);
      return;
    }
    const result = onRenameCustomSection(sectionId, renameDraft.trim());
    if (!result.ok) {
      setRenameError(result.error ?? "Unable to rename section.");
      return;
    }
    setRenamingSectionId(null);
    setRenameDraft("");
    setRenameError(null);
  };

  const handleCancelRename = () => {
    setRenamingSectionId(null);
    setRenameDraft("");
    setRenameError(null);
  };

  const handleDownloadStaged = (staged: StagedSlotFile) => {
    const link = document.createElement("a");
    link.href = staged.previewUrl;
    link.download = staged.file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleViewStaged = (staged: StagedSlotFile) => {
    window.open(staged.previewUrl, "_blank", "noopener,noreferrer");
  };

  const renderStatusBadge = (
    staged: StagedSlotFile | undefined,
    existing: CanonicalDocumentRecord | undefined,
    isRemoved: boolean
  ) => {
    if (staged && existing && !isRemoved) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
          <RefreshCw className="h-2.5 w-2.5" aria-hidden="true" />
          Replacing on save
        </span>
      );
    }
    if (staged) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#15803D]">
          <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
          {mode === "add" ? "Ready to upload" : "Uploading on save"}
        </span>
      );
    }
    if (existing && isRemoved) {
      return (
        <span className="inline-flex items-center rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-semibold text-[#B91C1C]">
          Will be removed on save
        </span>
      );
    }
    if (existing) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#15803D]">
          <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
          Uploaded
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-medium text-[#64748B]">
        Not uploaded (Optional)
      </span>
    );
  };

  return (
    <section
      aria-labelledby="property-documents-section-heading"
      className="space-y-3 rounded-xl border border-[#E5E0D8] bg-[#FAF8F4]/70 p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3
            id="property-documents-section-heading"
            className="text-sm font-bold text-[#102541]"
          >
            Property Documents
          </h3>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            All document sections are optional — you can save the property without uploading any
            documents. Supported formats: PDF, JPG, PNG, WEBP (max 20 MB).
          </p>
        </div>
        <span className="inline-flex items-center rounded-full border border-[#E5E0D8] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#102541]">
          {uploadedCount} of {totalSectionsCount} attached
        </span>
      </div>

      <div className="space-y-2.5">
        {PROPERTY_DOCUMENT_SLOTS.map((slot) => {
          const staged = stagedFiles[slot];
          const existing = existingBySlot[slot];
          const isRemoved = Boolean(removedSlots[slot]);
          const slotError = slotErrors[slot];
          const statusBadge = renderStatusBadge(staged, existing, isRemoved);
          const hasActiveDocument = Boolean(staged || (existing && !isRemoved));

          return (
            <div
              key={slot}
              className="rounded-lg border border-[#E5E0D8] bg-white px-3.5 py-3 shadow-2xs"
            >
              <input
                ref={(el) => {
                  inputRefs.current[slot] = el;
                }}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label={`Upload ${slot}`}
                onChange={(e) => handleFileChange(slot, e.target.files?.[0] ?? null)}
              />

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#102541]">{slot}</span>
                    {statusBadge}
                  </div>

                  {staged ? (
                    <div className="flex items-center gap-1.5 text-xs text-[#252B35]">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#B8955C]" aria-hidden="true" />
                      <span className="truncate font-medium" title={staged.file.name}>
                        {staged.file.name}
                      </span>
                      <span className="shrink-0 text-[11px] text-[#6B7280]">
                        ({staged.fileSize})
                      </span>
                    </div>
                  ) : existing && !isRemoved ? (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#252B35]">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#B8955C]" aria-hidden="true" />
                      <span className="truncate font-medium" title={existing.name}>
                        {existing.name}
                      </span>
                      <span className="shrink-0 text-[11px] text-[#6B7280]">
                        · {existing.fileSize} · Uploaded {formatDate(existing.uploadedAt)}
                      </span>
                    </div>
                  ) : existing && isRemoved ? (
                    <p className="text-xs text-[#991B1B] line-through">{existing.name}</p>
                  ) : (
                    <p className="text-[11px] text-[#6B7280]">No file attached</p>
                  )}

                  {slotError && <p className="text-xs font-medium text-red-600">{slotError}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {/* View / Download for existing or staged documents */}
                  {staged && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewStaged(staged)}
                        className="h-7 px-2 text-[11px]"
                        title={`View ${slot}`}
                      >
                        <Eye className="h-3 w-3" aria-hidden="true" />
                        View
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownloadStaged(staged)}
                        className="h-7 px-2 text-[11px]"
                        title={`Download ${slot}`}
                      >
                        <Download className="h-3 w-3" aria-hidden="true" />
                        Download
                      </Button>
                    </>
                  )}

                  {!staged && existing && !isRemoved && (
                    <>
                      {onViewExisting && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onViewExisting(existing)}
                          className="h-7 px-2 text-[11px]"
                          title={`View ${existing.name}`}
                        >
                          <Eye className="h-3 w-3" aria-hidden="true" />
                          View
                        </Button>
                      )}
                      {onDownloadExisting && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onDownloadExisting(existing)}
                          className="h-7 px-2 text-[11px]"
                          title={`Download ${existing.name}`}
                        >
                          <Download className="h-3 w-3" aria-hidden="true" />
                          Download
                        </Button>
                      )}
                    </>
                  )}

                  {/* Upload or Replace control */}
                  {canUpload && (
                    <Button
                      type="button"
                      variant={hasActiveDocument ? "outline" : "secondary"}
                      size="sm"
                      onClick={() => triggerFileInput(slot)}
                      className={cn(
                        "h-7 px-2.5 text-[11px] font-semibold",
                        !hasActiveDocument &&
                          "border border-[#DCD6CC] bg-[#FAF8F4] text-[#102541] hover:border-[#B8955C] hover:bg-[#F5EFE4]"
                      )}
                    >
                      {hasActiveDocument ? (
                        <>
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          Replace
                        </>
                      ) : (
                        <>
                          <Upload className="h-3 w-3 text-[#B8955C]" aria-hidden="true" />
                          Upload
                        </>
                      )}
                    </Button>
                  )}

                  {/* Remove / Undo Remove controls */}
                  {staged && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        URL.revokeObjectURL(staged.previewUrl);
                        onClearStagedFile(slot);
                      }}
                      className="h-7 border-red-200 px-2 text-[11px] text-red-700 hover:bg-red-50"
                      aria-label={`Remove ${slot}`}
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      Remove
                    </Button>
                  )}

                  {!staged && existing && !isRemoved && canRemove && onMarkRemoveExisting && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onMarkRemoveExisting(slot)}
                      className="h-7 border-red-200 px-2 text-[11px] text-red-700 hover:bg-red-50"
                      aria-label={`Remove ${slot}`}
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      Remove
                    </Button>
                  )}

                  {!staged && existing && isRemoved && onUndoRemoveExisting && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onUndoRemoveExisting(slot)}
                      className="h-7 px-2 text-[11px]"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Undo
                    </Button>
                  )}
                </div>
              </div>

              {/* Compliance metadata fields per certificate type */}
              <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[#F0ECE4] pt-2.5 sm:grid-cols-3">
                {slot === "EPC" && (
                  <div className="space-y-1">
                    <Label
                      htmlFor={`doc-epc-rating-${slot}`}
                      className="text-[11px] font-medium text-[#4B5563]"
                    >
                      EPC Rating
                    </Label>
                    <select
                      id={`doc-epc-rating-${slot}`}
                      value={effectiveMetadata[slot]?.epcRating ?? ""}
                      onChange={(e) => updateSlotMeta(slot, { epcRating: e.target.value })}
                      className="flex h-8 w-full rounded-md border border-[#DCD6CC] bg-white px-2.5 text-xs text-[#102541]"
                    >
                      <option value="">Select rating</option>
                      {["A+", "A", "B", "C", "D", "E", "F", "G"].map((rating) => (
                        <option key={rating} value={rating}>
                          {rating}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1">
                  <Label
                    htmlFor={`doc-expiry-${slot}`}
                    className="text-[11px] font-medium text-[#4B5563]"
                  >
                    Expiry Date
                  </Label>
                  <Input
                    id={`doc-expiry-${slot}`}
                    type="date"
                    value={effectiveMetadata[slot]?.expiryDate ?? ""}
                    onChange={(e) => updateSlotMeta(slot, { expiryDate: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>

                {(slot === "EPC" ||
                  slot === "EICR" ||
                  slot === "Gas Safety Certificate") && (
                  <div className="space-y-1">
                    <Label
                      htmlFor={`doc-contractor-${slot}`}
                      className="text-[11px] font-medium text-[#4B5563]"
                    >
                      Contractor
                    </Label>
                    <Input
                      id={`doc-contractor-${slot}`}
                      list={contractors.length > 0 ? "compliance-contractors-list" : undefined}
                      placeholder="Contractor / Engineer name"
                      value={effectiveMetadata[slot]?.contractorName ?? ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        const matched = contractors.find(
                          (c) => c.companyName.toLowerCase() === val.trim().toLowerCase()
                        );
                        updateSlotMeta(slot, {
                          contractorName: val,
                          contractorId: matched?.id,
                        });
                      }}
                      className="h-8 text-xs"
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {contractors.length > 0 && (
          <datalist id="compliance-contractors-list">
            {contractors.map((c) => (
              <option key={c.id} value={c.companyName} />
            ))}
          </datalist>
        )}

        {/* Custom Per-Property Document Sections (below Property Licence) */}
        {customSections.map((section) => {
          const staged = stagedCustomFiles[section.id];
          const existing = existingCustomById[section.id];
          const isRemoved = Boolean(removedCustomIds[section.id]);
          const sectionError = customFileErrors[section.id];
          const statusBadge = renderStatusBadge(staged, existing, isRemoved);
          const hasActiveDocument = Boolean(staged || (existing && !isRemoved));
          const isRenaming = renamingSectionId === section.id;

          return (
            <div
              key={section.id}
              data-custom-document-section={section.id}
              className="rounded-lg border border-[#E5E0D8] bg-white px-3.5 py-3 shadow-2xs"
            >
              <input
                ref={(el) => {
                  customInputRefs.current[section.id] = el;
                }}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label={`Upload ${section.name}`}
                onChange={(e) => handleCustomFileChange(section.id, e.target.files?.[0] ?? null)}
              />

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  {isRenaming ? (
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Input
                          value={renameDraft}
                          onChange={(e) => {
                            setRenameDraft(e.target.value);
                            if (renameError) setRenameError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleSaveRename(section.id);
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              handleCancelRename();
                            }
                          }}
                          placeholder="Enter section name"
                          aria-label="Rename section name"
                          className="h-7 max-w-[240px] text-xs"
                          autoFocus
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleSaveRename(section.id)}
                          className="h-7 bg-[#102541] px-2.5 text-[11px] text-white hover:bg-[#1A355B]"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Save
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleCancelRename}
                          className="h-7 px-2 text-[11px]"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                          Cancel
                        </Button>
                      </div>
                      {renameError && (
                        <p className="text-xs font-medium text-red-600">{renameError}</p>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#102541]">{section.name}</span>
                      <span className="inline-flex items-center rounded-full border border-[#E5DCCB] bg-[#FAF8F4] px-2 py-0.5 text-[10px] font-medium text-[#7C6746]">
                        Custom
                      </span>
                      {statusBadge}
                    </div>
                  )}

                  {staged ? (
                    <div className="flex items-center gap-1.5 text-xs text-[#252B35]">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#B8955C]" aria-hidden="true" />
                      <span className="truncate font-medium" title={staged.file.name}>
                        {staged.file.name}
                      </span>
                      <span className="shrink-0 text-[11px] text-[#6B7280]">
                        ({staged.fileSize})
                      </span>
                    </div>
                  ) : existing && !isRemoved ? (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#252B35]">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#B8955C]" aria-hidden="true" />
                      <span className="truncate font-medium" title={existing.name}>
                        {existing.name}
                      </span>
                      <span className="shrink-0 text-[11px] text-[#6B7280]">
                        · {existing.fileSize} · Uploaded {formatDate(existing.uploadedAt)}
                      </span>
                    </div>
                  ) : existing && isRemoved ? (
                    <p className="text-xs text-[#991B1B] line-through">{existing.name}</p>
                  ) : (
                    <p className="text-[11px] text-[#6B7280]">No file attached</p>
                  )}

                  {sectionError && (
                    <p className="text-xs font-medium text-red-600">{sectionError}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {/* Rename Custom Section */}
                  {canUpload && onRenameCustomSection && !isRenaming && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => startRenameSection(section)}
                      className="h-7 px-2 text-[11px]"
                      aria-label={`Rename ${section.name}`}
                      title={`Rename ${section.name}`}
                    >
                      <Pencil className="h-3 w-3 text-[#6B7280]" aria-hidden="true" />
                      Rename
                    </Button>
                  )}

                  {/* View / Download for staged documents */}
                  {staged && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewStaged(staged)}
                        className="h-7 px-2 text-[11px]"
                        title={`View ${section.name}`}
                      >
                        <Eye className="h-3 w-3" aria-hidden="true" />
                        View
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownloadStaged(staged)}
                        className="h-7 px-2 text-[11px]"
                        title={`Download ${section.name}`}
                      >
                        <Download className="h-3 w-3" aria-hidden="true" />
                        Download
                      </Button>
                    </>
                  )}

                  {/* View / Download for existing documents */}
                  {!staged && existing && !isRemoved && (
                    <>
                      {onViewExisting && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onViewExisting(existing)}
                          className="h-7 px-2 text-[11px]"
                          title={`View ${existing.name}`}
                        >
                          <Eye className="h-3 w-3" aria-hidden="true" />
                          View
                        </Button>
                      )}
                      {onDownloadExisting && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onDownloadExisting(existing)}
                          className="h-7 px-2 text-[11px]"
                          title={`Download ${existing.name}`}
                        >
                          <Download className="h-3 w-3" aria-hidden="true" />
                          Download
                        </Button>
                      )}
                    </>
                  )}

                  {/* Upload / Replace control */}
                  {canUpload && onSelectCustomFile && (
                    <Button
                      type="button"
                      variant={hasActiveDocument ? "outline" : "secondary"}
                      size="sm"
                      onClick={() => triggerCustomFileInput(section.id)}
                      className={cn(
                        "h-7 px-2.5 text-[11px] font-semibold",
                        !hasActiveDocument &&
                          "border border-[#DCD6CC] bg-[#FAF8F4] text-[#102541] hover:border-[#B8955C] hover:bg-[#F5EFE4]"
                      )}
                    >
                      {hasActiveDocument ? (
                        <>
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          Replace
                        </>
                      ) : (
                        <>
                          <Upload className="h-3 w-3 text-[#B8955C]" aria-hidden="true" />
                          Upload
                        </>
                      )}
                    </Button>
                  )}

                  {/* Remove staged file */}
                  {staged && onClearStagedCustomFile && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        URL.revokeObjectURL(staged.previewUrl);
                        onClearStagedCustomFile(section.id);
                      }}
                      className="h-7 border-red-200 px-2 text-[11px] text-red-700 hover:bg-red-50"
                      aria-label={`Remove ${section.name}`}
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      Remove
                    </Button>
                  )}

                  {/* Remove existing file */}
                  {!staged && existing && !isRemoved && canRemove && onMarkRemoveExistingCustom && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onMarkRemoveExistingCustom(section.id)}
                      className="h-7 border-red-200 px-2 text-[11px] text-red-700 hover:bg-red-50"
                      aria-label={`Remove ${section.name}`}
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      Remove
                    </Button>
                  )}

                  {/* Undo remove existing file */}
                  {!staged && existing && isRemoved && onUndoRemoveExistingCustom && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onUndoRemoveExistingCustom(section.id)}
                      className="h-7 px-2 text-[11px]"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Undo
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Add New Custom Document Section (immediately below Property Licence / custom sections) */}
        {canUpload && onAddCustomSection && (
          <div className="pt-0.5">
            {addingSection ? (
              <div className="space-y-2.5 rounded-lg border border-dashed border-[#B8955C] bg-white p-3.5 shadow-2xs">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="custom-document-section-name"
                    className="text-xs font-semibold text-[#102541]"
                  >
                    Section Name
                  </Label>
                  <Input
                    id="custom-document-section-name"
                    value={newSectionName}
                    onChange={(e) => {
                      setNewSectionName(e.target.value);
                      if (newSectionError) setNewSectionError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleSaveNewSection();
                      } else if (e.key === "Escape") {
                        e.preventDefault();
                        handleCancelNewSection();
                      }
                    }}
                    placeholder="e.g. Fire Risk Assessment, Asbestos Survey, Floor Plan"
                    className="h-8 text-xs"
                    autoFocus
                  />
                  {newSectionError && (
                    <p className="text-xs font-medium text-red-600">{newSectionError}</p>
                  )}
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCancelNewSection}
                    className="h-7 px-3 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSaveNewSection}
                    className="h-7 bg-[#102541] px-3 text-xs text-white hover:bg-[#1A355B]"
                  >
                    Save
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAddingSection(true);
                  setNewSectionName("");
                  setNewSectionError(null);
                }}
                className="h-8 border-dashed border-[#C7B28E] bg-white px-3 text-xs font-semibold text-[#102541] hover:border-[#B8955C] hover:bg-[#FAF8F4]"
              >
                <Plus className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
                Add New
              </Button>
            )}
          </div>
        )}
      </div>

      {IS_MOCK_MODE && (
        <p className="text-[11px] text-[#6B7280]">
          Frontend session mode: documents remain associated with this property across views during
          the active session. Permanent file storage activates via <code>/api/v1/files</code> when
          connected to the backend API.
        </p>
      )}
    </section>
  );
}
