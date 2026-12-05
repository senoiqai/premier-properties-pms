"use client";

import React, { useMemo, useState } from "react";
import { Eye, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FileUpload } from "@/components/forms/file-upload";
import { EmptyState } from "@/components/shared/state-views";
import { PermissionGate } from "@/components/shared/permission-gate";
import {
  DocumentPreviewDialog,
  type PreviewDocumentData,
} from "@/features/properties/shared/document-preview-dialog";
import { useUnitDetails } from "@/features/units/context/unit-details-context";
import type {
  UnitDocumentCategory,
  UnitDocumentRecord,
} from "@/features/units/data/units-module-data";
import { cn, formatDate } from "@/lib/utils";

type CategoryFilterKey = "All Documents" | UnitDocumentCategory;

const CATEGORY_FILTERS: CategoryFilterKey[] = [
  "All Documents",
  "Tenancy",
  "Property",
  "Maintenance",
  "Compliance",
];

const ALLOWED_EXTS = [".pdf", ".jpg", ".jpeg", ".png"];
const MAX_BYTES = 10 * 1024 * 1024;

export function UnitDocumentsView() {
  const { unit, documents, addDocument } = useUnitDetails();
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilterKey>("All Documents");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentData | null>(null);

  // Upload form state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadCategory, setUploadCategory] = useState<UnitDocumentCategory>("Tenancy");
  const [expiryDate, setExpiryDate] = useState("");
  const [uploadedBy, setUploadedBy] = useState("John Doe");
  const [uploadError, setUploadError] = useState<string | null>(null);

  const filteredDocuments = useMemo(() => {
    if (categoryFilter === "All Documents") return documents;
    return documents.filter((doc) => doc.category === categoryFilter);
  }, [documents, categoryFilter]);

  const handleFileChange = (file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      setUploadError(null);
      return;
    }
    const lower = file.name.toLowerCase();
    if (!ALLOWED_EXTS.some((ext) => lower.endsWith(ext))) {
      setUploadError("Unsupported file type. Only PDF, JPG, and PNG files are allowed.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setUploadError("File exceeds the 10 MB maximum size limit.");
      return;
    }
    setUploadError(null);
    setSelectedFile(file);
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError("Please select a PDF, JPG, or PNG file to upload.");
      return;
    }

    addDocument({
      documentName: selectedFile.name,
      category: uploadCategory,
      dateUploaded: new Date().toISOString().slice(0, 10),
      expiryDate: expiryDate || null,
      uploadedBy: uploadedBy.trim() || "John Doe",
      fileSize: `${Math.max(1, Math.round(selectedFile.size / 1024))} KB`,
    });

    toast.success(`${selectedFile.name} uploaded to ${unit.unitNumber} (Mock preview)`);
    setSelectedFile(null);
    setExpiryDate("");
    setUploadError(null);
    setUploadOpen(false);
  };

  const handleViewDocument = (doc: UnitDocumentRecord) => {
    setPreviewDoc({
      name: doc.documentName,
      category: doc.category,
      fileSize: doc.fileSize,
      subtitle: `${unit.unitNumber} – ${unit.parentProperty}`,
      metadata: [
        { label: "Category", value: doc.category },
        { label: "Date Uploaded", value: formatDate(doc.dateUploaded) },
        { label: "Expiry Date", value: doc.expiryDate ? formatDate(doc.expiryDate) : "–" },
        { label: "Uploaded By", value: doc.uploadedBy },
      ],
    });
  };

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      {/* Header Row matching Documents screenshot */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#111111] sm:text-xl">
            Documents
          </h2>
          <p className="mt-0.5 text-xs text-[#666666] sm:text-[13px]">
            Documents are linked to this unit.
          </p>
        </div>

        <PermissionGate permission="files:write">
          <Button
            variant="gold"
            size="sm"
            onClick={() => setUploadOpen(true)}
            className="h-9 self-start rounded-md px-4 text-xs font-medium"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Upload Document
          </Button>
        </PermissionGate>
      </div>

      {/* Category Filter Pills */}
      <div
        role="tablist"
        aria-label="Filter unit documents by category"
        className="tabs-scroll-row gap-2 pb-0.5"
      >
        {CATEGORY_FILTERS.map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                "h-8 shrink-0 rounded-md border px-3.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                active
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[#E5E0D8] bg-white text-[#2F2F2F] hover:bg-[#FAF8F4]"
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Documents Table */}
      {filteredDocuments.length === 0 ? (
        <EmptyState
          title="No documents in this category"
          description="Upload a document or select All Documents to view linked files."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCategoryFilter("All Documents")}
            >
              Show All Documents
            </Button>
          }
        />
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Unit documents table"
          className="table-scroll-region rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
        >
          <table className="w-full min-w-[680px] border-separate border-spacing-0 text-sm">
            <caption className="sr-only">Documents linked to {unit.unitNumber}</caption>
            <thead>
              <tr className="bg-[#F5F6F8]">
                <th scope="col" className="rounded-l-lg px-4 py-3 text-left text-xs font-semibold text-[#111111]">
                  Document Name
                </th>
                <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#111111]">
                  Category
                </th>
                <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#111111]">
                  Date Uploaded
                </th>
                <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#111111]">
                  Expiry Date
                </th>
                <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#111111]">
                  Uploaded By
                </th>
                <th scope="col" className="rounded-r-lg px-4 py-3 text-center text-xs font-semibold text-[#111111]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredDocuments.map((doc) => (
                <tr key={doc.id} className="transition-colors hover:bg-[#FAF8F4]">
                  <td className="border-b border-[#EFECE6] px-4 py-4 text-left font-medium text-[#111111] whitespace-nowrap">
                    {doc.documentName}
                  </td>
                  <td className="border-b border-[#EFECE6] px-4 py-4 text-center text-[#1F2937] whitespace-nowrap">
                    {doc.category}
                  </td>
                  <td className="border-b border-[#EFECE6] px-4 py-4 text-center text-[#1F2937] whitespace-nowrap">
                    {formatDate(doc.dateUploaded)}
                  </td>
                  <td className="border-b border-[#EFECE6] px-4 py-4 text-center text-[#1F2937] whitespace-nowrap">
                    {doc.expiryDate ? formatDate(doc.expiryDate) : "-"}
                  </td>
                  <td className="border-b border-[#EFECE6] px-4 py-4 text-center text-[#1F2937] whitespace-nowrap">
                    {doc.uploadedBy}
                  </td>
                  <td className="border-b border-[#EFECE6] px-4 py-4 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleViewDocument(doc)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-white px-3 py-1 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F5F6F8] cursor-pointer"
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
      )}

      {/* Upload Document Modal */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Unit Document</DialogTitle>
            <DialogDescription>
              Attach a PDF, JPG, or PNG document (max 10 MB) to {unit.unitNumber}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            {uploadError && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {uploadError}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ud-cat">Category</Label>
                <select
                  id="ud-cat"
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as UnitDocumentCategory)}
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                >
                  <option value="Tenancy">Tenancy</option>
                  <option value="Property">Property</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Compliance">Compliance</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ud-exp">Expiry Date (Optional)</Label>
                <Input
                  id="ud-exp"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ud-by">Uploaded By</Label>
              <Input
                id="ud-by"
                value={uploadedBy}
                onChange={(e) => setUploadedBy(e.target.value)}
              />
            </div>
            <FileUpload
              accept=".pdf,.jpg,.jpeg,.png"
              helperText="PDF, JPG or PNG up to 10 MB"
              selectedFile={selectedFile}
              onFileSelect={handleFileChange}
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setUploadOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="gold">
                Upload Document
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <DocumentPreviewDialog
        document={previewDoc}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
      />
    </Card>
  );
}
