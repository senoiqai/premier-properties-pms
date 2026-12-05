"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ExternalLink,
  FileText,
  KeyRound,
  Plus,
  RotateCcw,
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
import { ConfirmDialog } from "@/components/dialogs/confirm-dialog";
import { PermissionGate } from "@/components/shared/permission-gate";
import {
  getInitialMaintenanceKeysData,
  type PropertyInspectionRecord,
  type PropertyInspectionStatus,
  type PropertyKeyInfo,
} from "@/features/properties/maintenance-keys/types";
import type { Property } from "@/types/entities";
import { cn, formatDate } from "@/lib/utils";

const signOutSchema = z.object({
  recipient: z.string().min(2, "Recipient name is required"),
  expectedReturnDate: z.string().min(1, "Expected return date is required"),
  notes: z.string().optional(),
});

type SignOutValues = z.infer<typeof signOutSchema>;

const logInspectionSchema = z.object({
  inspectionDate: z.string().min(1, "Inspection date is required"),
  inspector: z.string().min(2, "Inspector name is required"),
  status: z.enum(["Completed", "Scheduled", "Due"]),
  type: z.string().optional(),
  notes: z.string().optional(),
});

type LogInspectionValues = z.infer<typeof logInspectionSchema>;

function getInspectionStatusClass(status: PropertyInspectionStatus): string {
  switch (status) {
    case "Completed":
      return "text-[#2E7D32] font-medium";
    case "Due":
      return "text-[#C62828] font-medium";
    default:
      return "text-[#1F2937] font-medium";
  }
}

function KeyInformationCard({
  keyInfo,
  onSignOutClick,
  onReturnClick,
}: {
  keyInfo: PropertyKeyInfo;
  onSignOutClick: () => void;
  onReturnClick: () => void;
}) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-[#DDDDDD] bg-white p-5">
      <div>
        <div className="mb-4 flex items-center gap-2.5">
          <KeyRound className="h-5 w-5 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />
          <h3 className="text-lg font-bold text-[#111111]">Key Information</h3>
        </div>

        <dl className="divide-y divide-[#EFECE6] text-sm">
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="font-semibold text-[#111111]">Key Tag Number</dt>
            <dd className="font-mono text-right text-[#4B5563]">{keyInfo.keyTagNumber}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="font-semibold text-[#111111]">Key Status</dt>
            <dd
              className={cn(
                "text-right font-medium",
                keyInfo.keyStatus === "In Office"
                  ? "text-[#4B5563]"
                  : keyInfo.keyStatus === "Signed Out"
                    ? "text-[#D99B26]"
                    : "text-[#C62828]"
              )}
            >
              {keyInfo.keyStatus}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="font-semibold text-[#111111]">Currently With</dt>
            <dd className="text-right text-[#4B5563]">{keyInfo.currentlyWith ?? "–"}</dd>
          </div>
        </dl>
      </div>

      <PermissionGate permission="keys:write">
        <div className="mt-4 flex flex-wrap items-center gap-3 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onSignOutClick}
            className="h-9 flex-1 border-[#DDDDDD] px-3.5 text-xs font-semibold text-[#111111] sm:text-sm"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            Sign Out Key
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onReturnClick}
            disabled={keyInfo.keyStatus === "In Office"}
            className="h-9 flex-1 border-[#DDDDDD] px-3.5 text-xs font-semibold text-[#111111] sm:text-sm"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Return Key
          </Button>
        </div>
      </PermissionGate>
    </div>
  );
}

