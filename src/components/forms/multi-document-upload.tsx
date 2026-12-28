"use client";

import React, { useRef, useState } from "react";
import { AlertCircle, CloudUpload, FileImage, FileText, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IS_MOCK_MODE } from "@/lib/api-client";

export interface StagedDocumentItem {
  id: string;
  file: File;
  fileName: string;
  fileSize: string;
  fileType: "PDF" | "DOCX" | "XLSX" | "JPG" | "PNG";
}

export function formatDocumentBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function detectDocumentFileType(name: string): StagedDocumentItem["fileType"] {
  const lower = name.toLowerCase();
  if (lower.endsWith(".docx")) return "DOCX";
  if (lower.endsWith(".xlsx")) return "XLSX";
  if (lower.endsWith(".png")) return "PNG";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "JPG";
  return "PDF";
}

interface MultiDocumentUploadProps {
  id?: string;
  items: StagedDocumentItem[];
  onAddItems: (newItems: StagedDocumentItem[]) => void;
  onRemoveItem: (id: string) => void;
  acceptedExtensions?: string[];
  maxSizeBytes?: number;
  maxFiles?: number;
  label?: string;
  helperText?: string;
  noticeText?: string;
  renderItemControls?: (item: StagedDocumentItem, index: number) => React.ReactNode;
}

const DEFAULT_ACCEPTED_EXTS = [".pdf", ".jpg", ".jpeg", ".png", ".docx", ".xlsx"];
const DEFAULT_MAX_BYTES = 20 * 1024 * 1024;

export function MultiDocumentUpload({
  id = "multi-document-upload",
  items,
  onAddItems,
  onRemoveItem,
  acceptedExtensions = DEFAULT_ACCEPTED_EXTS,
  maxSizeBytes = DEFAULT_MAX_BYTES,
  maxFiles = 15,
  label = "Drag & drop certificates or documents here, or browse",
  helperText = "Select multiple files together or add them individually one at a time",
  noticeText = IS_MOCK_MODE
    ? "Temporary browser session preview — selected files are kept in frontend session state only and are not permanently stored until backend storage is connected."
    : "Selected files will be uploaded and saved to the database.",
  renderItemControls,
}: MultiDocumentUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const seqRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [validationMessages, setValidationMessages] = useState<string[]>([]);

  const maxMb = Math.round(maxSizeBytes / (1024 * 1024));
  const acceptAttr = acceptedExtensions.join(",");

  const processFileList = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const existingSignatures = new Set(
      items.map((item) => `${item.file.name}::${item.file.size}::${item.file.lastModified}`)
    );

    const nextValid: StagedDocumentItem[] = [];
    const errors: string[] = [];

    for (const file of Array.from(fileList)) {
      const lower = file.name.toLowerCase();
      if (!acceptedExtensions.some((ext) => lower.endsWith(ext))) {
        errors.push(
          `"${file.name}" skipped — unsupported format (allowed: ${acceptedExtensions
            .map((e) => e.replace(".", "").toUpperCase())
            .join(", ")}).`
        );
        continue;
      }

      if (file.size > maxSizeBytes) {
        errors.push(`"${file.name}" skipped — exceeds the ${maxMb} MB file size limit.`);
        continue;
      }

      const signature = `${file.name}::${file.size}::${file.lastModified}`;
      if (existingSignatures.has(signature)) {
        errors.push(`"${file.name}" skipped — already selected in this upload batch.`);
        continue;
      }

      if (items.length + nextValid.length >= maxFiles) {
        errors.push(`"${file.name}" skipped — maximum of ${maxFiles} files per upload batch.`);
        continue;
      }

      existingSignatures.add(signature);
      seqRef.current += 1;
      nextValid.push({
        id: `staged-doc-${Date.now()}-${seqRef.current}`,
        file,
        fileName: file.name,
        fileSize: formatDocumentBytes(file.size),
        fileType: detectDocumentFileType(file.name),
      });
    }

    setValidationMessages(errors);
    if (nextValid.length > 0) {
      onAddItems(nextValid);
    }
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-3">
      <input
        id={id}
        ref={inputRef}
        type="file"
        multiple
        accept={acceptAttr}
        className="sr-only"
        onChange={(e) => processFileList(e.target.files)}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          processFileList(e.dataTransfer.files);
        }}
        className={cn(
          "flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#C9C1B4] bg-[#FAF8F4] px-4 py-5 text-center transition-colors hover:border-[#B8955C] hover:bg-[#F5F1E9]/70 cursor-pointer",
          isDragging && "border-[#102541] bg-[#F5F1E9]"
        )}
      >
        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#B8955C] shadow-xs">
          <CloudUpload className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold text-[#102541]">{label}</p>
        <p className="mt-0.5 text-xs text-[#6B7280]">{helperText}</p>
        <p className="mt-1 text-[11px] text-[#8A8F98]">
          {acceptedExtensions.map((e) => e.replace(".", "").toUpperCase()).join(", ")} · Max{" "}
          {maxMb} MB per file
        </p>
      </div>

      {validationMessages.length > 0 && (
        <div
          role="alert"
          className="space-y-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]"
        >
          {validationMessages.map((msg, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{msg}</span>
            </div>
          ))}
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#102541]">
              Selected Files for Review ({items.length})
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              className="h-7 px-2.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Another File
            </Button>
          </div>

          <div className="space-y-2.5">
            {items.map((item, idx) => {
              const isImg = item.fileType === "JPG" || item.fileType === "PNG";
              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#E5E0D8] bg-white p-3.5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
                          isImg
                            ? "bg-[#EFF6FF] text-[#1D4ED8]"
                            : "bg-[#FAF8F4] text-[#B8955C] border border-[#E5E0D8]"
                        )}
                      >
                        {isImg ? (
                          <FileImage className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <FileText className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#102541]">
                          {item.fileName}
                        </p>
                        <p className="text-[11px] text-[#6B7280]">
                          {item.fileType} · {item.fileSize}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Remove ${item.fileName}`}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#6B7280] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>

                  {renderItemControls && (
                    <div className="border-t border-[#EFECE6] pt-2.5">
                      {renderItemControls(item, idx)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {noticeText && (
        <p className="rounded-lg border border-[#DDD6FE] bg-[#F5F3FF]/60 px-3 py-2 text-[11px] text-[#5B21B6]">
          {noticeText}
        </p>
      )}
    </div>
  );
}
