"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { API_BASE_URL, apiFetch, IS_MOCK_MODE } from "@/lib/api-client";
import { useBranch } from "@/hooks/use-branch";
import {
  financeService,
  maintenanceService,
  propertiesService,
  unitsService,
} from "@/services/api";
import {
  CONTRACTORS_DIRECTORY,
  INITIAL_MAINTENANCE_JOBS,
  INTERNAL_STAFF_DIRECTORY,
  MAINTENANCE_PROPERTIES,
  formatCurrentTimestamp,
  formatCurrencyGbp,
  formatShortUkDate,
  getAssigneeDisplayName,
  getMaintenanceSourceLabel,
  type ContractorDirectoryEntry,
  type InternalStaffEntry,
  type MaintenanceAssignee,
  type MaintenanceJobRecord,
  type MaintenanceJobStatus,
  type MaintenancePhotoItem,
  type MaintenancePriority,
  type MaintenancePropertyOption,
  type MaintenanceSource,
  type PaymentResponsibility,
} from "@/features/maintenance/data/maintenance-module-data";
import {
  mapApiContractor,
  mapApiJobToRecord,
  mapApiProperties,
  mapApiStaff,
} from "@/features/maintenance/lib/map-api-maintenance";

export interface CreateMaintenanceJobPayload {
  propertyId: string;
  unitName?: string;
  issueTitle: string;
  issueDescription: string;
  priority: MaintenancePriority;
  source: MaintenanceSource;
  assignee: MaintenanceAssignee | null;
  estimatedCost: number | null;
  paymentResponsibility: PaymentResponsibility;
  invoiceRequired: boolean;
  beforePhotos: { name: string; url: string }[];
}

export interface AssignJobPayload {
  assignee: MaintenanceAssignee;
  estimatedCost: number | null;
  assignmentNotes?: string;
}

export interface AttachInvoicePayload {
  invoiceNumber?: string;
  invoiceDate: string;
  finalAmount: number;
  documentName: string;
  fileSize: string;
  notes?: string;
  file?: File;
}

interface MaintenanceStoreContextValue {
  jobs: MaintenanceJobRecord[];
  jobsReady: boolean;
  properties: MaintenancePropertyOption[];
  contractors: ContractorDirectoryEntry[];
  staff: InternalStaffEntry[];
  getJobById: (jobId: string) => MaintenanceJobRecord | undefined;
  createJob: (payload: CreateMaintenanceJobPayload) => Promise<MaintenanceJobRecord>;
  assignJob: (jobId: string, payload: AssignJobPayload) => Promise<void>;
  startWork: (jobId: string) => Promise<void>;
  markWorkCompleted: (jobId: string, completedBy?: string) => Promise<void>;
  attachInvoice: (jobId: string, payload: AttachInvoicePayload) => Promise<void>;
  toggleInvoiceRequired: (jobId: string, required: boolean) => void;
  completeJobFinal: (jobId: string) => Promise<void>;
  addJobPhotos: (
    jobId: string,
    category: "before" | "after",
    photos: { name: string; url: string }[]
  ) => void;
  updatePaymentResponsibility: (
    jobId: string,
    responsibility: PaymentResponsibility
  ) => Promise<void>;
}

const MaintenanceStoreContext = createContext<MaintenanceStoreContextValue | null>(null);

