"use client";

import React, { createContext, useContext, useState } from "react";
import {
  getInitialDocumentsForUnit,
  getInitialMaintenanceForUnit,
  getInitialRentForUnit,
  getInitialTenancyForUnit,
  getUnitByIdFromInitial,
  type UnitDocumentRecord,
  type UnitListRecord,
  type UnitMaintenanceJob,
  type UnitPaymentRow,
  type UnitRentInformation,
  type UnitTenancyDetails,
  type UnitTenancyHistoryRow,
  type UnitTimelineItem,
  type UnitUpcomingPaymentRow,
} from "@/features/units/data/units-module-data";

interface UnitDetailsContextValue {
  unit: UnitListRecord;
  updateUnit: (patch: Partial<UnitListRecord>) => void;
  tenancy: UnitTenancyDetails;
  updateTenancy: (patch: Partial<UnitTenancyDetails>) => void;
  tenancyHistory: UnitTenancyHistoryRow[];
  tenancyTimeline: UnitTimelineItem[];
  addTimelineEvent: (event: Omit<UnitTimelineItem, "id">) => void;
  rentInfo: UnitRentInformation;
  updateRentInfo: (patch: Partial<UnitRentInformation>) => void;
  payments: UnitPaymentRow[];
  addPayment: (payment: Omit<UnitPaymentRow, "id">) => void;
  upcomingPayments: UnitUpcomingPaymentRow[];
  maintenanceJobs: UnitMaintenanceJob[];
  addMaintenanceJob: (job: Omit<UnitMaintenanceJob, "id">) => void;
  updateMaintenanceJob: (id: string, patch: Partial<UnitMaintenanceJob>) => void;
  documents: UnitDocumentRecord[];
  addDocument: (doc: Omit<UnitDocumentRecord, "id">) => void;
}

const UnitDetailsContext = createContext<UnitDetailsContextValue | null>(null);

export function UnitDetailsProvider({
  unitId,
  children,
}: {
  unitId: string;
  children: React.ReactNode;
}) {
  const initialUnit = getUnitByIdFromInitial(unitId);
  const initialTenancy = getInitialTenancyForUnit(initialUnit);
  const initialRent = getInitialRentForUnit(initialUnit);

  const [unit, setUnit] = useState<UnitListRecord>(() => initialUnit);
  const [tenancy, setTenancy] = useState<UnitTenancyDetails>(() => initialTenancy.details);
  const [tenancyHistory, setTenancyHistory] = useState<UnitTenancyHistoryRow[]>(
    () => initialTenancy.history
  );
  const [tenancyTimeline, setTenancyTimeline] = useState<UnitTimelineItem[]>(
    () => initialTenancy.timeline
  );
  const [rentInfo, setRentInfo] = useState<UnitRentInformation>(() => initialRent.info);
  const [payments, setPayments] = useState<UnitPaymentRow[]>(() => initialRent.payments);
  const [upcomingPayments] = useState<UnitUpcomingPaymentRow[]>(() => initialRent.upcoming);
  const [maintenanceJobs, setMaintenanceJobs] = useState<UnitMaintenanceJob[]>(() =>
    getInitialMaintenanceForUnit(unitId)
  );
  const [documents, setDocuments] = useState<UnitDocumentRecord[]>(() =>
    getInitialDocumentsForUnit(unitId)
  );

  const updateUnit = (patch: Partial<UnitListRecord>) => {
    setUnit((prev) => ({ ...prev, ...patch }));
  };

  const updateTenancy = (patch: Partial<UnitTenancyDetails>) => {
    setTenancy((prev) => {
      const next = { ...prev, ...patch };
      // Synchronize headline unit card & rent info cleanly
      setUnit((u) => ({
        ...u,
        currentTenant: next.tenantName,
        tenancyType: next.tenancyType,
        currentRent: next.rentAmount,
        status: next.tenancyStatus === "Active" ? "Occupied" : u.status,
      }));
      setRentInfo((r) => ({
        ...r,
        currentRent: next.rentAmount,
        paymentFrequency: next.paymentFrequency,
      }));
      setTenancyHistory((hist) =>
        hist.map((row, idx) =>
          idx === 0
            ? {
                ...row,
                tenantName: next.tenantName,
                tenancyType: next.tenancyType,
                rentAmount: next.rentAmount,
              }
            : row
        )
      );
      return next;
    });
  };

  const addTimelineEvent = (event: Omit<UnitTimelineItem, "id">) => {
    setTenancyTimeline((prev) => [
      { ...event, id: `utl-${prev.length + 1}` },
      ...prev,
    ]);
  };

  const updateRentInfo = (patch: Partial<UnitRentInformation>) => {
    setRentInfo((prev) => ({ ...prev, ...patch }));
    if (patch.targetRent !== undefined || patch.currentRent !== undefined) {
      setUnit((prev) => ({
        ...prev,
        targetRent: patch.targetRent ?? prev.targetRent,
        currentRent: patch.currentRent ?? prev.currentRent,
      }));
    }
  };

  const addPayment = (payment: Omit<UnitPaymentRow, "id">) => {
    setPayments((prev) => {
      const created: UnitPaymentRow = {
        ...payment,
        id: `pay-${prev.length + 1}-${payment.reference}`,
      };
      return [created, ...prev];
    });
    if (payment.status === "Paid") {
      setRentInfo((prev) => ({
        ...prev,
        totalPaidTenancy: prev.totalPaidTenancy + payment.amount,
        totalDueTenancy: Math.max(prev.totalDueTenancy, prev.totalPaidTenancy + payment.amount),
      }));
    }
  };

  const addMaintenanceJob = (job: Omit<UnitMaintenanceJob, "id">) => {
    setMaintenanceJobs((prev) => [
      { ...job, id: `umj-${prev.length + 1}-${job.ticketId}` },
      ...prev,
    ]);
  };

  const updateMaintenanceJob = (id: string, patch: Partial<UnitMaintenanceJob>) => {
    setMaintenanceJobs((prev) =>
      prev.map((job) => (job.id === id ? { ...job, ...patch } : job))
    );
  };

  const addDocument = (doc: Omit<UnitDocumentRecord, "id">) => {
    setDocuments((prev) => [
      { ...doc, id: `udoc-${prev.length + 1}-${doc.documentName}` },
      ...prev,
    ]);
  };

  return (
    <UnitDetailsContext.Provider
      value={{
        unit,
        updateUnit,
        tenancy,
        updateTenancy,
        tenancyHistory,
        tenancyTimeline,
        addTimelineEvent,
        rentInfo,
        updateRentInfo,
        payments,
        addPayment,
        upcomingPayments,
        maintenanceJobs,
        addMaintenanceJob,
        updateMaintenanceJob,
        documents,
        addDocument,
      }}
    >
      {children}
    </UnitDetailsContext.Provider>
  );
}

export function useUnitDetails(): UnitDetailsContextValue {
  const ctx = useContext(UnitDetailsContext);
  if (!ctx) {
    throw new Error("useUnitDetails must be used within UnitDetailsProvider");
  }
  return ctx;
}
