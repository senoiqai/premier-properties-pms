"use client";

import React, { useRef, useState } from "react";
import { CloudUpload, Image as ImageIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StagedPhotoItem {
  id: string;
  name: string;
  previewUrl: string;
  fileSize: string;
}

export const ACCEPTED_PHOTO_EXTENSIONS = [".jpg", ".jpeg", ".png"] as const;
export const ACCEPTED_PHOTO_MIME_TYPES = ["image/jpeg", "image/png"] as const;
export const DEFAULT_MAX_PHOTO_BYTES = 10 * 1024 * 1024; // 10 MB

export function formatPhotoFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validatePhotoFile(
  file: Pick<File, "name" | "size" | "type">,
  maxBytes: number = DEFAULT_MAX_PHOTO_BYTES
): string | null {
  const lower = file.name.toLowerCase();
  const hasValidExt = ACCEPTED_PHOTO_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const hasValidMime =
    !file.type ||
    ACCEPTED_PHOTO_MIME_TYPES.includes(
      file.type.toLowerCase() as (typeof ACCEPTED_PHOTO_MIME_TYPES)[number]
    );

  if (!hasValidExt || !hasValidMime) {
    return `"${file.name}" is not a supported image. Upload JPG, JPEG, or PNG files only.`;
  }
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return `"${file.name}" exceeds the ${maxMb} MB maximum file size.`;
  }
  return null;
}

interface MultiPhotoUploadProps {
  photos: StagedPhotoItem[];
  onPhotosChange: (next: StagedPhotoItem[]) => void;
  maxFileSizeBytes?: number;
  label?: string;
  helperText?: string;
  error?: string | null;
  onError?: (message: string | null) => void;
  id?: string;
}

export function MultiPhotoUpload({
  photos,
  onPhotosChange,
  maxFileSizeBytes = DEFAULT_MAX_PHOTO_BYTES,
  label = "Click to upload photos or drag and drop",
  helperText = "JPG, JPEG or PNG up to 10 MB each (temporary browser preview only — not permanently stored)",
  error = null,
  onError,
  id = "multi-photo-upload",
}: MultiPhotoUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const seqRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const added: StagedPhotoItem[] = [];
    let firstError: string | null = null;

    for (const file of Array.from(fileList)) {
      const validationError = validatePhotoFile(file, maxFileSizeBytes);
      if (validationError) {
        if (!firstError) firstError = validationError;
        continue;
      }
      seqRef.current += 1;
      added.push({
        id: `photo-${Date.now()}-${seqRef.current}`,
        name: file.name,
        previewUrl: URL.createObjectURL(file),
        fileSize: formatPhotoFileSize(file.size),
      });
    }

    onError?.(firstError);
    if (added.length > 0) {
      onPhotosChange([...photos, ...added]);
    }
  };

  const handleRemove = (photoId: string) => {
    const target = photos.find((p) => p.id === photoId);
    if (target?.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onPhotosChange(photos.filter((p) => p.id !== photoId));
    onError?.(null);
  };

  return (
    <div className="space-y-3">
      <input
        id={id}
        ref={inputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        className="sr-only"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#C9C1B4] bg-[#FAF8F4] px-4 py-5 text-center transition-colors hover:border-[#B08D57] hover:bg-[#F4EFE6]/60 cursor-pointer",
          isDragging && "border-[#0B1F3B] bg-[#F4EFE6]"
        )}
      >
        <div className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#B08D57] shadow-xs">
          <CloudUpload className="h-4 w-4" aria-hidden="true" />
        </div>
        <p className="text-sm font-medium text-[#0B1F3B]">{label}</p>
        <p className="mt-1 text-xs text-[#6B7280]">{helperText}</p>
      </button>

      {error && (
        <p role="alert" className="text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      )}

      {photos.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#252B35]">
              <ImageIcon className="h-3.5 w-3.5 text-[#B08D57]" aria-hidden="true" />
              Attached Photos ({photos.length})
            </span>
            <span>Session preview only</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="group relative overflow-hidden rounded-lg border border-[#E5E0D8] bg-white"
              >
                <div className="aspect-[4/3] w-full bg-[#F5F1E9]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.previewUrl}
                    alt={photo.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="px-2 py-1.5">
                  <p className="truncate text-[11px] font-medium text-[#0B1F3B]" title={photo.name}>
                    {photo.name}
                  </p>
                  <p className="text-[10px] text-[#6B7280]">{photo.fileSize}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(photo.id)}
                  aria-label={`Remove ${photo.name}`}
                  className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-[#4B5563] shadow-xs transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
