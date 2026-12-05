"use client";

import React, { useRef, useState } from "react";
import { FileText, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  accept?: string;
  label?: string;
  helperText?: string;
  onFileSelect: (file: File | null) => void;
  selectedFile: File | null;
}

export function FileUpload({
  accept = ".pdf,.docx,.xlsx,.png,.jpg,.jpeg",
  label = "Click to upload or drag and drop",
  helperText = "PDF, DOCX, XLSX, PNG or JPG up to 10MB",
  onFileSelect,
  selectedFile,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0] ?? null;
    if (file) onFileSelect(file);
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {selectedFile ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#B08D57]/40 bg-[#FAF7F2] px-3.5 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="h-5 w-5 shrink-0 text-[#B08D57]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#0B1F3B]">{selectedFile.name}</p>
              <p className="text-xs text-[#8A8F98]">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onFileSelect(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            aria-label="Remove selected file"
            className="rounded-md p-1 text-[#8A8F98] hover:bg-white hover:text-red-700 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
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
            "flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#C9C1B4] bg-[#FAF8F4] px-4 py-6 text-center transition-colors hover:border-[#B08D57] hover:bg-[#F4EFE6]/60 cursor-pointer",
            isDragging && "border-[#0B1F3B] bg-[#F4EFE6]"
          )}
        >
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#B08D57] shadow-xs">
            <Upload className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-[#0B1F3B]">{label}</p>
          <p className="mt-1 text-xs text-[#8A8F98]">{helperText}</p>
        </button>
      )}
    </div>
  );
}
