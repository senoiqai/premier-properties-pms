"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Building2,
  ChevronLeft,
  ClipboardCheck,
  Home,
  Image as ImageIcon,
  KeyRound,
  MapPin,
  Pencil,
  Plus,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { ErrorState, LoadingSkeleton } from "@/components/shared/state-views";
import { PermissionGate } from "@/components/shared/permission-gate";
import { FileUpload } from "@/components/forms/file-upload";
import { PropertyUnitsTab } from "@/features/properties/property-units-tab";
import { TenantsHistory } from "@/features/properties/tenants-history/tenants-history";
import { LandlordContractTab } from "@/features/properties/landlord-contract/landlord-contract-tab";
import { MaintenanceKeysTab } from "@/features/properties/maintenance-keys/maintenance-keys-tab";
import { ComplianceCertificatesTab } from "@/features/properties/compliance-certificates/compliance-certificates-tab";
import { FinancesTab } from "@/features/properties/finances/finances-tab";
import { DocumentsTimelineTab } from "@/features/properties/documents-timeline/documents-timeline-tab";
import {
  filesService,
  inspectionsService,
  keysService,
  propertiesService,
  unitsService,
} from "@/services/api";
import type {
  DocumentFile,
  Inspection,
  KeyRecord,
  Property,
  Unit,
} from "@/types/entities";
import { cn } from "@/lib/utils";

const DETAIL_TABS = [
  { id: "overview", label: "Overview" },
  { id: "units", label: "Units" },
  { id: "tenants", label: "Tenants & History" },
  { id: "landlord", label: "Landlord & Contract" },
  { id: "maintenance", label: "Maintenance & Keys" },
  { id: "compliance", label: "Compliance & Certificates" },
  { id: "finances", label: "Finances" },
  { id: "documents", label: "Documents & Timeline" },
] as const;

type DetailTabId = (typeof DETAIL_TABS)[number]["id"];

