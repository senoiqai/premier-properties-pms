"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  CloudUpload,
  Eraser,
  Loader2,
  PenTool,
  RefreshCw,
  Trash2,
} from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IS_MOCK_MODE } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useTenantsStore } from "@/features/tenants/context/tenants-store-context";
import type { TenantRecord } from "@/features/tenants/data/tenants-module-data";
import {
  PHONE_COUNTRY_CODES,
  TENANT_INSPECTION_PHOTO_CATEGORIES,
  type TenantInspectionPhoto,
  type TenantInspectionPhotoCategory,
  type TenantInspectionRecord,
} from "@/features/tenants/lib/tenant-inspections-types";

interface TenantInspectionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Optional pre-selected tenant when initiated from a tenant record. */
  initialTenant?: TenantRecord | null;
  /** Optional pending inspection being completed. */
  pendingInspection?: TenantInspectionRecord | null;
  onCompleted?: (inspection: TenantInspectionRecord) => void;
}

type FormErrors = Partial<
  Record<
    | "tenantId"
    | "propertyAddress"
    | "tenantName"
    | "tenantEmail"
    | "attachments"
    | "maintenanceNotes"
    | "inspectionDateTime"
    | "signatureName"
    | "signatureCanvas",
    string
  >
>;

const ACCEPTED_IMAGE_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const ACCEPTED_IMAGE_EXT = [".jpg", ".jpeg", ".png", ".webp"];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB per photo

function formatPhotoBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function nowDateTimeLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function formatTenantFullAddress(tenant: TenantRecord): string {
  return `${tenant.placement.unitName}, ${tenant.placement.propertyName}, ${tenant.placement.postcode}`;
}

