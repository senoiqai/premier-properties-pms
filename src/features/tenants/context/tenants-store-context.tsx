"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { API_BASE_URL, apiRequest, IS_MOCK_MODE } from "@/lib/api-client";
import { adminService, propertiesService, tenantsService } from "@/services/api";
import { useAuth } from "@/hooks/use-auth";
import type { Tenant as ApiTenant } from "@/types/entities";
import {
  TENANT_INSPECTION_PHOTO_CATEGORIES,
  formatTenantBranchId,
  type TenantInspectionPhoto,
  type TenantInspectionRecord,
} from "@/features/tenants/lib/tenant-inspections-types";
import {
  INITIAL_TENANTS_DATA,
  PROPERTY_UNIT_CATALOG,
  findTenancyAgreementDocument,
  formatGbpAmount,
  formatUkDateLabel,
  type RightToRentStatus,
  type TenantBookingType,
  type TenantDocumentCategory,
  type TenantDocumentRecord,
  type TenantRecord,
  type TenantRecordStatus,
  type TenantRentFrequency,
} from "@/features/tenants/data/tenants-module-data";

export interface TenancyAgreementUploadInput {
  name: string;
  fileSize: string;
  previewUrl?: string | null;
  file?: File;
}

async function uploadTenancyAgreementToBackend(
  file: File,
  meta: {
    name: string;
    category?: string;
    tenantId: string;
    propertyId?: string | null;
    branchId?: string;
    entityReference: string;
  }
): Promise<{ id?: string; webViewUrl?: string | null } | null> {
  if (IS_MOCK_MODE) return null;
  const form = new FormData();
  form.append("file", file);
  form.append("name", meta.name);
  form.append("category", meta.category ?? "Lease Agreement");
  form.append("entityType", "Tenant");
  if (/^[0-9a-f-]{36}$/i.test(meta.tenantId)) {
    form.append("ownerId", meta.tenantId);
  }
  if (meta.propertyId && /^[0-9a-f-]{36}$/i.test(meta.propertyId)) {
    form.append("propertyId", meta.propertyId);
  }
  if (meta.branchId && /^[0-9a-f-]{36}$/i.test(meta.branchId)) {
    form.append("branchId", meta.branchId);
  }
  form.append("entityReference", meta.entityReference);

  const response = await fetch(`${API_BASE_URL}/files`, {
    method: "POST",
    credentials: "include",
    body: form,
  });
  if (!response.ok) return null;
  const json = (await response.json()) as {
    data?: { id?: string; webViewUrl?: string | null };
    id?: string;
    webViewUrl?: string | null;
  };
  return json.data ?? json;
}

async function deleteTenancyAgreementFromBackend(documentId: string): Promise<void> {
  if (IS_MOCK_MODE) return;
  await fetch(`${API_BASE_URL}/files/${encodeURIComponent(documentId)}`, {
    method: "DELETE",
    credentials: "include",
  }).catch(() => {});
}

export interface CreateTenantPayload {
  title: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  dateOfBirth: string;
  emergencyName: string;
  emergencyPhone: string;
  emergencyRelationship: string;
  tenantType: TenantBookingType;
  propertyId: string;
  unitName: string;
  moveInDate: string;
  leaseEndDate: string;
  monthlyRent: number;
  rentFrequency: TenantRentFrequency;
  depositAmount: number;
  depositSchemeRef: string;
  guarantor: "Yes" | "No";
  rightToRent: RightToRentStatus;
  councilAuthority?: string;
  councilCaseRef?: string;
  housingOfficerName?: string;
  housingOfficerPhone?: string;
  linkedLandlordId?: string;
  linkedLandlordName?: string;
  tenancyAgreement?: TenancyAgreementUploadInput;
  uploadedDocuments?: {
    name: string;
    category: TenantDocumentCategory;
    fileSize: string;
    file?: File;
  }[];
}

export interface UpdateTenantProfilePayload {
  title: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  phone: string;
  email: string;
  emergencyName: string;
  emergencyRelationship: string;
  emergencyPhone: string;
  status: TenantRecordStatus;
}

export interface RenewLeasePayload {
  newMoveInDate: string;
  newLeaseEndDate: string;
  newMonthlyRent: number;
}

