"use client";

import React, { useMemo, useState } from "react";
import {
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  FileText,
  Handshake,
  Image as ImageIcon,
  MoreVertical,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/dialogs/confirm-dialog";
import { FileUpload } from "@/components/forms/file-upload";
import { EmptyState } from "@/components/shared/state-views";
import { PermissionGate } from "@/components/shared/permission-gate";
import {
  DocumentPreviewDialog,
  type PreviewDocumentData,
} from "@/features/properties/shared/document-preview-dialog";
import { triggerMockPdfDownload } from "@/features/properties/shared/download-helper";
import {
  DOCUMENT_TYPE_OPTIONS,
  getInitialDocumentsAndTimeline,
  UPLOADED_BY_OPTIONS,
  type PropertyDocumentItem,
  type PropertyDocumentType,
  type PropertyTimelineEvent,
  type TimelineIconKind,
} from "@/features/properties/documents-timeline/types";
import type { Property } from "@/types/entities";
import { formatDate } from "@/lib/utils";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

function getTimelineIcon(kind: TimelineIconKind) {
  switch (kind) {
    case "inspection":
      return <ClipboardCheck className="h-5 w-5 text-[#111111]" strokeWidth={1.7} aria-hidden="true" />;
    case "contract":
      return <Handshake className="h-5 w-5 text-[#111111]" strokeWidth={1.7} aria-hidden="true" />;
    case "compliance":
      return <ShieldCheck className="h-5 w-5 text-[#111111]" strokeWidth={1.7} aria-hidden="true" />;
    case "media":
      return <ImageIcon className="h-5 w-5 text-[#111111]" strokeWidth={1.7} aria-hidden="true" />;
    default:
      return <FileText className="h-5 w-5 text-[#111111]" strokeWidth={1.7} aria-hidden="true" />;
  }
}

function getTimelineIconForDocType(docType: PropertyDocumentType): TimelineIconKind {
  switch (docType) {
    case "Landlord Contract":
      return "contract";
    case "Compliance":
      return "compliance";
    case "Property Media":
      return "media";
    default:
      return "document";
  }
}

function formatNowTimestamp(): string {
  const now = new Date();
  const datePart = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(now);
  const timePart = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  return `${datePart}, ${timePart}`;
}

interface PropertyTimelineProps {
  events: PropertyTimelineEvent[];
}

function PropertyTimeline({ events }: PropertyTimelineProps) {
  const sortedEvents = useMemo(
    () => [...events].sort((a, b) => b.sortKey - a.sortKey),
    [events]
  );

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />
          <h2 className="text-lg font-bold tracking-tight text-[#111111]">
            Property Timeline
          </h2>
        </div>
        <p className="mt-1 text-xs text-[#666666]">
          A chronological history of key events, updates and activities.
        </p>
      </div>

      <ol className="relative space-y-5 pl-6">
        {/* Vertical rail connecting entries */}
        <span
          className="pointer-events-none absolute bottom-5 left-2.5 top-5 w-px bg-[#E0DDD6]"
          aria-hidden="true"
        />

        {sortedEvents.map((event) => (
          <li key={event.id} className="relative flex items-start gap-3.5">
            {/* Horizontal tick connector */}
            <span
              className="pointer-events-none absolute -left-3.5 top-5 h-px w-3.5 bg-[#E0DDD6]"
              aria-hidden="true"
            />
            <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3F4F6]">
              {getTimelineIcon(event.icon)}
            </div>
            <div className="min-w-0 pt-0.5">
              <p className="text-[11px] font-medium text-[#666666]">{event.timestamp}</p>
              <p className="mt-0.5 text-sm font-bold text-[#111111]">{event.title}</p>
              <p className="mt-0.5 text-xs text-[#666666] leading-relaxed">
                {event.description}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

interface DocumentsTimelineTabProps {
  property: Property;
}

export function DocumentsTimelineTab({ property }: DocumentsTimelineTabProps) {
  const initial = useMemo(() => getInitialDocumentsAndTimeline(property.id), [property.id]);
  const [documents, setDocuments] = useState<PropertyDocumentItem[]>(() => initial.documents);
  const [timeline, setTimeline] = useState<PropertyTimelineEvent[]>(() => initial.timeline);

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | PropertyDocumentType>("all");
  const [uploaderFilter, setUploaderFilter] = useState<string>("all");

  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadDocType, setUploadDocType] = useState<PropertyDocumentType>("Tenancy Agreement");
  const [uploadBy, setUploadBy] = useState<string>("John Smith");

  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PropertyDocumentItem | null>(null);

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      if (typeFilter !== "all" && doc.documentType !== typeFilter) return false;
      if (uploaderFilter !== "all" && doc.uploadedBy !== uploaderFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        if (
          !doc.name.toLowerCase().includes(q) &&
          !doc.documentType.toLowerCase().includes(q) &&
          !doc.uploadedBy.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [documents, typeFilter, uploaderFilter, searchQuery]);

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please choose a file to upload.");
      return;
    }
    if (selectedFile.size > MAX_UPLOAD_BYTES) {
      toast.error("File exceeds the 10 MB size limit.");
      return;
    }

    const newDoc: PropertyDocumentItem = {
      id: `pdoc-${Date.now()}`,
      name: selectedFile.name,
      documentType: uploadDocType,
      uploadedBy: uploadBy,
      uploadedOn: new Date().toISOString().slice(0, 10),
      fileSize: `${Math.max(1, Math.round(selectedFile.size / 1024))} KB`,
    };

    const newTimelineEvent: PropertyTimelineEvent = {
      id: `ptl-${Date.now()}`,
      timestamp: formatNowTimestamp(),
      sortKey: Date.now(),
      title: `${uploadDocType} Uploaded`,
      description: `${newDoc.name} uploaded by ${newDoc.uploadedBy}.`,
      icon: getTimelineIconForDocType(uploadDocType),
    };

    setDocuments((prev) => [newDoc, ...prev]);
    setTimeline((prev) => [newTimelineEvent, ...prev]);
    setSelectedFile(null);
    setUploadOpen(false);
    toast.success(`${newDoc.name} uploaded and logged to timeline (Mock preview)`);
  };

  const handleViewDocument = (doc: PropertyDocumentItem) => {
    setPreviewDoc({
      name: doc.name,
      category: doc.documentType,
      fileSize: doc.fileSize,
      subtitle: property.title,
      metadata: [
        { label: "Document Type", value: doc.documentType },
        { label: "Uploaded By", value: doc.uploadedBy },
        { label: "Uploaded On", value: formatDate(doc.uploadedOn) },
        { label: "File Size", value: doc.fileSize },
      ],
    });
  };

  const handleDownloadDocument = (doc: PropertyDocumentItem) => {
    triggerMockPdfDownload(doc.name, doc.name, [
      `Property: ${property.title}`,
      `Document Type: ${doc.documentType}`,
      `Uploaded By: ${doc.uploadedBy}`,
      `Uploaded On: ${formatDate(doc.uploadedOn)}`,
    ]);
    toast.success(`Downloaded ${doc.name} (Mock demonstration)`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setDocuments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
    toast.success(`${deleteTarget.name} removed (Mock preview)`);
    setDeleteTarget(null);
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr] items-start">
      {/* Left 60% Card: Documents */}
      <Card className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />
              <h2 className="text-lg font-bold tracking-tight text-[#111111] sm:text-xl">
                Documents
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#666666] sm:text-[13px]">
              Store and manage all property-related documents.
            </p>
          </div>

          <PermissionGate permission="files:write">
            <Button
              onClick={() => setUploadOpen(true)}
              size="sm"
              className="h-9 self-start rounded-md bg-[#0B1F3B] px-4 text-xs font-medium text-white hover:bg-[#132F57] sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              upload document
            </Button>
          </PermissionGate>
        </div>

        {/* Search & Dropdown Filters */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 items-end">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F98]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Documents..."
              aria-label="Search documents"
              className="h-9 pl-9 text-xs sm:text-sm border-[#DDDDDD]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="dt-type" className="block text-xs font-semibold text-[#111111]">
              Document Type
            </label>
            <select
              id="dt-type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as "all" | PropertyDocumentType)}
              className="h-9 w-full rounded-md border border-[#DDDDDD] bg-white px-3 text-xs text-[#2F2F2F] sm:text-sm"
            >
              <option value="all">All Types</option>
              {DOCUMENT_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="dt-user" className="block text-xs font-semibold text-[#111111]">
              Uploaded By
            </label>
            <select
              id="dt-user"
              value={uploaderFilter}
              onChange={(e) => setUploaderFilter(e.target.value)}
              className="h-9 w-full rounded-md border border-[#DDDDDD] bg-white px-3 text-xs text-[#2F2F2F] sm:text-sm"
            >
              <option value="all">All Users</option>
              {UPLOADED_BY_OPTIONS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Documents Table */}
        {filteredDocuments.length === 0 ? (
          <EmptyState
            title="No documents match your filters"
            description="Adjust your search query or filters to view property documents."
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setTypeFilter("all");
                  setUploaderFilter("all");
                }}
              >
                Clear Filters
              </Button>
            }
          />
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Property documents table"
            className="table-scroll-region rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            <table className="w-full min-w-[600px] border-separate border-spacing-0 text-xs sm:text-sm">
              <caption className="sr-only">Property documents list</caption>
              <thead>
                <tr className="bg-[#F5F6F8]">
                  <th scope="col" className="rounded-l-lg px-3 py-3 text-left font-semibold text-[#111111]">
                    Document Name
                  </th>
                  <th scope="col" className="px-3 py-3 text-center font-semibold text-[#111111]">
                    Document Type
                  </th>
                  <th scope="col" className="px-3 py-3 text-center font-semibold text-[#111111]">
                    Uploaded By
                  </th>
                  <th scope="col" className="px-3 py-3 text-center font-semibold text-[#111111]">
                    Uploaded On
                  </th>
                  <th scope="col" className="rounded-r-lg px-3 py-3 text-center font-semibold text-[#111111]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredDocuments.map((doc) => (
                  <tr key={doc.id} className="transition-colors hover:bg-[#FAF8F4]">
                    <td className="border-b border-[#EFECE6] px-3 py-3.5 text-left text-[#111111]">
                      <div className="flex items-center gap-2 max-w-[195px]">
                        <FileText className="h-4 w-4 shrink-0 text-[#4B5563]" aria-hidden="true" />
                        <span className="font-medium leading-snug" title={doc.name}>
                          {doc.name}
                        </span>
                      </div>
                    </td>
                    <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-[#2F2F2F] whitespace-nowrap">
                      {doc.documentType}
                    </td>
                    <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-[#2F2F2F] whitespace-nowrap">
                      {doc.uploadedBy}
                    </td>
                    <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-[#2F2F2F] whitespace-nowrap">
                      {formatDate(doc.uploadedOn)}
                    </td>
                    <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleViewDocument(doc)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-white px-2.5 py-1 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F5F6F8] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          View
                        </button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label={`More actions for ${doc.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#4B5563] hover:bg-[#F4EFE6] hover:text-[#111111] cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleDownloadDocument(doc)}>
                              <Download className="h-4 w-4" aria-hidden="true" />
                              Download
                            </DropdownMenuItem>
                            <PermissionGate permission="files:write">
                              <DropdownMenuItem
                                onClick={() => setDeleteTarget(doc)}
                                className="text-[#C62828] focus:text-[#C62828]"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                                Delete
                              </DropdownMenuItem>
                            </PermissionGate>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Right 40% Card: Property Timeline */}
      <PropertyTimeline events={timeline} />

      {/* Document Upload Modal */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Document</DialogTitle>
            <DialogDescription>
              Attach a document to {property.title}. A new entry will be added to the property timeline.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="up-doctype">Document Type</Label>
                <select
                  id="up-doctype"
                  value={uploadDocType}
                  onChange={(e) => setUploadDocType(e.target.value as PropertyDocumentType)}
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                >
                  {DOCUMENT_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="up-user">Uploaded By</Label>
                <select
                  id="up-user"
                  value={uploadBy}
                  onChange={(e) => setUploadBy(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                >
                  {UPLOADED_BY_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <FileUpload
              accept=".pdf,.jpg,.jpeg,.png,.docx"
              selectedFile={selectedFile}
              onFileSelect={setSelectedFile}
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

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name ?? "document"}?`}
        description="This removes the document from the current mock preview session."
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