export function TenantInspectionFormDialog({
  open,
  onOpenChange,
  initialTenant = null,
  pendingInspection = null,
  onCompleted,
}: TenantInspectionFormDialogProps) {
  const { tenants, submitTenantInspection } = useTenantsStore();

  const resolvedInitialTenant = useMemo(() => {
    if (pendingInspection) {
      return tenants.find((t) => t.id === pendingInspection.tenantId) ?? initialTenant ?? tenants[0];
    }
    return initialTenant ?? tenants[0];
  }, [pendingInspection, initialTenant, tenants]);

  const [selectedTenantId, setSelectedTenantId] = useState(
    () => pendingInspection?.tenantId ?? resolvedInitialTenant?.id ?? ""
  );
  const [propertyAddress, setPropertyAddress] = useState(
    () =>
      pendingInspection?.propertyAddress ??
      (resolvedInitialTenant ? formatTenantFullAddress(resolvedInitialTenant) : "")
  );
  const [tenantName, setTenantName] = useState(
    () => pendingInspection?.tenantName ?? resolvedInitialTenant?.profile.fullName ?? ""
  );
  const [tenantEmail, setTenantEmail] = useState(
    () => pendingInspection?.tenantEmail ?? resolvedInitialTenant?.profile.email ?? ""
  );
  const [phoneCountryCode, setPhoneCountryCode] = useState(
    () => pendingInspection?.tenantPhoneCountryCode ?? "+44"
  );
  const [tenantPhone, setTenantPhone] = useState(
    () => pendingInspection?.tenantPhone ?? resolvedInitialTenant?.profile.phone ?? ""
  );

  const [photos, setPhotos] = useState<TenantInspectionPhoto[]>(
    () => pendingInspection?.photos ?? []
  );
  const [photoErrors, setPhotoErrors] = useState<
    Partial<Record<TenantInspectionPhotoCategory, string>>
  >({});
  const [draggingCat, setDraggingCat] = useState<TenantInspectionPhotoCategory | null>(null);

  const [maintenanceNotes, setMaintenanceNotes] = useState(
    () => pendingInspection?.maintenanceNotes ?? ""
  );
  const [inspectionDateTime, setInspectionDateTime] = useState(
    () => pendingInspection?.inspectionDateTime || nowDateTimeLocal()
  );
  const [signatureName, setSignatureName] = useState(
    () =>
      pendingInspection?.signatureName ||
      pendingInspection?.tenantName ||
      resolvedInitialTenant?.profile.fullName ||
      ""
  );
  const [hasSignatureStroke, setHasSignatureStroke] = useState(false);
  const [drawActive, setDrawActive] = useState(false);

  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const photoSeqRef = useRef(0);
  const inputRefs = useRef<Partial<Record<TenantInspectionPhotoCategory, HTMLInputElement | null>>>(
    {}
  );
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  // Canvas signature refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const selectedTenant = useMemo(
    () => tenants.find((t) => t.id === selectedTenantId) ?? null,
    [tenants, selectedTenantId]
  );

  const missingCategories = useMemo(
    () =>
      TENANT_INSPECTION_PHOTO_CATEGORIES.filter(
        (cat) => !photos.some((p) => p.category === cat.id)
      ),
    [photos]
  );

  const handleSelectTenant = (nextTenantId: string) => {
    setSelectedTenantId(nextTenantId);
    const t = tenants.find((item) => item.id === nextTenantId);
    if (t) {
      setPropertyAddress(formatTenantFullAddress(t));
      setTenantName(t.profile.fullName);
      setTenantEmail(t.profile.email);
      setTenantPhone(t.profile.phone);
      setSignatureName(t.profile.fullName);
    }
    setErrors((prev) => ({
      ...prev,
      tenantId: undefined,
      propertyAddress: undefined,
      tenantName: undefined,
      tenantEmail: undefined,
    }));
  };

  const handleAddPhotos = async (
    category: TenantInspectionPhotoCategory,
    fileList: FileList | null
  ) => {
    if (!fileList || fileList.length === 0) return;
    setPhotoErrors((prev) => ({ ...prev, [category]: undefined }));

    const nextAdded: TenantInspectionPhoto[] = [];
    for (const file of Array.from(fileList)) {
      const lower = file.name.toLowerCase();
      const validExt = ACCEPTED_IMAGE_EXT.some((ext) => lower.endsWith(ext));
      const validMime = !file.type || ACCEPTED_IMAGE_MIME.has(file.type);
      if (!validExt || !validMime) {
        setPhotoErrors((prev) => ({
          ...prev,
          [category]: `Unsupported format "${file.name}". Upload JPG, PNG, or WEBP images.`,
        }));
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setPhotoErrors((prev) => ({
          ...prev,
          [category]: `"${file.name}" exceeds the 10 MB per-photo limit.`,
        }));
        continue;
      }

      try {
        const dataUrl = await readFileAsDataUrl(file);
        photoSeqRef.current += 1;
        nextAdded.push({
          id: `tphoto-${category}-${photoSeqRef.current}-${file.name}`,
          category,
          fileName: file.name,
          fileSize: formatPhotoBytes(file.size),
          dataUrl,
          mimeType: file.type || "image/jpeg",
        });
      } catch {
        setPhotoErrors((prev) => ({
          ...prev,
          [category]: `Could not read image "${file.name}".`,
        }));
      }
    }

    if (nextAdded.length > 0) {
      setPhotos((prev) => [...prev, ...nextAdded]);
      setErrors((prev) => ({ ...prev, attachments: undefined }));
    }
  };

  const handleReplacePhoto = async (file: File | null) => {
    if (!file || !replaceTargetId) return;
    const target = photos.find((p) => p.id === replaceTargetId);
    if (!target) return;

    const lower = file.name.toLowerCase();
    const validExt = ACCEPTED_IMAGE_EXT.some((ext) => lower.endsWith(ext));
    if (!validExt || file.size > MAX_IMAGE_BYTES) {
      setPhotoErrors((prev) => ({
        ...prev,
        [target.category]: "Replacement must be a JPG, PNG, or WEBP image under 10 MB.",
      }));
      setReplaceTargetId(null);
      return;
    }

    const dataUrl = await readFileAsDataUrl(file);
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === replaceTargetId
          ? {
              ...p,
              fileName: file.name,
              fileSize: formatPhotoBytes(file.size),
              dataUrl,
              mimeType: file.type || "image/jpeg",
            }
          : p
      )
    );
    setReplaceTargetId(null);
  };

  const handleRemovePhoto = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  // Signature canvas pointer handlers
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasPoint(e);
    isDrawingRef.current = true;
    setDrawActive(true);
    ctx.strokeStyle = "#102541";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.5, y + 0.5);
    ctx.stroke();
    setHasSignatureStroke(true);
    setErrors((prev) => ({ ...prev, signatureCanvas: undefined }));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    canvasRef.current?.releasePointerCapture(e.pointerId);
  };

  const handleClearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasSignatureStroke(false);
  };

  const handleActivateDrawSignature = () => {
    setDrawActive(true);
    canvasRef.current?.focus();
    canvasRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!selectedTenantId || !selectedTenant) {
      next.tenantId = "Select an existing tenant record to link this inspection.";
    }
    if (!propertyAddress.trim()) {
      next.propertyAddress = "Property address is required.";
    } else if (propertyAddress.trim().length > 255) {
      next.propertyAddress = "Property address must be 255 characters or fewer.";
    }
    if (!tenantName.trim()) {
      next.tenantName = "Tenant full name is required.";
    }
    const emailTrim = tenantEmail.trim();
    if (!emailTrim) {
      next.tenantEmail = "Tenant email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      next.tenantEmail = "Enter a valid email address.";
    }
    if (missingCategories.length > 0) {
      next.attachments = `Upload at least one photo for each required category. Still missing: ${missingCategories
        .map((c) => c.shortLabel)
        .join(", ")}.`;
    }
    if (maintenanceNotes.length > 2000) {
      next.maintenanceNotes = "Maintenance notes must be 2,000 characters or fewer.";
    }
    if (!inspectionDateTime.trim()) {
      next.inspectionDateTime = "Inspection date and time is required.";
    }
    if (!signatureName.trim()) {
      next.signatureName = "Enter the tenant's full name for the electronic signature.";
    }
    if (!hasSignatureStroke) {
      next.signatureCanvas = "Draw the tenant's electronic signature in the signature box.";
    }
    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validate();
    setErrors(validationErrors);
    setFormError(null);

    if (Object.keys(validationErrors).length > 0 || !selectedTenant) {
      setFormError("Please complete all required fields, photo categories, and electronic signature.");
      return;
    }

    const signatureDataUrl = canvasRef.current?.toDataURL("image/png") ?? "";
    if (!signatureDataUrl) {
      setFormError("Unable to capture signature image. Please draw signature again.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitTenantInspection({
        existingInspectionId: pendingInspection?.id,
        tenantId: selectedTenant.id,
        propertyId: selectedTenant.placement.propertyId,
        propertyAddress: propertyAddress.trim(),
        tenantName: tenantName.trim(),
        tenantEmail: tenantEmail.trim(),
        tenantPhoneCountryCode: phoneCountryCode,
        tenantPhone: tenantPhone.trim(),
        inspectionDateTime,
        photos,
        maintenanceNotes: maintenanceNotes.trim() || "None",
        signatureName: signatureName.trim(),
        signatureDataUrl,
      });

      if (!result.ok || !result.inspection) {
        setFormError(result.error ?? "Failed to submit tenant inspection.");
        return;
      }

      toast.success(
        result.inspection.persistenceMode === "api"
          ? `Tenant inspection ${result.inspection.reference} completed and saved.`
          : `Tenant inspection ${result.inspection.reference} completed (Session preview)`
      );
      onCompleted?.(result.inspection);
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectClass =
    "flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#1E242E] focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/30";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto p-0">
        {/* Navy & Gold Header */}
        <DialogHeader className="border-b border-[#E5E0D8] bg-[#102541] px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#B8955C]">
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-white">
                {pendingInspection
                  ? `Complete Tenant Inspection (${pendingInspection.reference})`
                  : "Tenant Property Inspection Form"}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-white/75">
                Complete all required property details, mandatory photo checks, inspection date,
                and tenant electronic signature.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Hidden shared replace file input */}
        <input
          ref={replaceInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label="Replace inspection photo"
          onChange={(e) => {
            void handleReplacePhoto(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />

        <form onSubmit={handleSubmit} noValidate className="space-y-6 px-6 py-5">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {/* Linked Tenant Record Selector (prevents duplicate tenants/properties) */}
          <div className="rounded-xl border border-[#E5E0D8] bg-[#FAF8F4] p-4 space-y-2">
            <Label
              htmlFor="ti-linked-tenant"
              className="text-xs font-bold uppercase tracking-wide text-[#102541]"
            >
              Linked Tenant &amp; Property Record <span className="text-red-600">*</span>
            </Label>
            <select
              id="ti-linked-tenant"
              value={selectedTenantId}
              disabled={Boolean(pendingInspection)}
              onChange={(e) => handleSelectTenant(e.target.value)}
              className={cn(selectClass, pendingInspection && "bg-[#F3F4F6] text-[#6B7280]")}
            >
              <option value="">Select tenant record…</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.profile.fullName} ({t.tenantCode}) — {t.placement.unitName},{" "}
                  {t.placement.propertyName}
                </option>
              ))}
            </select>
            {errors.tenantId && <p className="text-xs text-red-600">{errors.tenantId}</p>}
          </div>

          {/* ── SECTION 1: Property and Tenant ──────────────────────────────── */}
          <section className="space-y-4 rounded-xl border border-[#E5E0D8] bg-white p-5">
            <div className="border-b border-[#EEF0F4] pb-2.5">
              <h3 className="text-sm font-bold text-[#102541]">
                Section 1 – Property and Tenant
              </h3>
              <p className="text-xs text-[#6B7280]">
                Confirm or complete the property address and tenant contact details.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="ti-property-address" className="text-xs font-semibold text-[#1E242E]">
                  1. Property Address <span className="text-red-600">*</span>
                </Label>
                <span className="text-[11px] text-[#64748B] tabular-nums">
                  {propertyAddress.length}/255
                </span>
              </div>
              <Input
                id="ti-property-address"
                maxLength={255}
                placeholder="Full address including flat/unit number and postcode"
                value={propertyAddress}
                onChange={(e) => {
                  setPropertyAddress(e.target.value);
                  setErrors((prev) => ({ ...prev, propertyAddress: undefined }));
                }}
                aria-invalid={Boolean(errors.propertyAddress)}
              />
              {errors.propertyAddress && (
                <p className="text-xs text-red-600">{errors.propertyAddress}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ti-tenant-name" className="text-xs font-semibold text-[#1E242E]">
                  2. Tenant Name <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="ti-tenant-name"
                  placeholder="Full name"
                  value={tenantName}
                  onChange={(e) => {
                    setTenantName(e.target.value);
                    setErrors((prev) => ({ ...prev, tenantName: undefined }));
                  }}
                  aria-invalid={Boolean(errors.tenantName)}
                />
                {errors.tenantName && (
                  <p className="text-xs text-red-600">{errors.tenantName}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ti-tenant-email" className="text-xs font-semibold text-[#1E242E]">
                  3. Tenant Email <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="ti-tenant-email"
                  type="email"
                  placeholder="tenant@example.co.uk"
                  value={tenantEmail}
                  onChange={(e) => {
                    setTenantEmail(e.target.value);
                    setErrors((prev) => ({ ...prev, tenantEmail: undefined }));
                  }}
                  aria-invalid={Boolean(errors.tenantEmail)}
                />
                {errors.tenantEmail && (
                  <p className="text-xs text-red-600">{errors.tenantEmail}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ti-tenant-phone" className="text-xs font-semibold text-[#1E242E]">
                4. Tenant Phone <span className="font-normal text-[#6B7280]">(Optional)</span>
              </Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  aria-label="Phone country code"
                  value={phoneCountryCode}
                  onChange={(e) => setPhoneCountryCode(e.target.value)}
                  className="h-10 rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#1E242E] sm:w-40 focus:border-[#102541] focus:outline-none"
                >
                  {PHONE_COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <Input
                  id="ti-tenant-phone"
                  type="tel"
                  placeholder="Telephone number"
                  value={tenantPhone}
                  onChange={(e) => setTenantPhone(e.target.value)}
                  className="flex-1"
                />
              </div>
            </div>
          </section>

          {/* ── SECTION 2: Inspection Photos and Attachments ────────────────── */}
          <section className="space-y-4 rounded-xl border border-[#E5E0D8] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#EEF0F4] pb-2.5">
              <div>
                <h3 className="text-sm font-bold text-[#102541]">
                  Section 2 – Inspection Photos and Attachments <span className="text-red-600">*</span>
                </h3>
                <p className="text-xs text-[#6B7280]">
                  5. Attachments — Upload clear photos for all four required categories below.
                </p>
              </div>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                  missingCategories.length === 0
                    ? "border border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]"
                    : "border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                )}
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                {TENANT_INSPECTION_PHOTO_CATEGORIES.length - missingCategories.length} of{" "}
                {TENANT_INSPECTION_PHOTO_CATEGORIES.length} categories complete
              </span>
            </div>

            {missingCategories.length > 0 && (
              <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E]">
                <strong>Still missing required photo categories:</strong>{" "}
                {missingCategories.map((c) => c.shortLabel).join(" · ")}
              </div>
            )}

            {errors.attachments && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {errors.attachments}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {TENANT_INSPECTION_PHOTO_CATEGORIES.map((cat) => {
                const catPhotos = photos.filter((p) => p.category === cat.id);
                const isComplete = catPhotos.length > 0;
                const catErr = photoErrors[cat.id];

                return (
                  <div
                    key={cat.id}
                    className="flex flex-col gap-3 rounded-xl border border-[#E5E0D8] bg-[#FAF8F4]/50 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#102541]">
                          {cat.label} <span className="text-red-600">*</span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6B7280]">{cat.instruction}</p>
                      </div>
                      {isComplete ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#15803D]">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          {catPhotos.length} uploaded
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-semibold text-[#B91C1C]">
                          Missing
                        </span>
                      )}
                    </div>

                    <input
                      ref={(el) => {
                        inputRefs.current[cat.id] = el;
                      }}
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      className="sr-only"
                      aria-label={`Upload photos for ${cat.shortLabel}`}
                      onChange={(e) => {
                        void handleAddPhotos(cat.id, e.target.files);
                        e.target.value = "";
                      }}
                    />

                    {/* Drag & Drop + Browse Zone */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDraggingCat(cat.id);
                      }}
                      onDragLeave={() => setDraggingCat(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDraggingCat(null);
                        void handleAddPhotos(cat.id, e.dataTransfer.files);
                      }}
                      className={cn(
                        "flex flex-col items-center justify-center rounded-lg border border-dashed px-3 py-4 text-center transition-colors",
                        draggingCat === cat.id
                          ? "border-[#102541] bg-[#F4F6F9]"
                          : "border-[#C9C1B4] bg-white hover:bg-[#FAF8F4]"
                      )}
                    >
                      <CloudUpload
                        className="mb-1.5 h-6 w-6 text-[#B8955C]"
                        aria-hidden="true"
                      />
                      <p className="text-[11px] text-[#4B5563]">
                        Drag &amp; drop images here or select files
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => inputRefs.current[cat.id]?.click()}
                        className="mt-2 h-7 border-[#102541]/25 bg-[#FAF8F4] px-3 text-[11px] font-semibold text-[#102541] hover:border-[#B8955C]"
                      >
                        {isComplete ? "Add More Photos" : "Select Photos"}
                      </Button>
                    </div>

                    {catErr && <p className="text-[11px] font-medium text-red-600">{catErr}</p>}

                    {/* Uploaded Photo Previews */}
                    {catPhotos.length > 0 && (
                      <div className="grid grid-cols-2 gap-2">
                        {catPhotos.map((photo) => (
                          <div
                            key={photo.id}
                            className="overflow-hidden rounded-lg border border-[#E5E0D8] bg-white"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={photo.dataUrl}
                              alt={`${cat.shortLabel} — ${photo.fileName}`}
                              className="h-24 w-full object-cover"
                            />
                            <div className="space-y-1 p-2">
                              <p
                                className="truncate text-[11px] font-medium text-[#102541]"
                                title={photo.fileName}
                              >
                                {photo.fileName}
                              </p>
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[10px] text-[#64748B]">{photo.fileSize}</span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    title="Replace photo"
                                    aria-label={`Replace ${photo.fileName}`}
                                    onClick={() => {
                                      setReplaceTargetId(photo.id);
                                      replaceInputRef.current?.click();
                                    }}
                                    className="rounded p-1 text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#102541] cursor-pointer"
                                  >
                                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Remove photo"
                                    aria-label={`Remove ${photo.fileName}`}
                                    onClick={() => handleRemovePhoto(photo.id)}
                                    className="rounded p-1 text-red-600 hover:bg-red-50 cursor-pointer"
                                  >
                                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── SECTION 3: Notes, Inspection Date and Signature ─────────────── */}
          <section className="space-y-4 rounded-xl border border-[#E5E0D8] bg-white p-5">
            <div className="border-b border-[#EEF0F4] pb-2.5">
              <h3 className="text-sm font-bold text-[#102541]">
                Section 3 – Notes, Inspection Date and Signature
              </h3>
              <p className="text-xs text-[#6B7280]">
                Record maintenance issues, confirm the inspection date/time, and sign electronically.
              </p>
            </div>

            {/* 6. Maintenance Issues & Notes */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="ti-maintenance-notes"
                  className="text-xs font-semibold text-[#1E242E]"
                >
                  6. Maintenance Issues &amp; Notes{" "}
                  <span className="font-normal text-[#6B7280]">(Optional)</span>
                </Label>
                <span className="text-[11px] text-[#64748B] tabular-nums">
                  {maintenanceNotes.length}/2,000
                </span>
              </div>
              <Textarea
                id="ti-maintenance-notes"
                rows={3}
                maxLength={2000}
                placeholder='Describe any repairs, damage or other maintenance issues. If there are none, enter "None".'
                value={maintenanceNotes}
                onChange={(e) => {
                  setMaintenanceNotes(e.target.value);
                  setErrors((prev) => ({ ...prev, maintenanceNotes: undefined }));
                }}
              />
              <p className="text-[11px] text-[#6B7280]">
                Describe any repairs, damage or other maintenance issues. If there are none, enter
                &ldquo;None&rdquo;.
              </p>
              {errors.maintenanceNotes && (
                <p className="text-xs text-red-600">{errors.maintenanceNotes}</p>
              )}
            </div>

            {/* 7. Inspection Date & Time */}
            <div className="max-w-sm space-y-1.5">
              <Label htmlFor="ti-inspection-date" className="text-xs font-semibold text-[#1E242E]">
                7. Inspection Date &amp; Time <span className="text-red-600">*</span>
              </Label>
              <Input
                id="ti-inspection-date"
                type="datetime-local"
                value={inspectionDateTime}
                onChange={(e) => {
                  setInspectionDateTime(e.target.value);
                  setErrors((prev) => ({ ...prev, inspectionDateTime: undefined }));
                }}
                aria-invalid={Boolean(errors.inspectionDateTime)}
              />
              {errors.inspectionDateTime && (
                <p className="text-xs text-red-600">{errors.inspectionDateTime}</p>
              )}
            </div>

            {/* 8. Tenant Electronic Signature */}
            <div className="space-y-3 rounded-xl border border-[#E5E0D8] bg-[#FAF8F4]/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-[#102541]">
                    8. Tenant Electronic Signature <span className="text-red-600">*</span>
                  </h4>
                  <p className="text-[11px] text-[#6B7280]">
                    Enter the tenant&apos;s full name and draw their signature in the pad below.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleActivateDrawSignature}
                    className="h-8 border-[#102541]/25 bg-white px-3 text-xs font-semibold text-[#102541] hover:border-[#B8955C]"
                  >
                    <PenTool className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
                    Draw Signature
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleClearSignature}
                    className="h-8 border-[#DCD6CC] bg-white px-3 text-xs text-[#4B5563] hover:text-[#102541]"
                  >
                    <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear Signature
                  </Button>
                </div>
              </div>

              <div className="max-w-md space-y-1.5">
                <Label htmlFor="ti-sig-name" className="text-xs font-semibold text-[#1E242E]">
                  Signer Full Name <span className="text-red-600">*</span>
                </Label>
                <Input
                  id="ti-sig-name"
                  placeholder="Enter tenant full name"
                  value={signatureName}
                  onChange={(e) => {
                    setSignatureName(e.target.value);
                    setErrors((prev) => ({ ...prev, signatureName: undefined }));
                  }}
                  aria-invalid={Boolean(errors.signatureName)}
                />
                {errors.signatureName && (
                  <p className="text-xs text-red-600">{errors.signatureName}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div
                  className={cn(
                    "relative overflow-hidden rounded-lg border-2 bg-white transition-colors",
                    drawActive
                      ? "border-[#102541] ring-2 ring-[#B8955C]/30"
                      : "border-dashed border-[#C9C1B4]"
                  )}
                >
                  <canvas
                    ref={canvasRef}
                    width={640}
                    height={160}
                    tabIndex={0}
                    aria-label="Tenant electronic signature drawing pad"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className="h-36 w-full touch-none cursor-crosshair block"
                  />
                  {!hasSignatureStroke && (
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-[#9CA3AF]">
                      Sign here using mouse or touch
                    </span>
                  )}
                </div>
                {errors.signatureCanvas && (
                  <p className="text-xs text-red-600">{errors.signatureCanvas}</p>
                )}
              </div>
            </div>
          </section>

          {IS_MOCK_MODE && (
            <p className="rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-[11px] text-[#5C5346]">
              <strong>Frontend Session Mode:</strong> Completed inspections, photos, and signatures
              are stored in active session state and exported cleanly to PDF. Permanent backend
              persistence requires the extended tenant-inspection API fields.
            </p>
          )}

          <DialogFooter className="border-t border-[#E5E0D8] pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#102541] text-white hover:bg-[#19355B]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Submitting…
                </>
              ) : (
                <>
                  <ClipboardCheck className="h-4 w-4 text-[#B8955C]" aria-hidden="true" />
                  Submit Completed Inspection
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