export interface RecordNoticePayload {
  noticeDate: string;
  moveOutDate: string;
  reason: string;
}

export interface UploadTenantDocumentPayload {
  name: string;
  category: TenantDocumentCategory;
  access: "Confidential" | "Internal" | "Shared";
  fileSize?: string;
}

export interface SubmitTenantInspectionPayload {
  existingInspectionId?: string;
  tenantId: string;
  propertyId: string;
  propertyAddress: string;
  tenantName: string;
  tenantEmail: string;
  tenantPhoneCountryCode: string;
  tenantPhone: string;
  inspectionDateTime: string;
  photos: TenantInspectionPhoto[];
  maintenanceNotes: string;
  signatureName: string;
  signatureDataUrl: string;
}

interface TenantsStoreContextValue {
  tenants: TenantRecord[];
  tenantInspections: TenantInspectionRecord[];
  getTenantById: (tenantId: string) => TenantRecord | undefined;
  addTenant: (payload: CreateTenantPayload) => TenantRecord;
  updateTenantProfile: (tenantId: string, payload: UpdateTenantProfilePayload) => void;
  sendForESignature: (tenantId: string) => void;
  renewLease: (tenantId: string, payload: RenewLeasePayload) => void;
  recordNotice: (tenantId: string, payload: RecordNoticePayload) => void;
  archiveTenant: (tenantId: string) => void;
  uploadTenantDocument: (tenantId: string, payload: UploadTenantDocumentPayload) => void;
  upsertTenancyAgreement: (tenantId: string, payload: TenancyAgreementUploadInput) => void;
  removeTenancyAgreement: (tenantId: string) => void;
  initiateTenantInspection: (tenantId: string) => TenantInspectionRecord | null;
  submitTenantInspection: (
    payload: SubmitTenantInspectionPayload
  ) => Promise<{ ok: boolean; inspection?: TenantInspectionRecord; error?: string }>;
}

const TenantsStoreContext = createContext<TenantsStoreContextValue | null>(null);

