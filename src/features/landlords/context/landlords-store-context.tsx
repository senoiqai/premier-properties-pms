"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import {
  INITIAL_LANDLORDS_DATA,
  inferBranchFromAddress,
  maskAccountNumber,
  maskSortCode,
  type LandlordBranch,
  type LandlordDocumentCategory,
  type LandlordDocumentRecord,
  type LandlordEntityType,
  type LandlordRecord,
  type LandlordRecordStatus,
} from "@/features/landlords/data/landlords-module-data";

export interface CreateLandlordPayload {
  landlordType: LandlordEntityType;
  fullName: string;
  companyRegistrationNumber?: string;
  primaryContactName?: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  townCity: string;
  postcode: string;
  accountName: string;
  bankName: string;
  sortCode: string;
  accountNumber: string;
}

export interface UpdateLandlordPayload {
  landlordType: LandlordEntityType;
  fullName: string;
  companyRegistrationNumber?: string;
  primaryContactName?: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  townCity: string;
  postcode: string;
  branch: LandlordBranch;
  status: LandlordRecordStatus;
  bankName: string;
  accountHolder: string;
}

export interface UploadLandlordDocumentPayload {
  name: string;
  category: LandlordDocumentCategory;
  fileSize: string;
  notes?: string;
}

interface LandlordsStoreContextValue {
  landlords: LandlordRecord[];
  getLandlordById: (landlordId: string) => LandlordRecord | undefined;
  addLandlord: (payload: CreateLandlordPayload) => LandlordRecord;
  updateLandlord: (landlordId: string, payload: UpdateLandlordPayload) => void;
  setLandlordStatus: (landlordId: string, status: LandlordRecordStatus) => void;
  uploadLandlordDocument: (
    landlordId: string,
    payload: UploadLandlordDocumentPayload
  ) => void;
}

const LandlordsStoreContext = createContext<LandlordsStoreContextValue | null>(null);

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

export function LandlordsStoreProvider({ children }: { children: React.ReactNode }) {
  const [landlords, setLandlords] = useState<LandlordRecord[]>(INITIAL_LANDLORDS_DATA);

  const getLandlordById = useCallback(
    (landlordId: string) => {
      const normalized = landlordId.toLowerCase();
      return (
        landlords.find(
          (l) =>
            l.id.toLowerCase() === normalized ||
            l.landlordCode.toLowerCase() === normalized
        ) ?? landlords[0]
      );
    },
    [landlords]
  );

  const addLandlord = useCallback(
    (payload: CreateLandlordPayload): LandlordRecord => {
      const nextNum = 149 + landlords.length;
      const code = `L-${String(nextNum).padStart(6, "0")}`;
      const id = code.toLowerCase();
      const branch = inferBranchFromAddress(payload.townCity, payload.postcode);

      const newRecord: LandlordRecord = {
        id,
        landlordCode: code,
        branch,
        status: "Active",
        profile: {
          landlordType: payload.landlordType,
          fullName: payload.fullName.trim(),
          companyRegistrationNumber: payload.companyRegistrationNumber?.trim() || undefined,
          primaryContactName: payload.primaryContactName?.trim() || undefined,
          email: payload.email.trim(),
          phone: payload.phone.trim(),
          address: {
            line1: payload.addressLine1.trim(),
            line2: payload.addressLine2?.trim() || undefined,
            townCity: payload.townCity.trim(),
            postcode: payload.postcode.trim().toUpperCase(),
          },
        },
        bankDetails: {
          bankName: payload.bankName.trim(),
          accountHolder: payload.accountName.trim(),
          maskedAccountNumber: maskAccountNumber(payload.accountNumber),
          maskedSortCode: maskSortCode(payload.sortCode),
          confidential: true,
        },
        linkedProperties: [],
        guaranteedRentAgreement: null,
        documents: [],
      };

      setLandlords((prev) => [newRecord, ...prev]);
      return newRecord;
    },
    [landlords.length]
  );

  const updateLandlord = useCallback(
    (landlordId: string, payload: UpdateLandlordPayload) => {
      setLandlords((prev) =>
        prev.map((item) => {
          if (item.id !== landlordId) return item;
          return {
            ...item,
            branch: payload.branch,
            status: payload.status,
            profile: {
              landlordType: payload.landlordType,
              fullName: payload.fullName.trim(),
              companyRegistrationNumber:
                payload.companyRegistrationNumber?.trim() || undefined,
              primaryContactName: payload.primaryContactName?.trim() || undefined,
              email: payload.email.trim(),
              phone: payload.phone.trim(),
              address: {
                line1: payload.addressLine1.trim(),
                line2: payload.addressLine2?.trim() || undefined,
                townCity: payload.townCity.trim(),
                postcode: payload.postcode.trim().toUpperCase(),
              },
            },
            bankDetails: {
              ...item.bankDetails,
              bankName: payload.bankName.trim(),
              accountHolder: payload.accountHolder.trim(),
            },
          };
        })
      );
    },
    []
  );

  const setLandlordStatus = useCallback(
    (landlordId: string, status: LandlordRecordStatus) => {
      setLandlords((prev) =>
        prev.map((item) => (item.id === landlordId ? { ...item, status } : item))
      );
    },
    []
  );

  const uploadLandlordDocument = useCallback(
    (landlordId: string, payload: UploadLandlordDocumentPayload) => {
      const today = todayUkLabel();
      setLandlords((prev) =>
        prev.map((item) => {
          if (item.id !== landlordId) return item;
          const nextDoc: LandlordDocumentRecord = {
            id: `${item.id}-doc-${item.documents.length + 1}`,
            name: payload.name,
            category: payload.category,
            uploadedDate: today,
            uploadedBy: "John Doe",
            access: "Confidential",
            fileSize: payload.fileSize,
            notes: payload.notes?.trim() || undefined,
          };
          return {
            ...item,
            documents: [nextDoc, ...item.documents],
          };
        })
      );
    },
    []
  );

  return (
    <LandlordsStoreContext.Provider
      value={{
        landlords,
        getLandlordById,
        addLandlord,
        updateLandlord,
        setLandlordStatus,
        uploadLandlordDocument,
      }}
    >
      {children}
    </LandlordsStoreContext.Provider>
  );
}

export function useLandlordsStore() {
  const ctx = useContext(LandlordsStoreContext);
  if (!ctx) {
    throw new Error("useLandlordsStore must be used inside LandlordsStoreProvider");
  }
  return ctx;
}
