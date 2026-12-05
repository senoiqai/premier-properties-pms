"use client";

import React from "react";
import { Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { triggerMockPdfDownload } from "@/features/properties/shared/download-helper";

export interface PreviewDocumentData {
  name: string;
  category: string;
  subtitle?: string;
  fileSize?: string;
  metadata?: { label: string; value: string }[];
}

interface DocumentPreviewDialogProps {
  document: PreviewDocumentData | null;
  onOpenChange: (open: boolean) => void;
}

export function DocumentPreviewDialog({
  document,
  onOpenChange,
}: DocumentPreviewDialogProps) {
  const handleDownload = () => {
    if (!document) return;
    triggerMockPdfDownload(
      document.name,
      document.name,
      (document.metadata ?? []).map((m) => `${m.label}: ${m.value}`)
    );
    toast.success(`Downloaded ${document.name} (Mock demonstration)`);
  };

  return (
    <Dialog open={document !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {document && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-[#B08D57]" aria-hidden="true" />
                <span className="truncate">{document.name}</span>
              </DialogTitle>
              <DialogDescription>
                {document.category}
                {document.fileSize ? ` · ${document.fileSize}` : ""}
                {document.subtitle ? ` · ${document.subtitle}` : ""}
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-xl border border-[#E5E0D8] bg-[#FAF8F4] p-5 space-y-4">
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#DCD6CC] bg-white py-8 text-center">
                <FileText className="h-10 w-10 text-[#0B1F3B]/70" aria-hidden="true" />
                <p className="mt-2.5 text-sm font-semibold text-[#0B1F3B]">
                  {document.name}
                </p>
                <p className="mt-1 text-xs text-[#8A8F98]">
                  Document preview ready (frontend mock preview mode)
                </p>
              </div>

              {document.metadata && document.metadata.length > 0 && (
                <dl className="divide-y divide-[#EFECE6] rounded-lg bg-white px-4 py-1 text-sm">
                  {document.metadata.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-4 py-2"
                    >
                      <dt className="text-[#6E6A63]">{item.label}</dt>
                      <dd className="text-right font-medium text-[#111111]">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button variant="gold" onClick={handleDownload}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Download
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
