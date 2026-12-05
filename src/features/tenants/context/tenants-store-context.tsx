"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import {
  INITIAL_TENANTS_DATA,
  PROPERTY_UNIT_CATALOG,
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
  uploadedDocuments?: {
    name: string;
    category: TenantDocumentCategory;
    fileSize: string;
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

interface TenantsStoreContextValue {
  tenants: TenantRecord[];
  getTenantById: (tenantId: string) => TenantRecord | undefined;
  addTenant: (payload: CreateTenantPayload) => TenantRecord;
  updateTenantProfile: (tenantId: string, payload: UpdateTenantProfilePayload) => void;
  sendForESignature: (tenantId: string) => void;
  renewLease: (tenantId: string, payload: RenewLeasePayload) => void;
  recordNotice: (tenantId: string, payload: RecordNoticePayload) => void;
  archiveTenant: (tenantId: string) => void;
  uploadTenantDocument: (tenantId: string, payload: UploadTenantDocumentPayload) => void;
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
  const [tenants, setTenants] = useState<TenantRecord[]>(INITIAL_TENANTS_DATA);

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
      const agreementDoc = `Tenancy_Agreement_${code}.pdf`;

      const initialDocs: TenantDocumentRecord[] = (payload.uploadedDocuments ?? []).map(
        (doc, idx) => ({
          id: `${id}-doc-upload-${idx + 1}`,
          name: doc.name,
          category: doc.category,
          uploadedDate: today,
          uploadedBy: "John Doe",
          access: "Confidential",
          fileSize: doc.fileSize,
        })
      );

      if (!initialDocs.some((d) => d.category === "Tenancy")) {
        initialDocs.push({
          id: `${id}-doc-lease`,
          name: agreementDoc,
          category: "Tenancy",
          uploadedDate: today,
          uploadedBy: "John Doe",
          access: "Confidential",
          fileSize: "1.4 MB",
        });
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
          eSignatureStatus: "Not Sent",
          signedOn: "Pending signature",
          councilAuthority: payload.councilAuthority,
          councilCaseRef: payload.councilCaseRef,
          housingOfficerName: payload.housingOfficerName,
          housingOfficerPhone: payload.housingOfficerPhone,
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

  return (
    <TenantsStoreContext.Provider
      value={{
        tenants,
        getTenantById,
        addTenant,
        updateTenantProfile,
        sendForESignature,
        renewLease,
        recordNotice,
        archiveTenant,
        uploadTenantDocument,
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
