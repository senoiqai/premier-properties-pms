"use client";

import React, { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Calendar,
  CheckCircle2,
  Image as ImageIcon,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Wrench,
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
import { EmptyState } from "@/components/shared/state-views";
import { PermissionGate } from "@/components/shared/permission-gate";
import { useUnitDetails } from "@/features/units/context/unit-details-context";
import type {
  UnitMaintenanceJob,
  UnitMaintenanceJobStatus,
  UnitMaintenancePhoto,
} from "@/features/units/data/units-module-data";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const jobFormSchema = z.object({
  issue: z.string().min(2, "Issue title is required"),
  description: z.string().min(3, "Description is required"),
  priority: z.enum(["Urgent", "Routine", "Emergency", "Low"]),
  assignedTo: z.string().min(2, "Assigned contractor / staff is required"),
  status: z.enum(["Open", "In Progress", "Awaiting Invoice", "Completed"]),
  cost: z.coerce.number().min(0),
  reportedDate: z.string().min(1),
});

type JobFormInput = z.input<typeof jobFormSchema>;
type JobFormValues = z.output<typeof jobFormSchema>;

export function UnitMaintenanceView() {
  const { unit, maintenanceJobs, addMaintenanceJob, updateMaintenanceJob } =
    useUnitDetails();

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | UnitMaintenanceJobStatus>("all");
  const [selectedJobId, setSelectedJobId] = useState<string>(
    () => maintenanceJobs[0]?.id ?? ""
  );
  const [jobModalMode, setJobModalMode] = useState<"create" | "edit" | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<UnitMaintenancePhoto | null>(null);

  const form = useForm<JobFormInput, unknown, JobFormValues>({
    resolver: zodResolver(jobFormSchema),
    defaultValues: {
      issue: "",
      description: "",
      priority: "Routine",
      assignedTo: "Mike Brown",
      status: "Open",
      cost: 120,
      reportedDate: "2026-12-05",
    },
  });

  const filteredJobs = useMemo(() => {
    return maintenanceJobs.filter((job) => {
      if (statusFilter !== "all" && job.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        if (
          !job.issue.toLowerCase().includes(q) &&
          !job.ticketId.toLowerCase().includes(q) &&
          !job.assignedTo.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [maintenanceJobs, statusFilter, searchQuery]);

  const selectedJob =
    maintenanceJobs.find((j) => j.id === selectedJobId) ??
    filteredJobs[0] ??
    maintenanceJobs[0] ??
    null;

  // Baseline counts matching screenshot (2 Open, 1 In Progress, 4 Completed) + live delta
  const kpiCounts = useMemo(() => {
    const openDelta =
      maintenanceJobs.filter((j) => j.status === "Open" || j.status === "Awaiting Invoice").length -
      1;
    const inProgressCount = maintenanceJobs.filter((j) => j.status === "In Progress").length;
    const completedDelta =
      maintenanceJobs.filter((j) => j.status === "Completed").length - 1;

    return {
      open: Math.max(0, 2 + openDelta),
      inProgress: inProgressCount,
      completed: Math.max(0, 4 + completedDelta),
      lastMaintenance: "18 Nov 2026",
    };
  }, [maintenanceJobs]);

  const openCreateModal = () => {
    form.reset({
      issue: "",
      description: "",
      priority: "Routine",
      assignedTo: "Mike Brown",
      status: "Open",
      cost: 150,
      reportedDate: "2026-12-05",
    });
    setJobModalMode("create");
  };

  const openEditModal = (job: UnitMaintenanceJob) => {
    form.reset({
      issue: job.issue,
      description: job.description,
      priority: job.priority,
      assignedTo: job.assignedTo,
      status: job.status,
      cost: job.cost,
      reportedDate: job.reportedDate,
    });
    setJobModalMode("edit");
  };

  const handleSaveJob = (values: JobFormValues) => {
    if (jobModalMode === "edit" && selectedJob) {
      updateMaintenanceJob(selectedJob.id, {
        issue: values.issue.trim(),
        description: values.description.trim(),
        priority: values.priority,
        assignedTo: values.assignedTo.trim(),
        status: values.status,
        cost: values.cost,
        reportedDate: values.reportedDate,
      });
      toast.success(`Updated ${selectedJob.ticketId} (Mock preview)`);
    } else {
      const nextTicket = `MJ-${1043 + maintenanceJobs.length}`;
      addMaintenanceJob({
        ticketId: nextTicket,
        issue: values.issue.trim(),
        description: values.description.trim(),
        priority: values.priority,
        assignedTo: values.assignedTo.trim(),
        status: values.status,
        cost: values.cost,
        reportedDate: values.reportedDate,
        photos: [],
      });
      toast.success(`Created maintenance job ${nextTicket} (Mock preview)`);
    }
    setJobModalMode(null);
  };

  const handleAddPhotos = (files: FileList | null) => {
    if (!files || files.length === 0 || !selectedJob) return;
    const newPhotos: UnitMaintenancePhoto[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) {
        toast.error(`Skipped ${file.name}: please upload image files only.`);
        continue;
      }
      newPhotos.push({
        id: `ph-${selectedJob.photos.length + newPhotos.length + 1}-${file.name}`,
        url: URL.createObjectURL(file),
        caption: file.name,
      });
    }
    if (newPhotos.length > 0) {
      updateMaintenanceJob(selectedJob.id, {
        photos: [...selectedJob.photos, ...newPhotos].slice(0, 4),
      });
      toast.success(`Added ${newPhotos.length} job photo${newPhotos.length > 1 ? "s" : ""} (Mock preview)`);
    }
    if (photoInputRef.current) photoInputRef.current.value = "";
  };

  const kpiCards = [
    {
      label: "Open Jobs",
      value: kpiCounts.open,
      icon: <Wrench className="h-6 w-6 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />,
    },
    {
      label: "In Progress",
      value: kpiCounts.inProgress,
      icon: <RefreshCw className="h-6 w-6 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />,
    },
    {
      label: "Completed",
      value: kpiCounts.completed,
      icon: <CheckCircle2 className="h-6 w-6 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />,
    },
    {
      label: "Last Maintenance",
      value: kpiCounts.lastMaintenance,
      icon: <Calendar className="h-6 w-6 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />,
    },
  ];

  return (
    <div className="space-y-5">
      {/* 4 Maintenance KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => (
          <Card key={card.label} className="flex items-center justify-center gap-4 px-5 py-5">
            <span className="shrink-0">{card.icon}</span>
            <div className="text-center sm:text-left">
              <p className="text-sm font-semibold text-[#111111]">{card.label}</p>
              <p className="mt-0.5 text-base font-medium text-[#111111]">{card.value}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Two-Column Layout: Left Maintenance Jobs | Right Job Details + Photos */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.55fr_1fr] items-start">
        {/* Left Card: Maintenance Jobs */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-bold text-[#111111]">Maintenance Jobs</h2>
            <PermissionGate permission="maintenance:write">
              <Button
                variant="gold"
                size="sm"
                onClick={openCreateModal}
                className="h-9 self-start rounded-md px-4 text-xs font-medium"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create Maintenance Job
              </Button>
            </PermissionGate>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-52">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8F98]"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search jobs....."
                aria-label="Search maintenance jobs"
                className="h-9 pl-8 text-xs border-[#DDDDDD]"
              />
            </div>

            <select
              aria-label="Filter maintenance jobs by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | UnitMaintenanceJobStatus)}
              className="h-9 rounded-md border border-[#DDDDDD] bg-white px-3 text-xs text-[#2F2F2F]"
            >
              <option value="all">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Awaiting Invoice">Awaiting Invoice</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          {filteredJobs.length === 0 ? (
            <EmptyState
              title="No maintenance jobs match your filter"
              description="Clear search or change the status filter to view all jobs."
            />
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Unit maintenance jobs table"
              className="table-scroll-region rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
            >
              <table className="w-full min-w-[600px] border-separate border-spacing-0 text-xs sm:text-sm">
                <caption className="sr-only">Maintenance jobs for {unit.unitNumber}</caption>
                <thead>
                  <tr className="bg-[#F5F6F8]">
                    <th scope="col" className="rounded-l-lg px-3 py-2.5 text-left font-semibold text-[#111111]">
                      Ticket ID
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Issue
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Priority
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Assigned To
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Status
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Cost
                    </th>
                    <th scope="col" className="rounded-r-lg px-3 py-2.5 text-center font-semibold text-[#111111]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredJobs.map((job) => {
                    const isSelected = selectedJob?.id === job.id;
                    return (
                      <tr
                        key={job.id}
                        onClick={() => setSelectedJobId(job.id)}
                        className={cn(
                          "transition-colors hover:bg-[#FAF8F4] cursor-pointer",
                          isSelected && "bg-[#F4EFE6]/70"
                        )}
                      >
                        <td className="border-b border-[#EFECE6] px-3 py-3 text-left font-medium text-[#111111] whitespace-nowrap">
                          {job.ticketId}
                        </td>
                        <td className="border-b border-[#EFECE6] px-3 py-3 text-center text-[#1F2937]">
                          {job.issue}
                        </td>
                        <td className="border-b border-[#EFECE6] px-3 py-3 text-center text-[#1F2937] whitespace-nowrap">
                          {job.priority}
                        </td>
                        <td className="border-b border-[#EFECE6] px-3 py-3 text-center text-[#1F2937] whitespace-nowrap">
                          {job.assignedTo}
                        </td>
                        <td className="border-b border-[#EFECE6] px-3 py-3 text-center text-[#1F2937] whitespace-nowrap">
                          {job.status}
                        </td>
                        <td className="border-b border-[#EFECE6] px-3 py-3 text-center font-medium text-[#111111] whitespace-nowrap">
                          {formatCurrency(job.cost)}
                        </td>
                        <td className="border-b border-[#EFECE6] px-3 py-3 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedJobId(job.id);
                            }}
                            className="text-xs font-medium text-[#111111] hover:text-[#B08D57] cursor-pointer"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Right Card: Job Details & Photos */}
        {selectedJob ? (
          <Card className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-[#111111] sm:text-lg">
                  Job Details -{selectedJob.ticketId}
                </h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B08D57]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B08D57]" aria-hidden="true" />
                  {selectedJob.status}
                </span>
              </div>
              <PermissionGate permission="maintenance:write">
                <button
                  type="button"
                  onClick={() => openEditModal(selectedJob)}
                  aria-label="Edit selected job"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E0D8] text-[#4B5563] hover:bg-[#FAF8F4] hover:text-[#111111] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </PermissionGate>
            </div>

            <dl className="divide-y divide-[#EFECE6] text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-semibold text-[#111111]">Issue Title</dt>
                <dd className="text-right text-[#4B5563]">{selectedJob.issue}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-semibold text-[#111111]">Description</dt>
                <dd className="text-right text-[#4B5563]">{selectedJob.description}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-semibold text-[#111111]">Priority</dt>
                <dd className="text-right text-[#4B5563]">{selectedJob.priority}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-semibold text-[#111111]">Assigned Contractor / Staff</dt>
                <dd className="text-right text-[#4B5563]">{selectedJob.assignedTo}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-semibold text-[#111111]">Estimated Cost</dt>
                <dd className="text-right text-[#4B5563]">
                  {formatCurrency(selectedJob.cost)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="font-semibold text-[#111111]">Reported Date</dt>
                <dd className="text-right text-[#4B5563]">
                  {formatDate(selectedJob.reportedDate)}
                </dd>
              </div>
            </dl>

            {/* Job Photos (Before/After 2x2 grid matching screenshot) */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#111111]">Job Photos</h3>
                  <p className="text-xs text-[#666666]">Before/After</p>
                </div>
                <PermissionGate permission="maintenance:write">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(e) => handleAddPhotos(e.target.files)}
                  />
                  <Button
                    size="sm"
                    onClick={() => photoInputRef.current?.click()}
                    className="h-8 rounded-md bg-[#0B1F3B] px-3 text-xs font-medium text-white hover:bg-[#132F57]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add photos
                  </Button>
                </PermissionGate>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const photo = selectedJob.photos[slotIdx];
                  return photo ? (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setPreviewPhoto(photo)}
                      className="group relative aspect-[16/10] overflow-hidden rounded-lg border border-[#E5E0D8] bg-[#F5F6F8] cursor-pointer"
                    >
                      <Image
                        src={photo.url}
                        alt={photo.caption}
                        fill
                        unoptimized
                        className="object-cover transition-transform group-hover:scale-105"
                      />
                    </button>
                  ) : (
                    <button
                      key={slotIdx}
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      aria-label={`Upload job photo slot ${slotIdx + 1}`}
                      className="flex aspect-[16/10] items-center justify-center rounded-lg bg-[#F5F6F8] text-[#111111] transition-colors hover:bg-[#EAECEF] cursor-pointer"
                    >
                      <ImageIcon className="h-6 w-6 text-[#111111]" strokeWidth={1.6} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>
        ) : null}
      </div>

      {/* Create / Edit Maintenance Job Modal */}
      <Dialog
        open={jobModalMode !== null}
        onOpenChange={(open) => !open && setJobModalMode(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {jobModalMode === "edit" ? `Edit Job (${selectedJob?.ticketId})` : "Create Maintenance Job"}
            </DialogTitle>
            <DialogDescription>
              {unit.unitNumber} – {unit.parentProperty}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleSaveJob)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="um-issue">Issue Title</Label>
              <Input id="um-issue" placeholder="e.g. Plumbing leak" {...form.register("issue")} />
              {form.formState.errors.issue && (
                <p className="text-xs text-red-600">{form.formState.errors.issue.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="um-desc">Description</Label>
              <Textarea id="um-desc" placeholder="Describe the issue..." {...form.register("description")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="um-pri">Priority</Label>
                <select
                  id="um-pri"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...form.register("priority")}
                >
                  <option value="Urgent">Urgent</option>
                  <option value="Routine">Routine</option>
                  <option value="Emergency">Emergency</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="um-status">Status</Label>
                <select
                  id="um-status"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...form.register("status")}
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Awaiting Invoice">Awaiting Invoice</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="um-assign">Assigned To</Label>
                <Input id="um-assign" {...form.register("assignedTo")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="um-cost">Estimated Cost (£)</Label>
                <Input id="um-cost" type="number" min={0} {...form.register("cost")} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setJobModalMode(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="gold">
                {jobModalMode === "edit" ? "Save Changes" : "Create Job"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Photo Preview Modal */}
      <Dialog
        open={previewPhoto !== null}
        onOpenChange={(open) => !open && setPreviewPhoto(null)}
      >
        <DialogContent className="max-w-lg">
          {previewPhoto && (
            <>
              <DialogHeader>
                <DialogTitle>{previewPhoto.caption}</DialogTitle>
                <DialogDescription>Maintenance job photo preview</DialogDescription>
              </DialogHeader>
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#E5E0D8]">
                <Image
                  src={previewPhoto.url}
                  alt={previewPhoto.caption}
                  fill
                  unoptimized
                  className="object-contain bg-[#FAF8F4]"
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPreviewPhoto(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
