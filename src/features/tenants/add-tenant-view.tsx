"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CheckCircle2,
  ChevronLeft,
  CloudUpload,
  FileText,
  Home,
  Landmark,
  Paperclip,
  PhoneCall,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTenantsStore } from "@/features/tenants/context/tenants-store-context";
import {
  COUNCIL_AUTHORITIES,
  PROPERTY_UNIT_CATALOG,
  TENANT_RELATIONSHIPS,
  type RightToRentStatus,
  type TenantBookingType,
  type TenantDocumentCategory,
  type TenantRentFrequency,
} from "@/features/tenants/data/tenants-module-data";
import { cn } from "@/lib/utils";

const addTenantSchema = z
  .object({
    title: z.string().min(1, "Select a title"),
    firstName: z.string().trim().min(1, "First name is required"),
    lastName: z.string().trim().min(1, "Last name is required"),
    phone: z.string().trim().min(7, "Enter a valid phone number"),
    email: z.string().trim().email("Enter a valid email address"),
    dateOfBirth: z.string().min(1, "Date of birth is required"),
    emergencyName: z.string().trim().min(1, "Emergency contact name is required"),
    emergencyPhone: z.string().trim().min(7, "Emergency contact phone is required"),
    emergencyRelationship: z.string().min(1, "Select a relationship"),
    tenantType: z.enum(["Private", "Council"]),
    propertyId: z.string().min(1, "Select a property"),
    unitName: z.string().min(1, "Select a unit / room"),
    moveInDate: z.string().min(1, "Move-in date is required"),
    leaseEndDate: z.string().min(1, "Lease end date is required"),
    monthlyRent: z.string().min(1, "Enter rent amount"),
    rentFrequency: z.enum(["Monthly", "Weekly", "Quarterly"]),
    depositAmount: z.string().optional(),
    depositSchemeRef: z.string().optional(),
    guarantor: z.enum(["Yes", "No"]),
    rightToRent: z.enum(["Verified", "Pending", "Expired", "Not Required"]),
    councilAuthority: z.string().optional(),
    councilCaseRef: z.string().optional(),
    housingOfficerName: z.string().optional(),
    housingOfficerPhone: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const rentVal = Number(data.monthlyRent);
    if (Number.isNaN(rentVal) || rentVal <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["monthlyRent"],
        message: "Rent must be greater than £0",
      });
    }
    if (data.moveInDate && data.leaseEndDate && data.leaseEndDate <= data.moveInDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["leaseEndDate"],
        message: "Lease end date must be after move-in date",
      });
    }
    if (data.tenantType === "Council" && !data.councilAuthority?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["councilAuthority"],
        message: "Select a council authority",
      });
    }
  });

type AddTenantFormValues = z.infer<typeof addTenantSchema>;

interface StagedUploadFile {
  id: string;
  name: string;
  fileSize: string;
  category: TenantDocumentCategory;
  progress: number;
}