function InspectionRecordsTable({
  inspections,
  onLogInspectionClick,
  onSelectInspection,
}: {
  inspections: PropertyInspectionRecord[];
  onLogInspectionClick: () => void;
  onSelectInspection: (record: PropertyInspectionRecord) => void;
}) {
  return (
    <div className="rounded-xl border border-[#DDDDDD] bg-white p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FileText className="h-5 w-5 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />
          <h3 className="text-lg font-bold text-[#111111]">Inspection Records</h3>
        </div>

        <PermissionGate permission="inspections:write">
          <Button
            variant="gold"
            size="sm"
            onClick={onLogInspectionClick}
            className="h-9 rounded-md px-4 font-medium"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Log Inspection
          </Button>
        </PermissionGate>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Property inspection records table"
        className="table-scroll-region rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
      >
        <table className="w-full min-w-[440px] border-separate border-spacing-0 text-sm">
          <caption className="sr-only">Inspection records</caption>
          <thead>
            <tr className="bg-[#F5F6F8]">
              <th scope="col" className="rounded-l-lg px-4 py-3 text-left text-xs font-semibold text-[#111111]">
                Inspection Date
              </th>
              <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#111111]">
                Inspector
              </th>
              <th scope="col" className="rounded-r-lg px-4 py-3 text-right text-xs font-semibold text-[#111111]">
                Inspector
              </th>
            </tr>
          </thead>
          <tbody>
            {inspections.map((record) => (
              <tr
                key={record.id}
                onClick={() => onSelectInspection(record)}
                className="transition-colors hover:bg-[#FAF8F4] cursor-pointer"
              >
                <td className="border-b border-[#EFECE6] px-4 py-3.5 text-left font-medium text-[#111111] whitespace-nowrap">
                  {formatDate(record.inspectionDate)}
                </td>
                <td className="border-b border-[#EFECE6] px-4 py-3.5 text-center text-[#1F2937] whitespace-nowrap">
                  {record.inspector}
                </td>
                <td className="border-b border-[#EFECE6] px-4 py-3.5 text-right whitespace-nowrap">
                  <span className={getInspectionStatusClass(record.status)}>
                    {record.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface MaintenanceKeysTabProps {
  property: Property;
}

export function MaintenanceKeysTab({ property }: MaintenanceKeysTabProps) {
  const initial = getInitialMaintenanceKeysData(property.id);
  const [keyInfo, setKeyInfo] = useState<PropertyKeyInfo>(() => initial.keyInfo);
  const [inspections, setInspections] = useState<PropertyInspectionRecord[]>(
    () => initial.inspections
  );

  const [signOutOpen, setSignOutOpen] = useState(false);
  const [returnConfirmOpen, setReturnConfirmOpen] = useState(false);
  const [logInspectionOpen, setLogInspectionOpen] = useState(false);
  const [selectedInspection, setSelectedInspection] =
    useState<PropertyInspectionRecord | null>(null);

  const signOutForm = useForm<SignOutValues>({
    resolver: zodResolver(signOutSchema),
    defaultValues: {
      recipient: "",
      expectedReturnDate: "2026-12-08",
      notes: "",
    },
  });

  const inspectionForm = useForm<LogInspectionValues>({
    resolver: zodResolver(logInspectionSchema),
    defaultValues: {
      inspectionDate: "2026-12-12",
      inspector: "",
      status: "Scheduled",
      type: "Routine Inspection",
      notes: "",
    },
  });

  const handleConfirmSignOut = (values: SignOutValues) => {
    setKeyInfo((prev) => ({
      ...prev,
      keyStatus: "Signed Out",
      currentlyWith: values.recipient.trim(),
      signedOutDate: new Date().toISOString().slice(0, 10),
      expectedReturnDate: values.expectedReturnDate,
      notes: values.notes,
    }));
    signOutForm.reset();
    setSignOutOpen(false);
    toast.success(`${keyInfo.keyTagNumber} signed out to ${values.recipient.trim()} (Mock preview)`);
  };

  const handleConfirmReturn = () => {
    setKeyInfo((prev) => ({
      ...prev,
      keyStatus: "In Office",
      currentlyWith: null,
      signedOutDate: null,
      expectedReturnDate: null,
    }));
    setReturnConfirmOpen(false);
    toast.success(`${keyInfo.keyTagNumber} returned to office (Mock preview)`);
  };

  const handleLogInspection = (values: LogInspectionValues) => {
    const created: PropertyInspectionRecord = {
      id: `pins-${inspections.length + 1}-${values.inspectionDate}`,
      inspectionDate: values.inspectionDate,
      inspector: values.inspector.trim(),
      status: values.status,
      type: values.type?.trim() || "Routine Inspection",
      notes: values.notes?.trim() || "Logged via Maintenance & Keys tab.",
    };
    setInspections((prev) => [created, ...prev]);
    inspectionForm.reset();
    setLogInspectionOpen(false);
    toast.success(`Inspection logged for ${formatDate(created.inspectionDate)} (Mock preview)`);
  };

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      {/* Header Row */}
      <div>
        <div className="flex items-center gap-2">
          <Wrench className="h-5 w-5 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />
          <h2 className="text-lg font-bold tracking-tight text-[#111111] sm:text-xl">
            Maintenance &amp; Keys
          </h2>
        </div>
        <p className="mt-1 text-xs text-[#666666] sm:text-[13px]">
          Manage property keys and inspection records.
        </p>
      </div>

      {/* Side-by-side cards matching Maintenance & Keys screenshot */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.45fr]">
        <KeyInformationCard
          keyInfo={keyInfo}
          onSignOutClick={() => setSignOutOpen(true)}
          onReturnClick={() => setReturnConfirmOpen(true)}
        />
        <InspectionRecordsTable
          inspections={inspections}
          onLogInspectionClick={() => setLogInspectionOpen(true)}
          onSelectInspection={setSelectedInspection}
        />
      </div>

      {/* Sign Out Key Modal */}
      <Dialog open={signOutOpen} onOpenChange={setSignOutOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Sign Out Key ({keyInfo.keyTagNumber})</DialogTitle>
            <DialogDescription>
              Record recipient and return details for {property.title}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={signOutForm.handleSubmit(handleConfirmSignOut)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mk-recipient">Recipient Name</Label>
              <Input
                id="mk-recipient"
                placeholder="e.g. John Smith (Inspector)"
                {...signOutForm.register("recipient")}
              />
              {signOutForm.formState.errors.recipient && (
                <p className="text-xs text-red-600">{signOutForm.formState.errors.recipient.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mk-return">Expected Return Date</Label>
              <Input id="mk-return" type="date" {...signOutForm.register("expectedReturnDate")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mk-notes">Notes (Optional)</Label>
              <Textarea id="mk-notes" placeholder="Purpose of key handover..." {...signOutForm.register("notes")} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSignOutOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="gold">
                Confirm Sign-Out
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Return Key Confirmation Dialog */}
      <ConfirmDialog
        open={returnConfirmOpen}
        onOpenChange={setReturnConfirmOpen}
        title={`Return ${keyInfo.keyTagNumber}?`}
        description={`Confirm that ${keyInfo.keyTagNumber} (currently with ${keyInfo.currentlyWith ?? "holder"}) has been returned to the branch office.`}
        confirmLabel="Confirm Return"
        onConfirm={handleConfirmReturn}
      />

      {/* Log Inspection Modal */}
      <Dialog open={logInspectionOpen} onOpenChange={setLogInspectionOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Log Inspection</DialogTitle>
            <DialogDescription>
              Add a new inspection record for {property.title}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={inspectionForm.handleSubmit(handleLogInspection)} className="space-y-4">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="mk-idate">Inspection Date</Label>
                <Input id="mk-idate" type="date" {...inspectionForm.register("inspectionDate")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mk-istatus">Status</Label>
                <select
                  id="mk-istatus"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...inspectionForm.register("status")}
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Due">Due</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mk-inspector">Inspector</Label>
              <Input
                id="mk-inspector"
                placeholder="e.g. Sarah Jones"
                {...inspectionForm.register("inspector")}
              />
              {inspectionForm.formState.errors.inspector && (
                <p className="text-xs text-red-600">{inspectionForm.formState.errors.inspector.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mk-itype">Inspection Type</Label>
              <Input id="mk-itype" {...inspectionForm.register("type")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mk-inotes">Notes</Label>
              <Textarea id="mk-inotes" placeholder="Inspection observations..." {...inspectionForm.register("notes")} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setLogInspectionOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="gold">
                Save Inspection
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Inspection Details Read-Only Modal */}
      <Dialog
        open={selectedInspection !== null}
        onOpenChange={(open) => !open && setSelectedInspection(null)}
      >
        <DialogContent className="max-w-md">
          {selectedInspection && (
            <>
              <DialogHeader>
                <DialogTitle>Inspection Details</DialogTitle>
                <DialogDescription>{property.title}</DialogDescription>
              </DialogHeader>
              <dl className="divide-y divide-[#EFECE6] text-sm">
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Inspection Date</dt>
                  <dd className="font-semibold text-[#111111]">
                    {formatDate(selectedInspection.inspectionDate)}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Inspector</dt>
                  <dd className="font-medium text-[#111111]">{selectedInspection.inspector}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Type</dt>
                  <dd className="text-[#111111]">{selectedInspection.type}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Status</dt>
                  <dd className={getInspectionStatusClass(selectedInspection.status)}>
                    {selectedInspection.status}
                  </dd>
                </div>
                <div className="py-2.5">
                  <dt className="text-[#666666]">Notes</dt>
                  <dd className="mt-1 text-[#2F2F2F]">{selectedInspection.notes}</dd>
                </div>
              </dl>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedInspection(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