function todayUkLabel(): string {
  const now = new Date();
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${String(now.getDate()).padStart(2, "0")} ${months[now.getMonth()]} ${now.getFullYear()}`;
}

export function TenantsStoreProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [tenants, setTenants] = useState<TenantRecord[]>(INITIAL_TENANTS_DATA);

  useEffect(() => {
    if (IS_MOCK_MODE || !isAuthenticated) return;
    let active = true;
    tenantsService
      .list()
      .then((apiTenants: ApiTenant[]) => {
        if (!active || !apiTenants.length) return;
        setTenants((prev) => {
          const existingCodes = new Set(prev.map((t) => t.tenantCode.toLowerCase()));
          const existingIds = new Set(prev.map((t) => t.id.toLowerCase()));
          const mappedNew: TenantRecord[] = apiTenants
            .filter(
              (at) =>
                !existingIds.has(at.id.toLowerCase()) &&
                !existingCodes.has(at.code.toLowerCase())
            )
            .map((at) => {
              const parts = at.name.trim().split(/\s+/);
              const firstName = parts[0] || at.name;
              const lastName = parts.slice(1).join(" ") || "-";
              const tenantType: TenantBookingType =
                at.type === "Council / Housing" ? "Council" : "Private";
              const rawStatus = String(at.status);
              const normalizedStatus: TenantRecordStatus =
                rawStatus === "Former" || rawStatus === "Archived"
                  ? "Archived"
                  : rawStatus === "Notice Given" ||
                    rawStatus === "Notice Period" ||
                    rawStatus === "Notice"
                  ? "Notice"
                  : "Active";
              return {
                id: at.id,
                tenantCode: at.code,
                status: normalizedStatus,
                profile: {
                  title: "Mr",
                  firstName,
                  lastName,
                  fullName: at.name,
                  dateOfBirth: "—",
                  phone: at.phone,
                  email: at.email,
                  emergencyContact: {
                    name: "Not provided",
                    relationship: "Other",
                    phone: "—",
                  },
                },
                placement: {
                  tenantType,
                  propertyId: at.propertyId || "",
                  propertyName: at.propertyTitle || "Unassigned",
                  postcode: "",
                  unitName: at.unitCode || "Whole Property",
                  branch: (at.branchName?.includes("Essex")
                    ? "Essex"
                    : at.branchName?.includes("Kent")
                    ? "Kent"
                    : "London") as "London" | "Essex" | "Kent",
                  moveInDate: at.moveInDate || "—",
                  leaseEndDate: "—",
                  monthlyRent: at.monthlyRent,
                  rentFrequency: "Monthly",
                  depositAmount: 0,
                  depositSchemeRef: "Pending",
                  currentBalance: at.balance,
                  guarantor: "No",
                  rightToRent: "Verified",
                  leaseId: `L-${at.code}`,
                  agreementDocument: "",
                  agreementDocumentUrl: null,
                  eSignatureStatus: "Not Sent",
                  signedOn: "Pending signature",
                  councilAuthority: at.councilName ?? undefined,
                },
                documents: [],
                tenancyHistory: [],
                recordHistory: [
                  {
                    id: `${at.id}-ev-1`,
                    label: "Synced from PostgreSQL",
                    dateLabel: at.moveInDate || todayUkLabel(),
                    recorded: true,
                  },
                ],
                correspondence: [],
                notes: [],
              };
            });
          return mappedNew.length > 0 ? [...mappedNew, ...prev] : prev;
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isAuthenticated]);
  const [tenantInspections, setTenantInspections] = useState<TenantInspectionRecord[]>(() => {
    // Seed 1 pending inspection linked to an existing active tenant (no fabricated completed submissions)
    const firstActive = INITIAL_TENANTS_DATA.find((t) => t.status === "Active");
    if (!firstActive) return [];
    const fullAddress = `${firstActive.placement.unitName}, ${firstActive.placement.propertyName}, ${firstActive.placement.postcode}`;
    return [
      {
        id: "tins-pending-1",
        reference: "TINS-2026-0001",
        tenantId: firstActive.id,
        tenantCode: firstActive.tenantCode,
        tenantName: firstActive.profile.fullName,
        tenantEmail: firstActive.profile.email,
        tenantPhoneCountryCode: "+44",
        tenantPhone: firstActive.profile.phone,
        propertyId: firstActive.placement.propertyId,
        propertyAddress: fullAddress,
        branchId: formatTenantBranchId(firstActive.placement.branch),
        branchName: firstActive.placement.branch,
        inspectionDateTime: "",
        submittedAt: null,
        status: "Pending",
        photos: [],
        maintenanceNotes: "",
        signatureName: "",
        signatureDataUrl: null,
        persistenceMode: "session_preview",
      },
    ];
  });

  const getTenantById = useCallback(
    (tenantId: string) => {
      const normalized = tenantId.toLowerCase();
      return (
        tenants.find(
          (t) =>
            t.id.toLowerCase() === normalized ||
            t.tenantCode.toLowerCase() === normalized
        ) ?? tenants[0]
      );
    },
    [tenants]
  );

  const addTenant = useCallback(
    (payload: CreateTenantPayload): TenantRecord => {
      const today = todayUkLabel();
      const nextNum = 143 + tenants.length;
      const code = `T-${String(nextNum).padStart(6, "0")}`;
      const id = code.toLowerCase();
      const leaseId = `L-${String(800 + tenants.length).padStart(6, "0")}`;
      const property =
        PROPERTY_UNIT_CATALOG.find((p) => p.propertyId === payload.propertyId) ??
        PROPERTY_UNIT_CATALOG[0];
      const fullName = `${payload.firstName.trim()} ${payload.lastName.trim()}`;
      const moveInLabel = formatUkDateLabel(payload.moveInDate);
      const leaseEndLabel = formatUkDateLabel(payload.leaseEndDate);
      const agreementDoc = payload.tenancyAgreement?.name ?? "";

      const initialDocs: TenantDocumentRecord[] = (payload.uploadedDocuments ?? []).map(
        (doc, idx) => ({
          id: `${id}-doc-upload-${idx + 1}`,
          name: doc.name,
          category: doc.category,
          uploadedDate: today,
          uploadedBy: "Current User",
          access: "Confidential",
          fileSize: doc.fileSize,
        })
      );

      if (payload.tenancyAgreement) {
        initialDocs.unshift({
          id: `${id}-doc-agreement`,
          name: payload.tenancyAgreement.name,
          category: "Tenancy Agreement",
          isTenancyAgreement: true,
          uploadedDate: today,
          uploadedBy: "Current User",
          access: "Confidential",
          fileSize: payload.tenancyAgreement.fileSize,
          previewUrl: payload.tenancyAgreement.previewUrl ?? null,
        });
      }

      if (!IS_MOCK_MODE) {
        void (async () => {
          try {
            const [branches, dbProps] = await Promise.all([
              adminService.listBranches().catch(() => []),
              propertiesService.list().catch(() => []),
            ]);
            const matchedDbProp = dbProps.find(
              (p) => p.id === payload.propertyId || p.code === payload.propertyId
            );
            const resolvedBranchId = matchedDbProp?.branchId ?? branches[0]?.id;
            if (!resolvedBranchId) return;

            const createdInDb = await tenantsService.create({
              name: fullName,
              type: payload.tenantType === "Council" ? "Council / Housing" : "Private",
              councilName: payload.councilAuthority ?? null,
              email: payload.email.trim(),
              phone: payload.phone.trim(),
              propertyId: matchedDbProp?.id ?? "",
              propertyTitle: matchedDbProp?.title ?? property?.propertyName ?? payload.propertyId,
              unitCode: payload.unitName,
              branchId: resolvedBranchId,
              branchName: matchedDbProp?.branchName ?? branches[0]?.name ?? "East London",
              moveInDate: payload.moveInDate || new Date().toISOString().slice(0, 10),
              monthlyRent: payload.monthlyRent,
              balance: 0,
              status: "Active",
            });

            setTenants((prev) =>
              prev.map((t) =>
                t.id === id
                  ? { ...t, id: createdInDb.id, tenantCode: createdInDb.code }
                  : t
              )
            );

            if (payload.tenancyAgreement?.file) {
              await uploadTenancyAgreementToBackend(payload.tenancyAgreement.file, {
                name: payload.tenancyAgreement.name,
                category: "Lease Agreement",
                tenantId: createdInDb.id,
                propertyId: matchedDbProp?.id ?? null,
                branchId: resolvedBranchId,
                entityReference: `${createdInDb.code} — ${fullName}`,
              });
            }

            for (const doc of payload.uploadedDocuments ?? []) {
              if (!doc.file) continue;
              const mappedCat =
                doc.category === "Right to Rent"
                  ? "Right to Rent"
                  : doc.category === "Tenancy Agreement" || doc.category === "Tenancy"
                  ? "Lease Agreement"
                  : "Tenant ID";
              await uploadTenancyAgreementToBackend(doc.file, {
                name: doc.name,
                category: mappedCat,
                tenantId: createdInDb.id,
                propertyId: matchedDbProp?.id ?? null,
                branchId: resolvedBranchId,
                entityReference: `${createdInDb.code} — ${fullName}`,
              });
            }
          } catch (err) {
            console.error("Failed to persist tenant to database:", err);
          }
        })();
      }

      const record: TenantRecord = {
        id,
        tenantCode: code,
        status: "Active",
        profile: {
          title: payload.title,
          firstName: payload.firstName.trim(),
          lastName: payload.lastName.trim(),
          fullName,
          dateOfBirth: formatUkDateLabel(payload.dateOfBirth),
          phone: payload.phone.trim(),
          email: payload.email.trim(),
          emergencyContact: {
            name: payload.emergencyName.trim() || "Not provided",
            relationship: payload.emergencyRelationship || "Other",
            phone: payload.emergencyPhone.trim() || "—",
          },
        },
        placement: {
          tenantType: payload.tenantType,
          propertyId: property.propertyId,
          propertyName: property.propertyName,
          postcode: property.postcode,
          unitName: payload.unitName,
          branch: property.branch,
          moveInDate: moveInLabel,
          leaseEndDate: leaseEndLabel,
          monthlyRent: payload.monthlyRent,
          rentFrequency: payload.rentFrequency,
          depositAmount: payload.tenantType === "Council" ? 0 : payload.depositAmount,
          depositSchemeRef:
            payload.depositSchemeRef.trim() ||
            (payload.tenantType === "Council" ? `COUNCIL-GTE-${nextNum}` : "Pending"),
          currentBalance: 0,
          guarantor: payload.guarantor,
          rightToRent: payload.rightToRent,
          leaseId,
          agreementDocument: agreementDoc,
          agreementDocumentUrl: payload.tenancyAgreement?.previewUrl ?? null,
          eSignatureStatus: "Not Sent",
          signedOn: "Pending signature",
          councilAuthority: payload.councilAuthority,
          councilCaseRef: payload.councilCaseRef,
          housingOfficerName: payload.housingOfficerName,
          housingOfficerPhone: payload.housingOfficerPhone,
          linkedLandlordId: payload.linkedLandlordId,
          linkedLandlordName: payload.linkedLandlordName,
        },
        documents: initialDocs,
        tenancyHistory: [
          {
            id: `${id}-hist-1`,
            period: `${moveInLabel} – ${leaseEndLabel}`,
            propertyUnit: `${property.propertyName} / ${payload.unitName}`,
            tenancyType: payload.tenantType,
            rentLabel: `${formatGbpAmount(payload.monthlyRent)} / ${payload.rentFrequency.toLowerCase()}`,
            status: "Current",
            leaseId,
            depositSchemeRef:
              payload.depositSchemeRef.trim() ||
              (payload.tenantType === "Council" ? `COUNCIL-GTE-${nextNum}` : "Pending"),
            notes:
              payload.tenantType === "Council"
                ? `Council placement via ${payload.councilAuthority || "Local Authority"}.`
                : "New Assured Shorthold Tenancy (AST) created.",
          },
        ],
        recordHistory: [
          {
            id: `${id}-ev-1`,
            label: "Tenant record created",
            dateLabel: today,
            recorded: true,
          },
          {
            id: `${id}-ev-2`,
            label: "Tenancy agreement signed",
            dateLabel: "Pending",
            recorded: false,
          },
          {
            id: `${id}-ev-3`,
            label: "Rent details updated",
            dateLabel: today,
            recorded: true,
          },
          {
            id: `${id}-ev-4`,
            label: "Notice / Move-Out recorded",
            dateLabel: "No record",
            recorded: false,
          },
        ],
      };

      setTenants((prev) => [record, ...prev]);
      return record;
    },
    [tenants.length]
  );

  const updateTenantProfile = useCallback(
    (tenantId: string, payload: UpdateTenantProfilePayload) => {
      const today = todayUkLabel();
      setTenants((prev) =>
        prev.map((tenant) => {
          if (tenant.id !== tenantId) return tenant;
          const fullName = `${payload.firstName.trim()} ${payload.lastName.trim()}`;
          return {
            ...tenant,
            status: payload.status,
            profile: {
              ...tenant.profile,
              title: payload.title,
              firstName: payload.firstName.trim(),
              lastName: payload.lastName.trim(),
              fullName,
              dateOfBirth: formatUkDateLabel(payload.dateOfBirth),
              phone: payload.phone.trim(),
              email: payload.email.trim(),
              emergencyContact: {
                name: payload.emergencyName.trim(),
                relationship: payload.emergencyRelationship,
                phone: payload.emergencyPhone.trim(),
              },
            },
            recordHistory: [
              ...tenant.recordHistory.slice(0, -1),
              {
                id: `${tenant.id}-ev-edit-${tenant.recordHistory.length + 1}`,
                label: "Tenant profile updated",
                dateLabel: today,
                recorded: true,
              },
              tenant.recordHistory[tenant.recordHistory.length - 1],
            ],
          };
        })
      );
    },
    []
  );

  const sendForESignature = useCallback((tenantId: string) => {
    const today = todayUkLabel();
    setTenants((prev) =>
      prev.map((tenant) => {
        if (tenant.id !== tenantId) return tenant;
        return {
          ...tenant,
          placement: {
            ...tenant.placement,
            eSignatureStatus: "Sent / Pending",
          },
          recordHistory: [
            ...tenant.recordHistory.slice(0, -1),
            {
              id: `${tenant.id}-ev-esig-${tenant.recordHistory.length + 1}`,
              label: "Lease sent for e-signature",
              dateLabel: today,
              recorded: true,
            },
            tenant.recordHistory[tenant.recordHistory.length - 1],
          ],
        };
      })
    );
  }, []);

  const renewLease = useCallback((tenantId: string, payload: RenewLeasePayload) => {
    const today = todayUkLabel();
    const startLabel = formatUkDateLabel(payload.newMoveInDate);
    const endLabel = formatUkDateLabel(payload.newLeaseEndDate);

    setTenants((prev) =>
      prev.map((tenant) => {
        if (tenant.id !== tenantId) return tenant;
        const newLeaseId = `${tenant.placement.leaseId}-R`;
        const archivedHistory = tenant.tenancyHistory.map((h) =>
          h.status === "Current" ? { ...h, status: "Ended" as const } : h
        );
        return {
          ...tenant,
          status: "Active",
          placement: {
            ...tenant.placement,
            moveInDate: startLabel,
            leaseEndDate: endLabel,
            monthlyRent: payload.newMonthlyRent,
            leaseId: newLeaseId,
            eSignatureStatus: "Sent / Pending",
          },
          tenancyHistory: [
            {
              id: `${tenant.id}-hist-${tenant.tenancyHistory.length + 1}`,
              period: `${startLabel} – ${endLabel}`,
              propertyUnit: `${tenant.placement.propertyName} / ${tenant.placement.unitName}`,
              tenancyType: tenant.placement.tenantType,
              rentLabel: `${formatGbpAmount(payload.newMonthlyRent)} / month`,
              status: "Current",
              leaseId: newLeaseId,
              depositSchemeRef: tenant.placement.depositSchemeRef,
              notes: "Lease renewed for a new fixed term.",
            },
            ...archivedHistory,
          ],
          recordHistory: [
            ...tenant.recordHistory.slice(0, -1),
            {
              id: `${tenant.id}-ev-renew-${tenant.recordHistory.length + 1}`,
              label: `Lease renewed until ${endLabel}`,
              dateLabel: today,
              recorded: true,
            },
            tenant.recordHistory[tenant.recordHistory.length - 1],
          ],
        };
      })
    );
  }, []);

  const recordNotice = useCallback((tenantId: string, payload: RecordNoticePayload) => {
    const noticeLabel = formatUkDateLabel(payload.noticeDate);
    const moveOutLabel = formatUkDateLabel(payload.moveOutDate);

    setTenants((prev) =>
      prev.map((tenant) => {
        if (tenant.id !== tenantId) return tenant;
        const updatedHistory = tenant.recordHistory.map((ev) =>
          ev.label === "Notice / Move-Out recorded"
            ? {
                ...ev,
                dateLabel: `${noticeLabel} (Move-out: ${moveOutLabel})`,
                recorded: true,
              }
            : ev
        );
        return {
          ...tenant,
          status: "Notice",
          placement: {
            ...tenant.placement,
            noticeDate: noticeLabel,
            moveOutDate: moveOutLabel,
            noticeReason: payload.reason.trim(),
          },
          recordHistory: updatedHistory,
        };
      })
    );
  }, []);

  const archiveTenant = useCallback((tenantId: string) => {
    const today = todayUkLabel();
    setTenants((prev) =>
      prev.map((tenant) => {
        if (tenant.id !== tenantId) return tenant;
        return {
          ...tenant,
          status: "Archived",
          tenancyHistory: tenant.tenancyHistory.map((h) => ({
            ...h,
            status: "Ended",
          })),
          recordHistory: tenant.recordHistory.map((ev) =>
            ev.label === "Notice / Move-Out recorded" && !ev.recorded
              ? { ...ev, dateLabel: today, recorded: true }
              : ev
          ),
        };
      })
    );
  }, []);

  const uploadTenantDocument = useCallback(
    (tenantId: string, payload: UploadTenantDocumentPayload) => {
      const today = todayUkLabel();
      setTenants((prev) =>
        prev.map((tenant) => {
          if (tenant.id !== tenantId) return tenant;
          const newDoc: TenantDocumentRecord = {
            id: `${tenant.id}-doc-${tenant.documents.length + 1}`,
            name: payload.name,
            category: payload.category,
            uploadedDate: today,
            uploadedBy: "John Doe",
            access: payload.access,
            fileSize: payload.fileSize ?? "850 KB",
          };
          return {
            ...tenant,
            documents: [newDoc, ...tenant.documents],
          };
        })
      );
    },
    []
  );

  const upsertTenancyAgreement = useCallback(
    (tenantId: string, payload: TenancyAgreementUploadInput) => {
      const today = todayUkLabel();
      setTenants((prev) =>
        prev.map((tenant) => {
          if (tenant.id !== tenantId) return tenant;
          const existing = findTenancyAgreementDocument(tenant);
          if (!IS_MOCK_MODE && payload.file) {
            void uploadTenancyAgreementToBackend(payload.file, {
              name: payload.name,
              tenantId: tenant.id,
              propertyId: tenant.placement.propertyId,
              entityReference: `${tenant.tenantCode} — ${tenant.profile.fullName}`,
            });
            if (existing) {
              void deleteTenancyAgreementFromBackend(existing.id);
            }
          }
          const remainingDocs = tenant.documents.filter((d) =>
            existing ? d.id !== existing.id : !d.isTenancyAgreement
          );
          const nextAgreementDoc: TenantDocumentRecord = {
            id: `${tenant.id}-doc-agreement-${Date.now()}`,
            name: payload.name,
            category: "Tenancy Agreement",
            isTenancyAgreement: true,
            uploadedDate: today,
            uploadedBy: "Current User",
            access: "Confidential",
            fileSize: payload.fileSize,
            previewUrl: payload.previewUrl ?? null,
          };
          return {
            ...tenant,
            placement: {
              ...tenant.placement,
              agreementDocument: payload.name,
              agreementDocumentUrl: payload.previewUrl ?? null,
            },
            documents: [nextAgreementDoc, ...remainingDocs],
          };
        })
      );
    },
    []
  );

  const removeTenancyAgreement = useCallback((tenantId: string) => {
    setTenants((prev) =>
      prev.map((tenant) => {
        if (tenant.id !== tenantId) return tenant;
        const existing = findTenancyAgreementDocument(tenant);
        if (existing && !IS_MOCK_MODE) {
          void deleteTenancyAgreementFromBackend(existing.id);
        }
        return {
          ...tenant,
          placement: {
            ...tenant.placement,
            agreementDocument: "",
            agreementDocumentUrl: null,
          },
          documents: existing
            ? tenant.documents.filter((d) => d.id !== existing.id)
            : tenant.documents,
        };
      })
    );
  }, []);

  const initiateTenantInspection = useCallback(
    (tenantId: string): TenantInspectionRecord | null => {
      const tenant = tenants.find((t) => t.id === tenantId);
      if (!tenant) return null;
      const seq = tenantInspections.length + 1;
      const reference = `TINS-${new Date().getFullYear()}-${String(seq).padStart(4, "0")}`;
      const fullAddress = `${tenant.placement.unitName}, ${tenant.placement.propertyName}, ${tenant.placement.postcode}`;
      const record: TenantInspectionRecord = {
        id: `tins-${Date.now()}-${seq}`,
        reference,
        tenantId: tenant.id,
        tenantCode: tenant.tenantCode,
        tenantName: tenant.profile.fullName,
        tenantEmail: tenant.profile.email,
        tenantPhoneCountryCode: "+44",
        tenantPhone: tenant.profile.phone,
        propertyId: tenant.placement.propertyId,
        propertyAddress: fullAddress,
        branchId: formatTenantBranchId(tenant.placement.branch),
        branchName: tenant.placement.branch,
        inspectionDateTime: "",
        submittedAt: null,
        status: "Pending",
        photos: [],
        maintenanceNotes: "",
        signatureName: "",
        signatureDataUrl: null,
        persistenceMode: "session_preview",
      };
      setTenantInspections((prev) => [record, ...prev]);
      return record;
    },
    [tenants, tenantInspections.length]
  );

  const submitTenantInspection = useCallback(
    async (
      payload: SubmitTenantInspectionPayload
    ): Promise<{ ok: boolean; inspection?: TenantInspectionRecord; error?: string }> => {
      const tenant = tenants.find((t) => t.id === payload.tenantId);
      if (!tenant) {
        return { ok: false, error: "Selected tenant record could not be found." };
      }

      const missingCategories = TENANT_INSPECTION_PHOTO_CATEGORIES.filter(
        (cat) => !payload.photos.some((p) => p.category === cat.id)
      );
      if (missingCategories.length > 0) {
        return {
          ok: false,
          error: `Missing required photo categories: ${missingCategories
            .map((c) => c.shortLabel)
            .join(", ")}.`,
        };
      }

      if (!payload.signatureName.trim() || !payload.signatureDataUrl) {
        return {
          ok: false,
          error: "Tenant electronic signature and signer name are required.",
        };
      }

      let persistenceMode: TenantInspectionRecord["persistenceMode"] = "session_preview";
      let persistedId =
        payload.existingInspectionId ??
        `tins-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      if (!IS_MOCK_MODE) {
        try {
          const apiRes = await apiRequest<{ id?: string }>("/inspections", {
            method: "POST",
            body: {
              propertyId: payload.propertyId,
              branchId: formatTenantBranchId(tenant.placement.branch),
              type: "Tenant Self-Inspection",
              inspectorName: payload.tenantName.trim(),
              scheduledDate: payload.inspectionDateTime.slice(0, 10),
              summary: payload.maintenanceNotes.trim() || "None",
            },
          });
          persistenceMode = "api";
          if (apiRes?.id) persistedId = apiRes.id;
        } catch (err) {
          return {
            ok: false,
            error:
              err instanceof Error
                ? err.message
                : "Backend inspection API rejected the submission.",
          };
        }
      }

      const existing = payload.existingInspectionId
        ? tenantInspections.find((i) => i.id === payload.existingInspectionId)
        : undefined;
      const reference =
        existing?.reference ??
        `TINS-${new Date().getFullYear()}-${String(tenantInspections.length + 1).padStart(4, "0")}`;

      const completedRecord: TenantInspectionRecord = {
        id: persistedId,
        reference,
        tenantId: tenant.id,
        tenantCode: tenant.tenantCode,
        tenantName: payload.tenantName.trim(),
        tenantEmail: payload.tenantEmail.trim(),
        tenantPhoneCountryCode: payload.tenantPhoneCountryCode || "+44",
        tenantPhone: payload.tenantPhone.trim(),
        propertyId: payload.propertyId || tenant.placement.propertyId,
        propertyAddress: payload.propertyAddress.trim(),
        branchId: formatTenantBranchId(tenant.placement.branch),
        branchName: tenant.placement.branch,
        inspectionDateTime: payload.inspectionDateTime,
        submittedAt: new Date().toISOString(),
        status: "Completed",
        photos: payload.photos,
        maintenanceNotes: payload.maintenanceNotes.trim() || "None",
        signatureName: payload.signatureName.trim(),
        signatureDataUrl: payload.signatureDataUrl,
        persistenceMode,
      };

      setTenantInspections((prev) => {
        if (existing) {
          return prev.map((item) => (item.id === existing.id ? completedRecord : item));
        }
        return [completedRecord, ...prev];
      });

      return { ok: true, inspection: completedRecord };
    },
    [tenants, tenantInspections]
  );

  return (
    <TenantsStoreContext.Provider
      value={{
        tenants,
        tenantInspections,
        getTenantById,
        addTenant,
        updateTenantProfile,
        sendForESignature,
        renewLease,
        recordNotice,
        archiveTenant,
        uploadTenantDocument,
        upsertTenancyAgreement,
        removeTenancyAgreement,
        initiateTenantInspection,
        submitTenantInspection,
      }}
    >
      {children}
    </TenantsStoreContext.Provider>
  );
}

export function useTenantsStore() {
  const ctx = useContext(TenantsStoreContext);
  if (!ctx) {
    throw new Error("useTenantsStore must be used inside TenantsStoreProvider");
  }
  return ctx;
}