const ACCEPTED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AddTenantView() {
  const router = useRouter();
  const { addTenant } = useTenantsStore();

  const [idDocs, setIdDocs] = useState<StagedUploadFile[]>([]);
  const [tenancyDocs, setTenancyDocs] = useState<StagedUploadFile[]>([]);
  const [uploadErrorId, setUploadErrorId] = useState<string | null>(null);
  const [uploadErrorTenancy, setUploadErrorTenancy] = useState<string | null>(null);
  const uploadSeqRef = useRef(0);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    trigger,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm<AddTenantFormValues>({
    resolver: zodResolver(addTenantSchema),
    defaultValues: {
      title: "Mr",
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      dateOfBirth: "1990-04-15",
      emergencyName: "",
      emergencyPhone: "",
      emergencyRelationship: "",
      tenantType: "Private",
      propertyId: "",
      unitName: "",
      moveInDate: "",
      leaseEndDate: "",
      monthlyRent: "",
      rentFrequency: "Monthly",
      depositAmount: "",
      depositSchemeRef: "",
      guarantor: "No",
      rightToRent: "Verified",
      councilAuthority: "",
      councilCaseRef: "",
      housingOfficerName: "",
      housingOfficerPhone: "",
    },
  });

  const tenantType = useWatch({ control, name: "tenantType" }) ?? "Private";
  const selectedPropertyId = useWatch({ control, name: "propertyId" }) ?? "";

  const availableUnits = useMemo(() => {
    const found = PROPERTY_UNIT_CATALOG.find((p) => p.propertyId === selectedPropertyId);
    return found ? found.units : [];
  }, [selectedPropertyId]);

  const handlePropertyChange = (nextPropertyId: string) => {
    setValue("propertyId", nextPropertyId, { shouldValidate: true });
    setValue("unitName", "", { shouldValidate: false });
  };

  const handleTenantTypeSwitch = (nextType: TenantBookingType) => {
    setValue("tenantType", nextType, { shouldValidate: true });
  };

  const handleValidatePersonalSection = async () => {
    const valid = await trigger([
      "title",
      "firstName",
      "lastName",
      "phone",
      "email",
      "dateOfBirth",
    ]);
    if (valid) {
      toast.success("Personal information saved to draft");
    }
  };

  const handleResetPersonalSection = () => {
    resetField("title");
    resetField("firstName");
    resetField("lastName");
    resetField("phone");
    resetField("email");
    resetField("dateOfBirth");
    toast.info("Personal information cleared");
  };

  const handleValidateTenancySection = async () => {
    const fields: (keyof AddTenantFormValues)[] =
      tenantType === "Private"
        ? ["monthlyRent", "rentFrequency", "depositAmount", "depositSchemeRef", "guarantor", "rightToRent"]
        : ["councilAuthority", "councilCaseRef", "monthlyRent", "rentFrequency", "rightToRent"];
    const valid = await trigger(fields);
    if (valid) {
      toast.success("Tenancy details saved to draft");
    }
  };

  const handleResetTenancySection = () => {
    resetField("monthlyRent");
    resetField("rentFrequency");
    resetField("depositAmount");
    resetField("depositSchemeRef");
    resetField("guarantor");
    resetField("rightToRent");
    resetField("councilAuthority");
    resetField("councilCaseRef");
    resetField("housingOfficerName");
    resetField("housingOfficerPhone");
    toast.info("Tenancy details cleared");
  };

  const stageFiles = (
    files: FileList | null,
    target: "id" | "tenancy"
  ) => {
    if (!files || files.length === 0) return;
    const setErr = target === "id" ? setUploadErrorId : setUploadErrorTenancy;
    const setList = target === "id" ? setIdDocs : setTenancyDocs;
    const category: TenantDocumentCategory =
      target === "id" ? "ID & Supporting" : "Tenancy";
    setErr(null);

    const accepted: StagedUploadFile[] = [];
    for (const file of Array.from(files)) {
      const lower = file.name.toLowerCase();
      const hasValidExt = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
      if (!hasValidExt) {
        setErr(`Unsupported file type "${file.name}". Please upload PDF, JPG, or PNG.`);
        continue;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        setErr(`"${file.name}" exceeds the 10 MB maximum file size.`);
        continue;
      }
      uploadSeqRef.current += 1;
      accepted.push({
        id: `staged-${target}-${uploadSeqRef.current}`,
        name: file.name,
        fileSize: formatBytes(file.size),
        category,
        progress: 35,
      });
    }

    if (accepted.length === 0) return;
    setList((prev) => [...prev, ...accepted]);

    // Simulate clean upload progress completion
    window.setTimeout(() => {
      setList((prev) =>
        prev.map((item) =>
          accepted.some((a) => a.id === item.id) ? { ...item, progress: 100 } : item
        )
      );
    }, 350);
  };

  const onSubmit = (values: AddTenantFormValues) => {
    const created = addTenant({
      title: values.title,
      firstName: values.firstName,
      lastName: values.lastName,
      phone: values.phone,
      email: values.email,
      dateOfBirth: values.dateOfBirth,
      emergencyName: values.emergencyName,
      emergencyPhone: values.emergencyPhone,
      emergencyRelationship: values.emergencyRelationship,
      tenantType: values.tenantType,
      propertyId: values.propertyId,
      unitName: values.unitName,
      moveInDate: values.moveInDate,
      leaseEndDate: values.leaseEndDate,
      monthlyRent: Number(values.monthlyRent),
      rentFrequency: values.rentFrequency as TenantRentFrequency,
      depositAmount: values.depositAmount ? Number(values.depositAmount) : 0,
      depositSchemeRef: values.depositSchemeRef ?? "",
      guarantor: values.guarantor,
      rightToRent: values.rightToRent as RightToRentStatus,
      councilAuthority: values.councilAuthority,
      councilCaseRef: values.councilCaseRef,
      housingOfficerName: values.housingOfficerName,
      housingOfficerPhone: values.housingOfficerPhone,
      uploadedDocuments: [...idDocs, ...tenancyDocs].map((d) => ({
        name: d.name,
        category: d.category,
        fileSize: d.fileSize,
      })),
    });

    toast.success(
      `Tenant ${created.profile.fullName} (${created.tenantCode}) created (Mock preview)`
    );
    router.push(`/tenants/${created.id}`);
  };

  const fieldInputClass =
    "h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] placeholder:text-[#9CA3AF] focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#102541]/15";

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
        <Link
          href="/tenants"
          className="inline-flex items-center gap-1 text-[#6B7280] transition-colors hover:text-[#102541]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Tenants &amp; Councils
        </Link>
        <span className="text-[#9CA3AF]">/</span>
        <span className="font-semibold text-[#1E242E]">Add Tenant</span>
      </nav>

      {/* Heading */}
      <div>
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#1E242E]">
          Add Tenant
        </h1>
        <p className="mt-0.5 text-sm text-[#6B7280]">
          Create a new tenant record and assign a property and tenancy details.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {/* Card 1: Personal Information */}
        <section className="rounded-xl border border-[#E5E0D8] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2 text-[#1E242E]">
            <User className="h-5 w-5 text-[#252B35]" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Personal Information</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <div className="space-y-1.5 lg:col-span-1">
              <label htmlFor="title" className="block text-xs font-medium text-[#252B35]">
                Title
              </label>
              <select id="title" {...register("title")} className={fieldInputClass}>
                <option value="Mr">Mr</option>
                <option value="Mrs">Mrs</option>
                <option value="Ms">Ms</option>
                <option value="Miss">Miss</option>
                <option value="Dr">Dr</option>
              </select>
            </div>

            <div className="space-y-1.5 lg:col-span-3">
              <label htmlFor="firstName" className="block text-xs font-medium text-[#252B35]">
                First Name
              </label>
              <input
                id="firstName"
                type="text"
                placeholder="Enter first name"
                {...register("firstName")}
                className={fieldInputClass}
              />
              {errors.firstName && (
                <p className="text-xs text-red-600">{errors.firstName.message}</p>
              )}
            </div>

            <div className="space-y-1.5 lg:col-span-3">
              <label htmlFor="lastName" className="block text-xs font-medium text-[#252B35]">
                Last Name
              </label>
              <input
                id="lastName"
                type="text"
                placeholder="Enter last name"
                {...register("lastName")}
                className={fieldInputClass}
              />
              {errors.lastName && (
                <p className="text-xs text-red-600">{errors.lastName.message}</p>
              )}
            </div>

            <div className="space-y-1.5 lg:col-span-2">
              <label htmlFor="phone" className="block text-xs font-medium text-[#252B35]">
                Phone
              </label>
              <input
                id="phone"
                type="tel"
                placeholder="Enter phone number"
                {...register("phone")}
                className={fieldInputClass}
              />
              {errors.phone && (
                <p className="text-xs text-red-600">{errors.phone.message}</p>
              )}
            </div>

            <div className="space-y-1.5 lg:col-span-3">
              <label htmlFor="email" className="block text-xs font-medium text-[#252B35]">
                Email
              </label>
              <input
                id="email"
                type="email"
                placeholder="Enter email address"
                {...register("email")}
                className={fieldInputClass}
              />
              {errors.email && (
                <p className="text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="w-full space-y-1.5 sm:max-w-[240px]">
              <label htmlFor="dateOfBirth" className="block text-xs font-medium text-[#252B35]">
                Date of Birth
              </label>
              <input
                id="dateOfBirth"
                type="date"
                {...register("dateOfBirth")}
                className={fieldInputClass}
              />
              {errors.dateOfBirth && (
                <p className="text-xs text-red-600">{errors.dateOfBirth.message}</p>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={handleResetPersonalSection}
                className="h-9 rounded-lg border-[#DCD6CC] px-4 text-xs font-medium text-[#252B35]"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleValidatePersonalSection}
                className="h-9 rounded-lg bg-[#102541] px-4 text-xs font-medium text-white hover:bg-[#19355B]"
              >
                Save
              </Button>
            </div>
          </div>
        </section>

        {/* Row 2: Emergency Contact + Tenancy & Assignment */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Emergency Contact */}
          <section className="rounded-xl border border-[#E5E0D8] bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center gap-2 text-[#1E242E]">
              <PhoneCall className="h-5 w-5 text-[#252B35]" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Emergency Contact</h2>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="emergencyName" className="block text-xs font-medium text-[#252B35]">
                  Contact Name
                </label>
                <input
                  id="emergencyName"
                  type="text"
                  placeholder="Enter contact name"
                  {...register("emergencyName")}
                  className={fieldInputClass}
                />
                {errors.emergencyName && (
                  <p className="text-xs text-red-600">{errors.emergencyName.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="emergencyPhone"
                    className="block text-xs font-medium text-[#252B35]"
                  >
                    Phone
                  </label>
                  <input
                    id="emergencyPhone"
                    type="tel"
                    placeholder="Enter phone number"
                    {...register("emergencyPhone")}
                    className={fieldInputClass}
                  />
                  {errors.emergencyPhone && (
                    <p className="text-xs text-red-600">{errors.emergencyPhone.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="emergencyRelationship"
                    className="block text-xs font-medium text-[#252B35]"
                  >
                    Relationship
                  </label>
                  <select
                    id="emergencyRelationship"
                    {...register("emergencyRelationship")}
                    className={fieldInputClass}
                  >
                    <option value="">Select relationship</option>
                    {TENANT_RELATIONSHIPS.map((rel) => (
                      <option key={rel} value={rel}>
                        {rel}
                      </option>
                    ))}
                  </select>
                  {errors.emergencyRelationship && (
                    <p className="text-xs text-red-600">
                      {errors.emergencyRelationship.message}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Tenancy & Assignment */}
          <section className="rounded-xl border border-[#E5E0D8] bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center gap-2 text-[#1E242E]">
              <Home className="h-5 w-5 text-[#252B35]" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Tenancy &amp; Assignment</h2>
            </div>

            <div className="space-y-4">
              {/* Private / Council Segmented Toggle */}
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-medium text-[#252B35]">Tenant Type:</span>
                <div
                  role="radiogroup"
                  aria-label="Tenant booking type"
                  className="inline-flex items-center gap-2"
                >
                  {(["Private", "Council"] as const).map((option) => {
                    const selected = tenantType === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => handleTenantTypeSwitch(option)}
                        className={cn(
                          "rounded-md border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                          selected
                            ? "border-[#B8955C] bg-[#B8955C] text-white"
                            : "border-[#DCD6CC] bg-white text-[#252B35] hover:bg-[#FAF8F4]"
                        )}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="propertyId" className="block text-xs font-medium text-[#252B35]">
                    Property
                  </label>
                  <select
                    id="propertyId"
                    value={selectedPropertyId}
                    onChange={(e) => handlePropertyChange(e.target.value)}
                    className={fieldInputClass}
                  >
                    <option value="">Select property</option>
                    {PROPERTY_UNIT_CATALOG.map((prop) => (
                      <option key={prop.propertyId} value={prop.propertyId}>
                        {prop.propertyName} ({prop.branch})
                      </option>
                    ))}
                  </select>
                  {errors.propertyId && (
                    <p className="text-xs text-red-600">{errors.propertyId.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="unitName" className="block text-xs font-medium text-[#252B35]">
                    Unit / Room
                  </label>
                  <select
                    id="unitName"
                    {...register("unitName")}
                    disabled={!selectedPropertyId}
                    className={cn(
                      fieldInputClass,
                      !selectedPropertyId && "bg-[#F8F9FA] text-[#9CA3AF] cursor-not-allowed"
                    )}
                  >
                    <option value="">
                      {selectedPropertyId ? "Select unit / room" : "Select property first"}
                    </option>
                    {availableUnits.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                  {errors.unitName && (
                    <p className="text-xs text-red-600">{errors.unitName.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="moveInDate" className="block text-xs font-medium text-[#252B35]">
                    Move-in Date
                  </label>
                  <input
                    id="moveInDate"
                    type="date"
                    {...register("moveInDate")}
                    className={fieldInputClass}
                  />
                  {errors.moveInDate && (
                    <p className="text-xs text-red-600">{errors.moveInDate.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="leaseEndDate" className="block text-xs font-medium text-[#252B35]">
                    Lease End Date
                  </label>
                  <input
                    id="leaseEndDate"
                    type="date"
                    {...register("leaseEndDate")}
                    className={fieldInputClass}
                  />
                  {errors.leaseEndDate && (
                    <p className="text-xs text-red-600">{errors.leaseEndDate.message}</p>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Card 3: Conditional Tenancy Details */}
        <section className="rounded-xl border border-[#E5E0D8] bg-white p-5 shadow-xs">
          <div className="mb-3.5 flex items-center gap-2 text-[#1E242E]">
            <FileText className="h-5 w-5 text-[#252B35]" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Tenancy Details</h2>
          </div>

          <div className="mb-4 flex items-center gap-2.5 rounded-lg bg-[#F4F6F9] px-4 py-2.5 text-[#1E242E]">
            <Landmark className="h-4 w-4 text-[#102541]" aria-hidden="true" />
            <h3 className="text-sm font-semibold">
              {tenantType === "Private"
                ? "Private Tenancy Details"
                : "Council Placement Details"}
            </h3>
          </div>

          {tenantType === "Private" ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="monthlyRent"
                    className="block text-xs font-medium text-[#252B35]"
                  >
                    Monthly Rent
                  </label>
                  <input
                    id="monthlyRent"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Enter amount (£)"
                    {...register("monthlyRent")}
                    className={fieldInputClass}
                  />
                  {errors.monthlyRent && (
                    <p className="text-xs text-red-600">{errors.monthlyRent.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="rentFrequency"
                    className="block text-xs font-medium text-[#252B35]"
                  >
                    Rent Frequency
                  </label>
                  <select
                    id="rentFrequency"
                    {...register("rentFrequency")}
                    className={fieldInputClass}
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Quarterly">Quarterly</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="depositAmount"
                    className="block text-xs font-medium text-[#252B35]"
                  >
                    Deposit Amount
                  </label>
                  <input
                    id="depositAmount"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Enter amount (£)"
                    {...register("depositAmount")}
                    className={fieldInputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="depositSchemeRef"
                    className="block text-xs font-medium text-[#252B35]"
                  >
                    Deposit Scheme Reference
                  </label>
                  <input
                    id="depositSchemeRef"
                    type="text"
                    placeholder="Enter DPS / TDS reference"
                    {...register("depositSchemeRef")}
                    className={fieldInputClass}
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:max-w-md w-full">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="guarantor"
                      className="block text-xs font-medium text-[#252B35]"
                    >
                      Guarantor
                    </label>
                    <select id="guarantor" {...register("guarantor")} className={fieldInputClass}>
                      <option value="No">No</option>
                      <option value="Yes">Yes</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="rightToRent"
                      className="block text-xs font-medium text-[#252B35]"
                    >
                      Right-to-Rent Check
                    </label>
                    <select
                      id="rightToRent"
                      {...register("rightToRent")}
                      className={fieldInputClass}
                    >
                      <option value="Verified">Verified</option>
                      <option value="Pending">Pending</option>
                      <option value="Expired">Expired</option>
                      <option value="Not Required">Not Required</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResetTenancySection}
                    className="h-9 rounded-lg border-[#DCD6CC] px-4 text-xs font-medium text-[#252B35]"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleValidateTenancySection}
                    className="h-9 rounded-lg bg-[#102541] px-4 text-xs font-medium text-white hover:bg-[#19355B]"
                  >
                    Save
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="councilAuthority"
                    className="block text-xs font-medium text-[#252B35]"
                  >
                    Council Authority
                  </label>
                  <select
                    id="councilAuthority"
                    {...register("councilAuthority")}
                    className={fieldInputClass}
                  >
                    <option value="">Select council authority</option>
                    {COUNCIL_AUTHORITIES.map((authority) => (
                      <option key={authority} value={authority}>
                        {authority}
                      </option>
                    ))}
                  </select>
                  {errors.councilAuthority && (
                    <p className="text-xs text-red-600">{errors.councilAuthority.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="councilCaseRef"
                    className="block text-xs font-medium text-[#252B35]"
                  >
                    Placement / Case Reference
                  </label>
                  <input
                    id="councilCaseRef"
                    type="text"
                    placeholder="e.g. LBBD-2026-4410"
                    {...register("councilCaseRef")}
                    className={fieldInputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="monthlyRentCouncil"
                    className="block text-xs font-medium text-[#252B35]"
                  >
                    Monthly Placement Rate (£)
                  </label>
                  <input
                    id="monthlyRentCouncil"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Enter amount (£)"
                    {...register("monthlyRent")}
                    className={fieldInputClass}
                  />
                  {errors.monthlyRent && (
                    <p className="text-xs text-red-600">{errors.monthlyRent.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="rentFrequencyCouncil"
                    className="block text-xs font-medium text-[#252B35]"
                  >
                    Payment Frequency
                  </label>
                  <select
                    id="rentFrequencyCouncil"
                    {...register("rentFrequency")}
                    className={fieldInputClass}
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Quarterly">Quarterly</option>
                  </select>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:max-w-2xl w-full">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="housingOfficerName"
                      className="block text-xs font-medium text-[#252B35]"
                    >
                      Housing Officer
                    </label>
                    <input
                      id="housingOfficerName"
                      type="text"
                      placeholder="Officer full name"
                      {...register("housingOfficerName")}
                      className={fieldInputClass}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="housingOfficerPhone"
                      className="block text-xs font-medium text-[#252B35]"
                    >
                      Officer Contact
                    </label>
                    <input
                      id="housingOfficerPhone"
                      type="tel"
                      placeholder="Enter phone number"
                      {...register("housingOfficerPhone")}
                      className={fieldInputClass}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="rightToRentCouncil"
                      className="block text-xs font-medium text-[#252B35]"
                    >
                      Right-to-Rent Check
                    </label>
                    <select
                      id="rightToRentCouncil"
                      {...register("rightToRent")}
                      className={fieldInputClass}
                    >
                      <option value="Verified">Verified</option>
                      <option value="Pending">Pending</option>
                      <option value="Not Required">Not Required</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResetTenancySection}
                    className="h-9 rounded-lg border-[#DCD6CC] px-4 text-xs font-medium text-[#252B35]"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleValidateTenancySection}
                    className="h-9 rounded-lg bg-[#102541] px-4 text-xs font-medium text-white hover:bg-[#19355B]"
                  >
                    Save
                  </Button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Card 4: Documents */}
        <section className="rounded-xl border border-[#E5E0D8] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2 text-[#1E242E]">
            <Paperclip className="h-5 w-5 text-[#252B35]" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Documents</h2>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:divide-x lg:divide-[#E5E0D8]">
            <DocumentDropZone
              title="ID / Supporting Documents"
              inputId="upload-id-docs"
              files={idDocs}
              error={uploadErrorId}
              onFilesSelected={(files) => stageFiles(files, "id")}
              onRemove={(id) => setIdDocs((prev) => prev.filter((f) => f.id !== id))}
            />

            <div className="lg:pl-6">
              <DocumentDropZone
                title="Tenancy Documents"
                inputId="upload-tenancy-docs"
                files={tenancyDocs}
                error={uploadErrorTenancy}
                onFilesSelected={(files) => stageFiles(files, "tenancy")}
                onRemove={(id) =>
                  setTenancyDocs((prev) => prev.filter((f) => f.id !== id))
                }
              />
            </div>
          </div>
        </section>

        {/* Form Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/tenants")}
            className="h-10 rounded-lg border-[#DCD6CC] bg-white px-5 text-sm font-medium text-[#252B35] hover:bg-[#FAF8F4]"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-10 rounded-lg bg-[#102541] px-5 text-sm font-medium text-white hover:bg-[#19355B]"
          >
            {isSubmitting ? "Saving..." : "Save Tenant"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function DocumentDropZone({
  title,
  inputId,
  files,
  error,
  onFilesSelected,
  onRemove,
}: {
  title: string;
  inputId: string;
  files: StagedUploadFile[];
  error: string | null;
  onFilesSelected: (files: FileList | null) => void;
  onRemove: (id: string) => void;
}) {
  const [dragging, setDragging] = useState(false);

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-[#1E242E]">{title}</h3>

      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          onFilesSelected(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center transition-colors cursor-pointer",
          dragging
            ? "border-[#102541] bg-[#F4F6F9]"
            : "border-[#C9C1B4] bg-white hover:bg-[#FAF8F4]"
        )}
      >
        <input
          id={inputId}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => {
            onFilesSelected(e.target.files);
            e.target.value = "";
          }}
          className="sr-only"
        />
        <div className="flex items-center gap-3">
          <CloudUpload className="h-6 w-6 text-[#1E242E]" aria-hidden="true" />
          <div className="text-left">
            <p className="text-sm font-semibold text-[#1E242E]">
              Drag &amp; Drop Files or <span className="underline">Browse</span>
            </p>
            <p className="text-xs text-[#6B7280]">PDF, JPG or PNG (Max 10 MB)</p>
          </div>
        </div>
      </label>

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}

      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((file) => (
            <li
              key={file.id}
              className="rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <CheckCircle2
                    className={cn(
                      "h-4 w-4 shrink-0",
                      file.progress === 100 ? "text-[#15803D]" : "text-[#B8955C]"
                    )}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-[#1E242E]">{file.name}</span>
                  <span className="shrink-0 text-[#6B7280]">({file.fileSize})</span>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  onClick={() => onRemove(file.id)}
                  className="text-[#6B7280] hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E0D8]">
                <div
                  className="h-full rounded-full bg-[#102541] transition-all duration-300"
                  style={{ width: `${file.progress}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
