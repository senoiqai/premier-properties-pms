"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/state-views";
import { PermissionGate } from "@/components/shared/permission-gate";
import { useBranch } from "@/hooks/use-branch";
import { getBranchDisplayName } from "@/lib/branch-display";
import { cn } from "@/lib/utils";
import { useTenantsStore } from "@/features/tenants/context/tenants-store-context";
import { TenantInspectionFormDialog } from "@/features/tenants/components/tenant-inspection-form-dialog";
import { downloadTenantInspectionPdf } from "@/features/tenants/lib/tenant-inspection-pdf";
import {
  TENANT_INSPECTION_PHOTO_CATEGORIES,
  formatInspectionDateTimeUk,
  formatInspectionPhone,
  matchesPropertyAddressQuery,
  type TenantInspectionRecord,
  type TenantInspectionStatus,
} from "@/features/tenants/lib/tenant-inspections-types";

export interface TenantInspectionsPanelProps {
  /** Optional strict property/postcode scope (e.g. when opened from a Maintenance Job). */
  lockedPropertyQuery?: { propertyName: string; postcode?: string | null } | null;
}

export function TenantInspectionsPanel({
  lockedPropertyQuery = null,
}: TenantInspectionsPanelProps = {}) {
  const { tenantInspections } = useTenantsStore();
  const { activeBranchId, hasBranchAssignment, canAccessBranch } = useBranch();

  const [searchQuery, setSearchQuery] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<"All" | TenantInspectionStatus>("All");

  const [formOpen, setFormOpen] = useState(false);
  const [completingRecord, setCompletingRecord] = useState<TenantInspectionRecord | null>(null);
  const [viewingRecord, setViewingRecord] = useState<TenantInspectionRecord | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const branchScopedInspections = useMemo(() => {
    if (!hasBranchAssignment || !activeBranchId) return [];
    return tenantInspections.filter((rec) => {
      if (!canAccessBranch(rec.branchId)) return false;
      if (activeBranchId !== "all" && rec.branchId !== activeBranchId) return false;
      if (
        lockedPropertyQuery &&
        !matchesPropertyAddressQuery(
          rec.propertyAddress,
          lockedPropertyQuery.propertyName,
          lockedPropertyQuery.postcode
        )
      ) {
        return false;
      }
      return true;
    });
  }, [tenantInspections, hasBranchAssignment, activeBranchId, canAccessBranch, lockedPropertyQuery]);

  const propertyOptions = useMemo(() => {
    const unique = new Set<string>();
    for (const rec of branchScopedInspections) {
      if (rec.propertyAddress.trim()) unique.add(rec.propertyAddress.trim());
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [branchScopedInspections]);

  const filteredInspections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return branchScopedInspections.filter((rec) => {
      if (statusFilter !== "All" && rec.status !== statusFilter) return false;
      if (propertyFilter !== "All" && rec.propertyAddress !== propertyFilter) return false;
      if (q) {
        const hay = `${rec.reference} ${rec.tenantName} ${rec.tenantCode} ${rec.propertyAddress} ${rec.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [branchScopedInspections, searchQuery, propertyFilter, statusFilter]);

  const handleOpenNewForm = () => {
    setCompletingRecord(null);
    setFormOpen(true);
  };

  const handleOpenCompleteForm = (rec: TenantInspectionRecord) => {
    setCompletingRecord(rec);
    setFormOpen(true);
  };

  const handleDownloadReport = async (rec: TenantInspectionRecord) => {
    if (rec.status !== "Completed") return;
    setDownloadingId(rec.id);
    try {
      const filename = await downloadTenantInspectionPdf(rec);
      toast.success(`Downloaded ${filename}`);
    } catch {
      toast.error("Unable to generate PDF inspection report.");
    } finally {
      setDownloadingId(null);
    }
  };

  const hasFilters = searchQuery.trim() !== "" || propertyFilter !== "All" || statusFilter !== "All";

  return (
    <div className="space-y-5">
      {/* Filter & Action Card */}
      <Card className="border-[#E5E7EB] bg-white p-5 shadow-xs">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
            <label
              htmlFor="ti-staff-search"
              className="block text-xs font-semibold text-[#252B35]"
            >
              Search Tenant or Property
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8A8F98]"
                aria-hidden="true"
              />
              <input
                id="ti-staff-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tenant name, address, or ref..."
                className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white pl-9 pr-3 text-sm text-[#252B35] placeholder:text-[#9CA3AF] focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#102541]/15"
              />
            </div>
          </div>

          <div className="space-y-1.5 lg:col-span-3">
            <label
              htmlFor="ti-staff-property"
              className="block text-xs font-semibold text-[#252B35]"
            >
              Property
            </label>
            <select
              id="ti-staff-property"
              value={propertyFilter}
              onChange={(e) => setPropertyFilter(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] focus:border-[#102541] focus:outline-none"
            >
              <option value="All">All Properties</option>
              {propertyOptions.map((addr) => (
                <option key={addr} value={addr}>
                  {addr}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor="ti-staff-status"
              className="block text-xs font-semibold text-[#252B35]"
            >
              Inspection Status
            </label>
            <select
              id="ti-staff-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "All" | TenantInspectionStatus)}
              className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] focus:border-[#102541] focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 sm:col-span-2 lg:col-span-3">
            {hasFilters && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setPropertyFilter("All");
                  setStatusFilter("All");
                }}
                className="h-10 border-[#DCD6CC] px-3 text-xs font-medium text-[#252B35]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>
            )}
            <PermissionGate permission="inspections:write">
              <Button
                type="button"
                onClick={handleOpenNewForm}
                className="h-10 rounded-lg bg-[#102541] px-4 text-xs font-semibold text-white hover:bg-[#19355B]"
              >
                <Plus className="h-4 w-4 text-[#B8955C]" aria-hidden="true" />
                New Inspection
              </Button>
            </PermissionGate>
          </div>
        </div>
      </Card>

      {/* Inspections Table Card */}
      <Card className="overflow-hidden border-[#E5E7EB] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-[#102541]">
              Tenant Inspections ({filteredInspections.length})
            </h2>
            <p className="text-xs text-[#6B7280]">
              Review tenant self-inspections, inspect uploaded photos, and download completed PDF
              reports.
            </p>
          </div>
        </div>

        {filteredInspections.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<ClipboardCheck className="h-6 w-6" />}
              title="No tenant inspections found"
              description="Start a new tenant inspection or adjust your active search and status filters."
              action={
                <PermissionGate permission="inspections:write">
                  <Button
                    type="button"
                    onClick={handleOpenNewForm}
                    className="bg-[#102541] text-white hover:bg-[#19355B]"
                  >
                    <Plus className="h-4 w-4 text-[#B8955C]" aria-hidden="true" />
                    New Inspection
                  </Button>
                </PermissionGate>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-xs font-semibold text-[#252B35]">
                  <th className="px-4 py-3 whitespace-nowrap">Tenant Name</th>
                  <th className="px-4 py-3">Property Address</th>
                  <th className="px-4 py-3 whitespace-nowrap">Inspection Date</th>
                  <th className="px-4 py-3 whitespace-nowrap">Submission Date</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Inspection Status</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {filteredInspections.map((rec) => (
                  <tr key={rec.id} className="transition-colors hover:bg-[#FAF8F4]">
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/tenants/${rec.tenantId}`}
                        className="font-semibold text-[#102541] hover:text-[#B8955C] hover:underline"
                      >
                        {rec.tenantName}
                      </Link>
                      <p className="text-xs text-[#64748B]">
                        {rec.tenantCode} · {rec.reference}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#252B35]">{rec.propertyAddress}</p>
                      <p className="text-xs text-[#64748B]">
                        {getBranchDisplayName(rec.branchId, rec.branchName)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-[#252B35]">
                      {formatInspectionDateTimeUk(rec.inspectionDateTime)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-[#252B35]">
                      {formatInspectionDateTimeUk(rec.submittedAt)}
                    </td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                          rec.status === "Completed"
                            ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]"
                            : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                        )}
                      >
                        {rec.status === "Completed" ? (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3 w-3" aria-hidden="true" />
                        )}
                        {rec.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setViewingRecord(rec)}
                          className="h-8 border-[#DCD6CC] bg-white px-2.5 text-xs font-semibold text-[#102541] hover:bg-[#FAF8F4]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          View
                        </Button>

                        {rec.status === "Pending" && (
                          <PermissionGate permission="inspections:write">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleOpenCompleteForm(rec)}
                              className="h-8 bg-[#B8955C] px-2.5 text-xs font-semibold text-white hover:bg-[#A6834B]"
                            >
                              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              Complete
                            </Button>
                          </PermissionGate>
                        )}

                        {rec.status === "Completed" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={downloadingId === rec.id}
                            onClick={() => void handleDownloadReport(rec)}
                            className="h-8 border-[#102541]/25 bg-white px-2.5 text-xs font-semibold text-[#102541] hover:border-[#B8955C] hover:bg-[#FAF8F4]"
                          >
                            <Download className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
                            {downloadingId === rec.id ? "Generating…" : "Download PDF"}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Tenant Inspection Form Dialog (remounted via key so state resets cleanly per record) */}
      {formOpen && (
        <TenantInspectionFormDialog
          key={completingRecord?.id ?? "new-inspection"}
          open={formOpen}
          onOpenChange={(nextOpen) => {
            setFormOpen(nextOpen);
            if (!nextOpen) setCompletingRecord(null);
          }}
          pendingInspection={completingRecord}
        />
      )}

      {/* Read-Only Inspection Details & Photo Gallery Dialog */}
      <Dialog
        open={Boolean(viewingRecord)}
        onOpenChange={(open) => !open && setViewingRecord(null)}
      >
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          {viewingRecord && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2 text-[#102541]">
                  <span>Inspection {viewingRecord.reference}</span>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold",
                      viewingRecord.status === "Completed"
                        ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]"
                        : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                    )}
                  >
                    {viewingRecord.status}
                  </span>
                </DialogTitle>
                <DialogDescription>
                  Linked to {viewingRecord.tenantName} ({viewingRecord.tenantCode}) ·{" "}
                  {viewingRecord.propertyAddress}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E0D8] bg-[#FAF8F4] p-4 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-[#64748B]">Property Address:</span>
                    <p className="mt-0.5 font-semibold text-[#102541]">
                      {viewingRecord.propertyAddress}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#64748B]">Branch:</span>
                    <p className="mt-0.5 font-semibold text-[#102541]">
                      {getBranchDisplayName(viewingRecord.branchId, viewingRecord.branchName)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#64748B]">Tenant:</span>
                    <p className="mt-0.5 font-semibold text-[#102541]">
                      {viewingRecord.tenantName} ({viewingRecord.tenantEmail})
                    </p>
                  </div>
                  <div>
                    <span className="text-[#64748B]">Phone:</span>
                    <p className="mt-0.5 font-semibold text-[#102541]">
                      {formatInspectionPhone(
                        viewingRecord.tenantPhoneCountryCode,
                        viewingRecord.tenantPhone
                      )}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#64748B]">Inspection Date &amp; Time:</span>
                    <p className="mt-0.5 font-semibold text-[#102541]">
                      {formatInspectionDateTimeUk(viewingRecord.inspectionDateTime)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#64748B]">Submitted At:</span>
                    <p className="mt-0.5 font-semibold text-[#102541]">
                      {formatInspectionDateTimeUk(viewingRecord.submittedAt)}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E5E0D8] bg-white p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wide text-[#102541]">
                    Maintenance Issues &amp; Notes
                  </h4>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm text-[#252B35]">
                    {viewingRecord.maintenanceNotes || "None"}
                  </p>
                </div>

                <div className="space-y-3 rounded-xl border border-[#E5E0D8] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#102541]">
                      <Camera className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
                      Uploaded Inspection Photos ({viewingRecord.photos.length})
                    </h4>
                  </div>

                  {viewingRecord.photos.length === 0 ? (
                    <p className="text-xs text-[#6B7280]">
                      No photos have been uploaded yet for this pending inspection.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {TENANT_INSPECTION_PHOTO_CATEGORIES.map((cat) => {
                        const catPhotos = viewingRecord.photos.filter(
                          (p) => p.category === cat.id
                        );
                        if (catPhotos.length === 0) return null;
                        return (
                          <div key={cat.id} className="space-y-2">
                            <p className="text-xs font-semibold text-[#102541]">{cat.label}</p>
                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                              {catPhotos.map((photo) => (
                                <div
                                  key={photo.id}
                                  className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-[#FAF8F4]"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={photo.dataUrl}
                                    alt={`${cat.shortLabel} — ${photo.fileName}`}
                                    className="h-28 w-full object-cover"
                                  />
                                  <p
                                    className="truncate px-2 py-1.5 text-[11px] font-medium text-[#252B35]"
                                    title={photo.fileName}
                                  >
                                    {photo.fileName}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {viewingRecord.status === "Completed" && (
                  <div className="rounded-xl border border-[#E5E0D8] bg-white p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wide text-[#102541]">
                      Tenant Electronic Signature
                    </h4>
                    <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-xs text-[#252B35]">
                        <p>
                          Signed by: <strong>{viewingRecord.signatureName}</strong>
                        </p>
                        <p className="mt-0.5 text-[#64748B]">
                          {formatInspectionDateTimeUk(viewingRecord.submittedAt)}
                        </p>
                      </div>
                      {viewingRecord.signatureDataUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={viewingRecord.signatureDataUrl}
                          alt={`Electronic signature of ${viewingRecord.signatureName}`}
                          className="h-20 rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-1 object-contain"
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setViewingRecord(null)}>
                  Close
                </Button>
                {viewingRecord.status === "Completed" && (
                  <Button
                    type="button"
                    disabled={downloadingId === viewingRecord.id}
                    onClick={() => void handleDownloadReport(viewingRecord)}
                    className="bg-[#102541] text-white hover:bg-[#19355B]"
                  >
                    <Download className="h-4 w-4 text-[#B8955C]" aria-hidden="true" />
                    Download PDF Report
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