export function MaintenanceStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { activeBranchId, hasBranchAssignment } = useBranch();
  const [jobs, setJobs] = useState<MaintenanceJobRecord[]>(
    IS_MOCK_MODE ? INITIAL_MAINTENANCE_JOBS : []
  );
  const [jobsReady, setJobsReady] = useState(IS_MOCK_MODE);
  const [properties, setProperties] = useState<MaintenancePropertyOption[]>(
    IS_MOCK_MODE ? MAINTENANCE_PROPERTIES : []
  );
  const [contractors, setContractors] = useState<ContractorDirectoryEntry[]>(
    IS_MOCK_MODE ? CONTRACTORS_DIRECTORY : []
  );
  const [staff, setStaff] = useState<InternalStaffEntry[]>(
    IS_MOCK_MODE ? INTERNAL_STAFF_DIRECTORY : []
  );

  const reloadLive = useCallback(async () => {
    if (IS_MOCK_MODE) return;
    const branchId = activeBranchId === "all" ? undefined : activeBranchId;
    const [liveJobs, liveProperties, liveUnits, liveContractors, liveStaff] = await Promise.all([
      maintenanceService.list(branchId),
      propertiesService.list(branchId),
      unitsService.list(branchId),
      financeService.listContractors(),
      maintenanceService.listStaff(branchId),
    ]);
    setJobs(liveJobs.map((job) => mapApiJobToRecord(job, liveProperties.find((p) => p.id === job.propertyId))));
    setProperties(mapApiProperties(liveProperties, liveUnits));
    setContractors(liveContractors.map(mapApiContractor));
    setStaff(liveStaff.map(mapApiStaff));
  }, [activeBranchId]);

  useEffect(() => {
    if (IS_MOCK_MODE || !hasBranchAssignment) {
      if (IS_MOCK_MODE) setJobsReady(true);
      return;
    }
    let active = true;
    setJobsReady(false);
    reloadLive()
      .catch(() => {
        if (active) {
          setJobs([]);
          setProperties([]);
          setContractors([]);
          setStaff([]);
        }
      })
      .finally(() => {
        if (active) setJobsReady(true);
      });
    return () => {
      active = false;
    };
  }, [hasBranchAssignment, reloadLive]);

  const getJobById = useCallback(
    (jobId: string) => {
      const normalized = jobId.trim().toLowerCase();
      if (!normalized) return undefined;
      return jobs.find(
        (j) =>
          j.id.toLowerCase() === normalized ||
          j.ticketId.toLowerCase() === normalized
      );
    },
    [jobs]
  );

  const createJob = useCallback(
    async (payload: CreateMaintenanceJobPayload): Promise<MaintenanceJobRecord> => {
      if (!IS_MOCK_MODE) {
        const created = await maintenanceService.create({
          title: payload.issueTitle.trim(),
          description: payload.issueDescription.trim(),
          propertyId: payload.propertyId,
          unitCode: payload.unitName ?? null,
          reportedBy: "Staff",
          contractorId:
            payload.assignee?.assigneeType === "Contractor" ? payload.assignee.id : null,
          assignedUserId:
            payload.assignee?.assigneeType === "Internal Staff" ? payload.assignee.id : null,
          priority: payload.priority,
          status: payload.assignee ? "Assigned" : "Open",
          estimatedCost: payload.estimatedCost ?? 0,
          paymentResponsibility:
            payload.paymentResponsibility === "Landlord Deduction"
              ? "DEDUCT_FROM_LL"
              : payload.paymentResponsibility === "Agency"
              ? "PP_PAYS"
              : "TBC",
        });
        await reloadLive();
        return mapApiJobToRecord(created);
      }
      const nextNum = 129 + jobs.length;
      const ticketId = `MJ-${String(nextNum).padStart(4, "0")}`;
      const id = ticketId.toLowerCase();
      const property =
        MAINTENANCE_PROPERTIES.find((p) => p.propertyId === payload.propertyId) ??
        MAINTENANCE_PROPERTIES[0];
      const timestamp = formatCurrentTimestamp();
      const shortDate = timestamp.split(",")[0];
      const hasAssignee = Boolean(payload.assignee);
      const initialStatus: MaintenanceJobStatus = hasAssignee
        ? "Assigned"
        : "New / Reported";

      const beforePhotos: MaintenancePhotoItem[] = payload.beforePhotos.map(
        (photo, idx) => ({
          id: `${id}-before-${idx + 1}`,
          name: photo.name,
          url: photo.url,
          uploadedAt: timestamp,
          uploadedBy: "Sarah Jenkins",
          category: "before",
        })
      );

      const activityHistory = [
        {
          id: `${id}-act-1`,
          title: "Job Created",
          description: `Maintenance job ${ticketId} created via ${getMaintenanceSourceLabel(payload.source)}.`,
          timestamp,
          actor: "Sarah Jenkins",
        },
      ];

      if (payload.assignee) {
        activityHistory.push({
          id: `${id}-act-2`,
          title: "Job Assigned",
          description: `Assigned to ${getAssigneeDisplayName(payload.assignee)} (${payload.assignee.assigneeType}).`,
          timestamp,
          actor: "Sarah Jenkins",
        });
      }

      const record: MaintenanceJobRecord = {
        id,
        ticketId,
        propertyId: property.propertyId,
        propertyName: property.propertyName,
        postcode: property.postcode,
        branch: property.branch,
        unitName: payload.unitName?.trim() ?? "",
        issueTitle: payload.issueTitle.trim(),
        issueDescription: payload.issueDescription.trim(),
        priority: payload.priority,
        source: payload.source,
        status: initialStatus,
        paymentResponsibility: payload.paymentResponsibility,
        estimatedCost: payload.estimatedCost,
        assignee: payload.assignee,
        reportedDate: shortDate,
        reportedAt: timestamp,
        reportedBy: "Sarah Jenkins",
        assignedAt: hasAssignee ? timestamp : undefined,
        assignedBy: hasAssignee ? "Sarah Jenkins" : undefined,
        workCompleted: false,
        invoiceRequired: payload.invoiceRequired,
        invoiceSubmitted: false,
        invoice: null,
        beforePhotos,
        afterPhotos: [],
        activityHistory,
      };

      setJobs((prev) => [record, ...prev]);
      return record;
    },
    [jobs.length, reloadLive]
  );

  const assignJob = useCallback(async (jobId: string, payload: AssignJobPayload) => {
    if (!IS_MOCK_MODE) {
      await maintenanceService.update(jobId, {
        contractorId: payload.assignee.assigneeType === "Contractor" ? payload.assignee.id : null,
        assignedUserId:
          payload.assignee.assigneeType === "Internal Staff" ? payload.assignee.id : null,
        estimatedCost: payload.estimatedCost ?? undefined,
        status: "Assigned",
      });
      await reloadLive();
      return;
    }
    const timestamp = formatCurrentTimestamp();
    setJobs((prev) =>
      prev.map((job) => {
        if (job.id !== jobId) return job;
        const wasAssigned = Boolean(job.assignee);
        const prevName = getAssigneeDisplayName(job.assignee);
        const nextName = getAssigneeDisplayName(payload.assignee);
        const nextStatus: MaintenanceJobStatus =
          job.status === "New / Reported" ? "Assigned" : job.status;

        return {
          ...job,
          assignee: payload.assignee,
          status: nextStatus,
          // Keep existing estimatedCost if none entered; never overwrite with invoice
          estimatedCost:
            payload.estimatedCost !== null ? payload.estimatedCost : job.estimatedCost,
          assignmentNotes: payload.assignmentNotes?.trim() || job.assignmentNotes,
          assignedAt: timestamp,
          assignedBy: "Sarah Jenkins",
          invoiceRequired:
            payload.assignee.assigneeType === "Contractor" ? true : job.invoiceRequired,
          activityHistory: [
            ...job.activityHistory,
            {
              id: `${job.id}-act-${job.activityHistory.length + 1}`,
              title: wasAssigned ? "Job Reassigned" : "Job Assigned",
              description: wasAssigned
                ? `Reassigned from ${prevName} to ${nextName} (${payload.assignee.assigneeType}).`
                : `Assigned to ${nextName} (${payload.assignee.assigneeType}).`,
              timestamp,
              actor: "Sarah Jenkins",
            },
          ],
        };
      })
    );
  }, [jobs, reloadLive]);

  const startWork = useCallback(async (jobId: string) => {
    if (!IS_MOCK_MODE) {
      await maintenanceService.updateStatus(jobId, "In Progress");
      await reloadLive();
      return;
    }
    const timestamp = formatCurrentTimestamp();
    setJobs((prev) =>
      prev.map((job) => {
        if (job.id !== jobId) return job;
        const actor = getAssigneeDisplayName(job.assignee);
        return {
          ...job,
          status: "In Progress",
          workStartedAt: timestamp,
          workStartedBy: actor === "Not Assigned" ? "Sarah Jenkins" : actor,
          activityHistory: [
            ...job.activityHistory,
            {
              id: `${job.id}-act-${job.activityHistory.length + 1}`,
              title: "Work Started",
              description: `${actor === "Not Assigned" ? "Maintenance team" : actor} started repair work on site.`,
              timestamp,
              actor: actor === "Not Assigned" ? "Sarah Jenkins" : actor,
            },
          ],
        };
      })
    );
  }, [jobs, reloadLive]);

  const markWorkCompleted = useCallback(async (jobId: string, completedBy?: string) => {
    if (!IS_MOCK_MODE) {
      await maintenanceService.updateStatus(jobId, "Awaiting Parts");
      await reloadLive();
      return;
    }
    const timestamp = formatCurrentTimestamp();
    setJobs((prev) =>
      prev.map((job) => {
        if (job.id !== jobId) return job;
        const actor =
          completedBy?.trim() ||
          (job.assignee ? getAssigneeDisplayName(job.assignee) : "Sarah Jenkins");

        // Mandatory business rule: Work completion transitions to Awaiting Invoice
        // when an invoice is required and not yet submitted; NEVER skips straight to Completed.
        const nextStatus: MaintenanceJobStatus =
          job.invoiceRequired && !job.invoiceSubmitted
            ? "Awaiting Invoice"
            : "In Progress";

        return {
          ...job,
          status: nextStatus,
          workStartedAt: job.workStartedAt ?? timestamp,
          workStartedBy: job.workStartedBy ?? actor,
          workCompleted: true,
          workCompletedAt: timestamp,
          workCompletedBy: actor,
          activityHistory: [
            ...job.activityHistory,
            {
              id: `${job.id}-act-${job.activityHistory.length + 1}`,
              title: "Work Completed",
              description: job.invoiceRequired && !job.invoiceSubmitted
                ? "Maintenance work confirmed finished. Job moved to Awaiting Invoice."
                : "Maintenance work confirmed finished. Ready for Final Job Completion sign-off.",
              timestamp,
              actor,
            },
          ],
        };
      })
    );
  }, [jobs, reloadLive]);

  const attachInvoice = useCallback(async (jobId: string, payload: AttachInvoicePayload) => {
    if (!IS_MOCK_MODE) {
      const targetJob = jobs.find((j) => j.id === jobId);
      let invoiceDocumentId: string | null = null;
      if (payload.file) {
        const form = new FormData();
        form.append("file", payload.file);
        form.append("name", payload.documentName);
        form.append("category", "Invoice");
        form.append("entityType", "Maintenance Job");
        if (/^[0-9a-f-]{36}$/i.test(jobId)) {
          form.append("ownerId", jobId);
        }
        if (targetJob?.propertyId && /^[0-9a-f-]{36}$/i.test(targetJob.propertyId)) {
          form.append("propertyId", targetJob.propertyId);
        }
        form.append(
          "entityReference",
          `${targetJob?.ticketId ?? jobId} — ${payload.documentName}`
        );
        const uploadRes = await apiFetch(`${API_BASE_URL}/files`, {
          method: "POST",
          credentials: "include",
          body: form,
        });
        if (!uploadRes.ok) {
          throw new Error("Failed to upload contractor invoice document");
        }
        const uploadJson = (await uploadRes.json()) as {
          data?: { id?: string };
          id?: string;
        };
        invoiceDocumentId = uploadJson.data?.id ?? uploadJson.id ?? null;
      }

      await maintenanceService.update(jobId, {
        finalInvoiceAmount: payload.finalAmount,
        ...(invoiceDocumentId ? { invoiceDocumentId } : {}),
      });
      await reloadLive();
      return;
    }
    const timestamp = formatCurrentTimestamp();
    setJobs((prev) =>
      prev.map((job) => {
        if (job.id !== jobId) return job;
        const invoiceNumber =
          payload.invoiceNumber?.trim() || `INV-${job.ticketId.replace("MJ-", "")}`;
        const submittedBy =
          job.assignee ? getAssigneeDisplayName(job.assignee) : "Accounts Team";

        return {
          ...job,
          invoiceSubmitted: true,
          invoice: {
            invoiceNumber,
            invoiceDate: formatShortUkDate(payload.invoiceDate),
            finalAmount: payload.finalAmount,
            documentName: payload.documentName,
            fileSize: payload.fileSize,
            notes: payload.notes?.trim() || undefined,
            submittedAt: timestamp,
            submittedBy,
          },
          // Explicitly do NOT set status to "Completed"!
          activityHistory: [
            ...job.activityHistory,
            {
              id: `${job.id}-act-${job.activityHistory.length + 1}`,
              title: "Invoice Submitted",
              description: `Contractor invoice ${invoiceNumber} uploaded (${formatCurrencyGbp(payload.finalAmount)}). Pending final completion sign-off.`,
              timestamp,
              actor: submittedBy,
            },
          ],
        };
      })
    );
  }, [jobs, reloadLive]);

  const toggleInvoiceRequired = useCallback((jobId: string, required: boolean) => {
    const timestamp = formatCurrentTimestamp();
    setJobs((prev) =>
      prev.map((job) => {
        if (job.id !== jobId || job.status === "Completed") return job;
        let nextStatus = job.status;
        if (job.workCompleted) {
          nextStatus = required && !job.invoiceSubmitted ? "Awaiting Invoice" : "In Progress";
        }
        return {
          ...job,
          invoiceRequired: required,
          status: nextStatus,
          activityHistory: [
            ...job.activityHistory,
            {
              id: `${job.id}-act-${job.activityHistory.length + 1}`,
              title: required ? "Invoice Marked Required" : "Invoice Marked Not Required",
              description: required
                ? "A contractor invoice is required before final job completion."
                : "Job configured to complete without requiring a contractor invoice.",
              timestamp,
              actor: "Sarah Jenkins",
            },
          ],
        };
      })
    );
  }, []);

  const completeJobFinal = useCallback(async (jobId: string) => {
    if (!IS_MOCK_MODE) {
      await maintenanceService.updateStatus(jobId, "Completed");
      await reloadLive();
      return;
    }
    const timestamp = formatCurrentTimestamp();
    setJobs((prev) =>
      prev.map((job) => {
        if (job.id !== jobId) return job;
        if (!job.workCompleted) return job;
        if (job.invoiceRequired && !job.invoiceSubmitted) return job;

        return {
          ...job,
          status: "Completed",
          finalCompletedAt: timestamp,
          finalCompletedBy: "Sarah Jenkins",
          activityHistory: [
            ...job.activityHistory,
            {
              id: `${job.id}-act-${job.activityHistory.length + 1}`,
              title: "Final Job Completion",
              description: job.invoiceRequired
                ? "Work completion and contractor invoice verified. Job marked Completed."
                : "Work completion verified (no invoice required). Job marked Completed.",
              timestamp,
              actor: "Sarah Jenkins",
            },
          ],
        };
      })
    );
  }, [jobs, reloadLive]);

  const addJobPhotos = useCallback(
    (
      jobId: string,
      category: "before" | "after",
      photos: { name: string; url: string }[]
    ) => {
      if (photos.length === 0) return;
      const timestamp = formatCurrentTimestamp();
      setJobs((prev) =>
        prev.map((job) => {
          if (job.id !== jobId) return job;
          const existing = category === "before" ? job.beforePhotos : job.afterPhotos;
          const created: MaintenancePhotoItem[] = photos.map((p, idx) => ({
            id: `${job.id}-${category}-${existing.length + idx + 1}`,
            name: p.name,
            url: p.url,
            uploadedAt: timestamp,
            uploadedBy: "Sarah Jenkins",
            category,
          }));

          return {
            ...job,
            beforePhotos:
              category === "before" ? [...job.beforePhotos, ...created] : job.beforePhotos,
            afterPhotos:
              category === "after" ? [...job.afterPhotos, ...created] : job.afterPhotos,
            activityHistory: [
              ...job.activityHistory,
              {
                id: `${job.id}-act-${job.activityHistory.length + 1}`,
                title:
                  category === "before"
                    ? "Before Photos Uploaded"
                    : "After Photos Uploaded",
                description: `Uploaded ${created.length} ${category}-work photo${created.length > 1 ? "s" : ""}.`,
                timestamp,
                actor: "Sarah Jenkins",
              },
            ],
          };
        })
      );
    },
    []
  );

  const updatePaymentResponsibility = useCallback(
    async (jobId: string, responsibility: PaymentResponsibility) => {
      if (!IS_MOCK_MODE) {
        const mapped =
          responsibility === "Landlord Deduction"
            ? "DEDUCT_FROM_LL"
            : responsibility === "Agency"
            ? "PP_PAYS"
            : "TEAM_SORTED";
        await maintenanceService.update(jobId, {
          paymentResponsibility: mapped,
        });
        await reloadLive();
        return;
      }
      const timestamp = formatCurrentTimestamp();
      setJobs((prev) =>
        prev.map((job) => {
          if (job.id !== jobId) return job;
          return {
            ...job,
            paymentResponsibility: responsibility,
            activityHistory: [
              ...job.activityHistory,
              {
                id: `${job.id}-act-${job.activityHistory.length + 1}`,
                title: "Payment Responsibility Updated",
                description: `Payment responsibility changed to ${responsibility}.`,
                timestamp,
                actor: "Sarah Jenkins",
              },
            ],
          };
        })
      );
    },
    [reloadLive]
  );

  return (
    <MaintenanceStoreContext.Provider
      value={{
        jobs,
        jobsReady,
        properties,
        contractors,
        staff,
        getJobById,
        createJob,
        assignJob,
        startWork,
        markWorkCompleted,
        attachInvoice,
        toggleInvoiceRequired,
        completeJobFinal,
        addJobPhotos,
        updatePaymentResponsibility,
      }}
    >
      {children}
    </MaintenanceStoreContext.Provider>
  );
}

export function useMaintenanceStore() {
  const ctx = useContext(MaintenanceStoreContext);
  if (!ctx) {
    throw new Error("useMaintenanceStore must be used inside MaintenanceStoreProvider");
  }
  return ctx;
}