export function PropertyDetailsView({ propertyId }: { propertyId: string }) {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<DetailTabId>(() => {
    const tabParam = searchParams.get("tab") as DetailTabId | null;
    if (tabParam && DETAIL_TABS.some((t) => t.id === tabParam)) {
      return tabParam;
    }
    return "tenants";
  });
  const [loading, setLoading] = useState(true);
  const [property, setProperty] = useState<Property | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [keys, setKeys] = useState<KeyRecord[]>([]);

  // Modal states
  const [editOpen, setEditOpen] = useState(false);
  const [inspectionOpen, setInspectionOpen] = useState(false);
  const [keyOpen, setKeyOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  // Simple modal form fields
  const [editForm, setEditForm] = useState({ addressLine1: "", postcode: "", area: "", bedrooms: 2, bathrooms: 1, note: "" });
  const [inspectionForm, setInspectionForm] = useState({ type: "Routine Quarterly" as Inspection["type"], inspectorName: "Daniel Okafor", scheduledDate: "2026-12-18", summary: "" });
  const [keyForm, setKeyForm] = useState({ holderName: "", holderRole: "Contractor", dueBackAt: "2026-12-06" });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docCategory, setDocCategory] = useState<DocumentFile["category"]>("Compliance Certificate");

  useEffect(() => {
    let active = true;
    propertiesService
      .getById(propertyId)
      .then(async (prop) => {
        if (!active) return;
        setProperty(prop);
        if (!prop) return;
        setEditForm({
          addressLine1: prop.addressLine1,
          postcode: prop.postcode,
          area: prop.area,
          bedrooms: prop.bedrooms,
          bathrooms: prop.bathrooms,
          note: prop.note,
        });
        const [u, k] = await Promise.all([
          unitsService.list("all", prop.id),
          keysService.list("all", prop.id),
        ]);
        if (!active) return;
        setUnits(u);
        setKeys(k);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [propertyId]);

  if (loading) {
    return (
      <Card>
        <LoadingSkeleton rows={7} />
      </Card>
    );
  }

  if (!property) {
    return (
      <ErrorState
        title="Property not found"
        description="The requested property record does not exist in the current dataset."
      />
    );
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await propertiesService.update(property.id, {
      addressLine1: editForm.addressLine1,
      postcode: editForm.postcode,
      title: `${editForm.addressLine1}, ${property.city} ${editForm.postcode}`,
      area: editForm.area,
      bedrooms: Number(editForm.bedrooms),
      bathrooms: Number(editForm.bathrooms),
      note: editForm.note,
    });
    setProperty(updated);
    setEditOpen(false);
    toast.success("Property updated (Mock preview — not persisted to backend)");
  };

  const handleLogInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await inspectionsService.create({
      type: inspectionForm.type,
      propertyId: property.id,
      propertyTitle: property.title,
      unitCode: units[0]?.code ?? null,
      branchId: property.branchId,
      branchName: property.branchName,
      inspectorName: inspectionForm.inspectorName,
      scheduledDate: inspectionForm.scheduledDate,
      completedDate: null,
      status: "Scheduled",
      findingsCount: 0,
      summary: inspectionForm.summary || "Scheduled via Property Details",
    });
    setInspectionOpen(false);
    toast.success(`Inspection ${created.reference} scheduled (Mock preview)`);
  };

  const handleSignOutKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyForm.holderName.trim()) {
      toast.error("Please enter the key holder's name.");
      return;
    }
    const existingInOffice = keys.find((k) => k.status === "In Office");
    if (existingInOffice) {
      const updated = await keysService.signOut(
        existingInOffice.id,
        keyForm.holderName,
        keyForm.holderRole,
        keyForm.dueBackAt
      );
      setKeys((prev) => prev.map((k) => (k.id === updated.id ? updated : k)));
    } else {
      const created = await keysService.create({
        keyTag: `KEY-${property.code}-${keys.length + 1}`,
        propertyId: property.id,
        propertyTitle: property.title,
        branchId: property.branchId,
        branchName: property.branchName,
        keyType: "Spare Set",
        holderName: keyForm.holderName,
        holderRole: keyForm.holderRole,
        signedOutAt: new Date().toISOString(),
        dueBackAt: keyForm.dueBackAt,
        status: "Signed Out",
      });
      setKeys((prev) => [created, ...prev]);
    }
    setKeyOpen(false);
    setKeyForm({ holderName: "", holderRole: "Contractor", dueBackAt: "2026-12-06" });
    toast.success("Key sign-out recorded (Mock preview)");
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please select a file first.");
      return;
    }
    const created = await filesService.upload({
      name: selectedFile.name,
      category: docCategory,
      entityType: "Property",
      entityReference: `${property.code} — ${property.addressLine1}`,
      propertyId: property.id,
      branchId: property.branchId,
      uploadedBy: "Current User",
      fileSize: `${Math.max(1, Math.round(selectedFile.size / 1024))} KB`,
      fileType: selectedFile.name.toLowerCase().endsWith(".docx")
        ? "DOCX"
        : selectedFile.name.toLowerCase().endsWith(".xlsx")
          ? "XLSX"
          : "PDF",
    });
    setSelectedFile(null);
    setUploadOpen(false);
    toast.success(`${created.name} added to property documents (Mock preview)`);
  };

  const handleAddGalleryImage = async () => {
    const sampleImages = [
      "/images/property-exterior.svg",
      "/images/property-living.svg",
      "/images/property-kitchen.svg",
    ];
    const nextUrl = sampleImages[property.images.length % sampleImages.length];
    const nextImages = [
      ...property.images,
      {
        id: `img-${Date.now()}`,
        url: nextUrl,
        caption: `Property View #${property.images.length + 1}`,
        uploadedAt: new Date().toISOString().slice(0, 10),
      },
    ];
    const updated = await propertiesService.update(property.id, { images: nextImages });
    setProperty(updated);
    toast.success("Sample image added to gallery (Mock preview)");
  };

  return (
    <div className="space-y-5">
      {/* Breadcrumb matching Property Details.png */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
        <Link
          href="/properties"
          className="inline-flex items-center gap-1 font-medium text-[#6B7280] hover:text-[#0B1F3B]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Properties
        </Link>
        <span className="text-[#8A8F98]">/</span>
        <span className="font-semibold text-[#0B1F3B]">Property Details</span>
      </nav>

      {/* Hero Summary Card matching Property Details.png */}
      <Card className="p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Image
              src={property.heroImage}
              alt={property.title}
              width={176}
              height={112}
              className="h-28 w-full rounded-xl border border-[#E5E0D8] object-cover sm:w-44 shrink-0"
            />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#0B1F3B] sm:text-2xl">
                {property.title}
              </h1>
              <p className="mt-1 text-sm font-medium text-[#6B7280]">
                Property ID: {property.propertyIdNumber}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F3F0EA] px-2.5 py-1 text-xs font-medium text-[#2F2F2F]">
                  <Building2 className="h-3.5 w-3.5 text-[#0B1F3B]" aria-hidden="true" />
                  {property.type}
                </span>
                <StatusBadge status={property.portfolioStatus} showDot />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <PermissionGate permission="properties:write">
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Property
              </Button>
            </PermissionGate>
            <PermissionGate permission="inspections:write">
              <Button variant="outline" size="sm" onClick={() => setInspectionOpen(true)}>
                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Log Inspection
              </Button>
            </PermissionGate>
            <PermissionGate permission="keys:write">
              <Button variant="outline" size="sm" onClick={() => setKeyOpen(true)}>
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                Sign Out Key
              </Button>
            </PermissionGate>
            <PermissionGate permission="files:write">
              <Button variant="outline" size="sm" onClick={() => setUploadOpen(true)}>
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Upload Document
              </Button>
            </PermissionGate>
          </div>
        </div>
      </Card>

      {/* Single-row scrollable 8-Tab Bar matching Property Details.png */}
      <div
        role="tablist"
        aria-label="Property sections"
        className="tabs-scroll-row gap-2 pb-1"
      >
        {DETAIL_TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={(e) => {
                setActiveTab(tab.id);
                e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
              }}
              className={cn(
                "shrink-0 rounded-lg border px-4 py-2 text-sm font-medium transition-colors snap-start whitespace-nowrap cursor-pointer",
                selected
                  ? "border-[#0B1F3B] bg-[#0B1F3B] text-white shadow-xs"
                  : "border-[#C9C1B4] bg-white text-[#2F2F2F] hover:border-[#0B1F3B]"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Panel Content */}
      <div role="tabpanel" aria-label={activeTab}>
        {activeTab === "overview" && (
          <div className="space-y-5">
            {/* 3 Info Cards matching Property Details.png */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <Card className="p-5">
                <div className="mb-4 flex items-center gap-2 rounded-lg bg-[#F4EFE6] px-3 py-2 text-sm font-semibold text-[#0B1F3B]">
                  <MapPin className="h-4 w-4 text-[#0B1F3B]" aria-hidden="true" />
                  Address
                </div>
                <dl className="divide-y divide-[#F0ECE4] text-sm">
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="font-semibold text-[#2F2F2F]">Full Address</dt>
                    <dd className="text-right text-[#5C5346]">{property.addressLine1}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="font-semibold text-[#2F2F2F]">Postcode</dt>
                    <dd className="text-right text-[#5C5346]">{property.postcode}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="font-semibold text-[#2F2F2F]">Branch</dt>
                    <dd className="text-right text-[#5C5346]">{property.branchName}</dd>
                  </div>
                </dl>
              </Card>

              <Card className="p-5">
                <div className="mb-4 flex items-center gap-2 rounded-lg bg-[#F4EFE6] px-3 py-2 text-sm font-semibold text-[#0B1F3B]">
                  <Home className="h-4 w-4 text-[#0B1F3B]" aria-hidden="true" />
                  Property
                </div>
                <dl className="divide-y divide-[#F0ECE4] text-sm">
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="font-semibold text-[#2F2F2F]">Property Type</dt>
                    <dd className="text-right text-[#5C5346]">{property.type}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="font-semibold text-[#2F2F2F]">Bedrooms</dt>
                    <dd className="text-right font-semibold text-[#0B1F3B]">{property.bedrooms}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="font-semibold text-[#2F2F2F]">Bathrooms</dt>
                    <dd className="text-right font-semibold text-[#0B1F3B]">{property.bathrooms}</dd>
                  </div>
                </dl>
              </Card>

              <Card className="p-5">
                <div className="mb-4 flex items-center gap-2 rounded-lg bg-[#F4EFE6] px-3 py-2 text-sm font-semibold text-[#0B1F3B]">
                  <Building2 className="h-4 w-4 text-[#0B1F3B]" aria-hidden="true" />
                  Branch Details
                </div>
                <dl className="divide-y divide-[#F0ECE4] text-sm">
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="font-semibold text-[#2F2F2F]">Area</dt>
                    <dd className="text-right text-[#5C5346]">{property.area}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 py-2.5">
                    <dt className="shrink-0 font-semibold text-[#2F2F2F]">Property Note</dt>
                    <dd className="text-right text-[#5C5346]">{property.note}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="font-semibold text-[#2F2F2F]">UPRN</dt>
                    <dd className="font-mono text-xs text-[#5C5346]">{property.uprn}</dd>
                  </div>
                </dl>
              </Card>
            </div>

            {/* Property Images Gallery matching Property Details.png */}
            <Card className="p-5">
              <div className="mb-4 flex items-center gap-2 text-base font-semibold text-[#0B1F3B]">
                <ImageIcon className="h-4 w-4 text-[#0B1F3B]" aria-hidden="true" />
                Property Images
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {property.images.map((img) => (
                  <div
                    key={img.id}
                    className="group relative overflow-hidden rounded-xl border border-[#E5E0D8] bg-[#FAF8F4]"
                  >
                    <Image
                      src={img.url}
                      alt={img.caption}
                      width={400}
                      height={250}
                      className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="px-3 py-2 text-xs font-medium text-[#5C5346]">
                      {img.caption}
                    </div>
                  </div>
                ))}
                <PermissionGate permission="properties:write">
                  <button
                    type="button"
                    onClick={handleAddGalleryImage}
                    className="flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#0B1F3B]/45 bg-[#FAF8F4] text-sm font-medium text-[#0B1F3B] transition-colors hover:border-[#B08D57] hover:bg-[#F4EFE6] cursor-pointer"
                  >
                    <Plus className="h-5 w-5" aria-hidden="true" />
                    <span>Add Image</span>
                  </button>
                </PermissionGate>
              </div>
            </Card>
          </div>
        )}

        {activeTab === "units" && (
          <PropertyUnitsTab
            property={property}
            units={units}
            onUnitsChange={setUnits}
          />
        )}

        {activeTab === "tenants" && (
          <TenantsHistory key={property.id} property={property} units={units} />
        )}

        {activeTab === "landlord" && (
          <LandlordContractTab key={property.id} property={property} />
        )}

        {activeTab === "maintenance" && (
          <MaintenanceKeysTab key={property.id} property={property} />
        )}

        {activeTab === "compliance" && (
          <ComplianceCertificatesTab key={property.id} property={property} />
        )}

        {activeTab === "finances" && (
          <FinancesTab key={property.id} property={property} />
        )}

        {activeTab === "documents" && (
          <DocumentsTimelineTab key={property.id} property={property} />
        )}
      </div>

      {/* Edit Property Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Property Details</DialogTitle>
            <DialogDescription>Update address, room count, or branch notes.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ed-addr">Full Address</Label>
              <Input
                id="ed-addr"
                value={editForm.addressLine1}
                onChange={(e) => setEditForm((f) => ({ ...f, addressLine1: e.target.value }))}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ed-post">Postcode</Label>
                <Input
                  id="ed-post"
                  value={editForm.postcode}
                  onChange={(e) => setEditForm((f) => ({ ...f, postcode: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ed-area">Area</Label>
                <Input
                  id="ed-area"
                  value={editForm.area}
                  onChange={(e) => setEditForm((f) => ({ ...f, area: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ed-beds">Bedrooms</Label>
                <Input
                  id="ed-beds"
                  type="number"
                  min={0}
                  value={editForm.bedrooms}
                  onChange={(e) => setEditForm((f) => ({ ...f, bedrooms: Number(e.target.value) }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ed-baths">Bathrooms</Label>
                <Input
                  id="ed-baths"
                  type="number"
                  min={1}
                  value={editForm.bathrooms}
                  onChange={(e) => setEditForm((f) => ({ ...f, bathrooms: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ed-note">Property Note</Label>
              <Textarea
                id="ed-note"
                value={editForm.note}
                onChange={(e) => setEditForm((f) => ({ ...f, note: e.target.value }))}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Log Inspection Modal */}
      <Dialog open={inspectionOpen} onOpenChange={setInspectionOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log / Schedule Inspection</DialogTitle>
            <DialogDescription>Book an inspection for {property.title}.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLogInspection} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ins-type">Inspection Type</Label>
              <select
                id="ins-type"
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                value={inspectionForm.type}
                onChange={(e) =>
                  setInspectionForm((f) => ({ ...f, type: e.target.value as Inspection["type"] }))
                }
              >
                <option value="Routine Quarterly">Routine Quarterly</option>
                <option value="Move-In Inventory">Move-In Inventory</option>
                <option value="Move-Out Check">Move-Out Check</option>
                <option value="HMO Safety">HMO Safety</option>
                <option value="Mid-Term">Mid-Term</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ins-inspector">Inspector</Label>
                <Input
                  id="ins-inspector"
                  value={inspectionForm.inspectorName}
                  onChange={(e) => setInspectionForm((f) => ({ ...f, inspectorName: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ins-date">Scheduled Date</Label>
                <Input
                  id="ins-date"
                  type="date"
                  value={inspectionForm.scheduledDate}
                  onChange={(e) => setInspectionForm((f) => ({ ...f, scheduledDate: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ins-notes">Notes</Label>
              <Textarea
                id="ins-notes"
                placeholder="Access instructions or items to verify..."
                value={inspectionForm.summary}
                onChange={(e) => setInspectionForm((f) => ({ ...f, summary: e.target.value }))}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setInspectionOpen(false)}>Cancel</Button>
              <Button type="submit">Schedule Inspection</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Sign Out Key Modal */}
      <Dialog open={keyOpen} onOpenChange={setKeyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sign Out Property Key</DialogTitle>
            <DialogDescription>Record key handover for {property.title}.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSignOutKey} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="key-holder">Recipient Name</Label>
              <Input
                id="key-holder"
                placeholder="e.g. Thames Valley Heating Ltd"
                value={keyForm.holderName}
                onChange={(e) => setKeyForm((f) => ({ ...f, holderName: e.target.value }))}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="key-role">Role</Label>
                <Input
                  id="key-role"
                  value={keyForm.holderRole}
                  onChange={(e) => setKeyForm((f) => ({ ...f, holderRole: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="key-due">Due Back Date</Label>
                <Input
                  id="key-due"
                  type="date"
                  value={keyForm.dueBackAt}
                  onChange={(e) => setKeyForm((f) => ({ ...f, dueBackAt: e.target.value }))}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setKeyOpen(false)}>Cancel</Button>
              <Button type="submit">Confirm Sign-Out</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Upload Document Modal */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Property Document</DialogTitle>
            <DialogDescription>Attach a certificate, contract, or report to {property.code}.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUploadDocument} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="doc-cat">Document Category</Label>
              <select
                id="doc-cat"
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value as DocumentFile["category"])}
              >
                <option value="Compliance Certificate">Compliance Certificate</option>
                <option value="Lease Agreement">Lease Agreement</option>
                <option value="Inspection Report">Inspection Report</option>
                <option value="Landlord Contract">Landlord Contract</option>
                <option value="Invoice">Invoice</option>
              </select>
            </div>
            <FileUpload selectedFile={selectedFile} onFileSelect={setSelectedFile} />
            <DialogFooter>
              <Button variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
              <Button type="submit">Upload Document</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
