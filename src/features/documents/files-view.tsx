"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, FolderOpen, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ModuleRouteTabs } from "@/components/navigation/module-tabs";
import { PermissionGate } from "@/components/shared/permission-gate";
import { ConfirmDialog } from "@/components/dialogs/confirm-dialog";
import { FileUpload } from "@/components/forms/file-upload";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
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
import { useBranch } from "@/hooks/use-branch";
import { filesService } from "@/services/api";
import type { DocumentFile } from "@/types/entities";
import { cn, formatDate } from "@/lib/utils";

export const FILES_TABS = [
  { label: "Files & Templates", href: "/files" },
  { label: "Notifications", href: "/files/notifications" },
];

export function FilesView() {
  const { activeBranchId } = useBranch();
  const [files, setFiles] = useState<DocumentFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<"All" | DocumentFile["category"]>("All");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DocumentFile | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docCategory, setDocCategory] = useState<DocumentFile["category"]>("Template");
  const [entityReference, setEntityReference] = useState("");

  useEffect(() => {
    filesService
      .list(activeBranchId)
      .then(setFiles)
      .finally(() => setLoading(false));
  }, [activeBranchId]);

  const filtered = useMemo(
    () => (categoryFilter === "All" ? files : files.filter((f) => f.category === categoryFilter)),
    [files, categoryFilter]
  );

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please choose a file to upload.");
      return;
    }
    const ext = selectedFile.name.split(".").pop()?.toUpperCase();
    const fileType: DocumentFile["fileType"] =
      ext === "DOCX" || ext === "XLSX" || ext === "JPG" ? ext : "PDF";

    const created = await filesService.upload({
      name: selectedFile.name,
      category: docCategory,
      entityType: docCategory === "Template" ? "System Template" : "Property",
      entityReference: entityReference || "General Portfolio",
      propertyId: null,
      branchId: activeBranchId,
      uploadedBy: "Current User",
      fileSize: `${Math.max(1, Math.round(selectedFile.size / 1024))} KB`,
      fileType,
    });
    setFiles((prev) => [created, ...prev]);
    setSelectedFile(null);
    setEntityReference("");
    setUploadOpen(false);
    toast.success(`${created.name} uploaded (Mock preview)`);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await filesService.remove(deleteTarget.id);
    setFiles((prev) => prev.filter((f) => f.id !== deleteTarget.id));
    toast.success(`${deleteTarget.name} removed (Mock preview)`);
    setDeleteTarget(null);
  };

  const columns = useMemo<DataTableColumn<DocumentFile>[]>(
    () => [
      {
        accessorKey: "name",
        header: "File Name",
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-[#0B1F3B]">{row.original.name}</p>
            <p className="text-xs text-[#8A8F98]">{row.original.entityReference}</p>
          </div>
        ),
      },
      {
        accessorKey: "category",
        header: "Category",
        cell: ({ row }) => (
          <span className="rounded-md bg-[#F4EFE6] px-2.5 py-0.5 text-xs font-medium text-[#5C5346]">
            {row.original.category}
          </span>
        ),
      },
      {
        accessorKey: "fileType",
        header: "Format",
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-[#0B1F3B]">
            {row.original.fileType} · {row.original.fileSize}
          </span>
        ),
      },
      { accessorKey: "uploadedBy", header: "Uploaded By" },
      {
        accessorKey: "uploadedAt",
        header: "Uploaded",
        cell: ({ row }) => <span>{formatDate(row.original.uploadedAt)}</span>,
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => toast.info(`Downloading ${row.original.name} (mock file)`)}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download
            </Button>
            <PermissionGate permission="files:write">
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${row.original.name}`}
                onClick={() => setDeleteTarget(row.original)}
                className="h-8 w-8 text-[#8A8F98] hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            </PermissionGate>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Files & Templates"
        subtitle="Central document repository for leases, certificates, inspection reports, and agency templates."
        icon={<FolderOpen className="h-5 w-5" aria-hidden="true" />}
        actions={
          <PermissionGate permission="files:write">
            <Button variant="gold" onClick={() => setUploadOpen(true)}>
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload File
            </Button>
          </PermissionGate>
        }
      />

      <ModuleRouteTabs items={FILES_TABS} ariaLabel="Files and notifications sections" />

      <Card className="p-5">
        <DataTable
          data={filtered}
          columns={columns}
          caption="Files and document templates"
          showSearch
          searchPlaceholder="Search file name, reference, or uploader..."
          isLoading={loading}
          toolbarLeft={
            <div role="tablist" aria-label="Document category filter" className="tabs-scroll-row gap-1.5">
              {(
                [
                  "All",
                  "Compliance Certificate",
                  "Lease Agreement",
                  "Inspection Report",
                  "Template",
                  "Invoice",
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={categoryFilter === cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    "shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap",
                    categoryFilter === cat
                      ? "bg-[#0B1F3B] text-white"
                      : "bg-[#F4EFE6] text-[#2F2F2F] hover:bg-[#EAE2D3]"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          }
        />
      </Card>

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Document or Template</DialogTitle>
            <DialogDescription>Add a file to the Premier Properties repository.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="f-cat">Category</Label>
              <select
                id="f-cat"
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value as DocumentFile["category"])}
              >
                <option value="Template">Template</option>
                <option value="Compliance Certificate">Compliance Certificate</option>
                <option value="Lease Agreement">Lease Agreement</option>
                <option value="Inspection Report">Inspection Report</option>
                <option value="Landlord Contract">Landlord Contract</option>
                <option value="Invoice">Invoice</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="f-ref">Linked Reference</Label>
              <Input
                id="f-ref"
                placeholder="e.g. P001 — 12 High Street or Standard Template"
                value={entityReference}
                onChange={(e) => setEntityReference(e.target.value)}
              />
            </div>
            <FileUpload selectedFile={selectedFile} onFileSelect={setSelectedFile} />
            <DialogFooter>
              <Button variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
              <Button type="submit" variant="gold">Upload</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name ?? "file"}?`}
        description="This removes the file from the current mock preview session."
        confirmLabel="Delete File"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
