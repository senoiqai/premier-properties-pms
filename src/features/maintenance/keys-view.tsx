"use client";

import React, { useEffect, useMemo, useState } from "react";
import { KeyRound, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ModuleRouteTabs } from "@/components/navigation/module-tabs";
import { StatusBadge } from "@/components/shared/status-badge";
import { PermissionGate } from "@/components/shared/permission-gate";
import { ConfirmDialog } from "@/components/dialogs/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MAINTENANCE_TABS } from "@/features/maintenance/maintenance-jobs-view";
import { useBranch } from "@/hooks/use-branch";
import { keysService } from "@/services/api";
import type { KeyRecord } from "@/types/entities";
import { formatDate } from "@/lib/utils";

export function KeyRegisterView() {
  const { activeBranchId } = useBranch();
  const [keys, setKeys] = useState<KeyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [signOutTarget, setSignOutTarget] = useState<KeyRecord | null>(null);
  const [returnTarget, setReturnTarget] = useState<KeyRecord | null>(null);

  const [holderName, setHolderName] = useState("");
  const [holderRole, setHolderRole] = useState("Contractor");
  const [dueBackAt, setDueBackAt] = useState("2026-12-06");

  useEffect(() => {
    keysService
      .list(activeBranchId)
      .then(setKeys)
      .finally(() => setLoading(false));
  }, [activeBranchId]);

  const handleConfirmSignOut = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signOutTarget || !holderName.trim()) return;
    const updated = await keysService.signOut(signOutTarget.id, holderName, holderRole, dueBackAt);
    setKeys((prev) => prev.map((k) => (k.id === updated.id ? updated : k)));
    setSignOutTarget(null);
    setHolderName("");
    toast.success(`${updated.keyTag} signed out to ${updated.holderName} (Mock preview)`);
  };

  const handleConfirmReturn = async () => {
    if (!returnTarget) return;
    const updated = await keysService.returnKey(returnTarget.id);
    setKeys((prev) => prev.map((k) => (k.id === updated.id ? updated : k)));
    setReturnTarget(null);
    toast.success(`${updated.keyTag} returned to branch cabinet (Mock preview)`);
  };

  const columns = useMemo<DataTableColumn<KeyRecord>[]>(
    () => [
      {
        accessorKey: "keyTag",
        header: "Key Tag",
        cell: ({ row }) => <span className="font-mono font-semibold text-[#0B1F3B]">{row.original.keyTag}</span>,
      },
      {
        accessorKey: "propertyTitle",
        header: "Property",
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-[#0B1F3B]">{row.original.propertyTitle}</p>
            <p className="text-xs text-[#8A8F98]">{row.original.keyType} · {row.original.branchName}</p>
          </div>
        ),
      },
      {
        accessorKey: "holderName",
        header: "Current Holder",
        cell: ({ row }) => (
          <span>
            {row.original.holderName
              ? `${row.original.holderName} (${row.original.holderRole ?? "Staff"})`
              : "Branch Key Cabinet"}
          </span>
        ),
      },
      {
        accessorKey: "dueBackAt",
        header: "Due Back",
        cell: ({ row }) => <span>{formatDate(row.original.dueBackAt)}</span>,
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} showDot />,
      },
      {
        id: "actions",
        header: "Action",
        enableSorting: false,
        cell: ({ row }) => (
          <PermissionGate permission="keys:write">
            {row.original.status === "In Office" ? (
              <Button variant="outline" size="sm" onClick={() => setSignOutTarget(row.original)}>
                Sign Out
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => setReturnTarget(row.original)}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Return Key
              </Button>
            )}
          </PermissionGate>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Key Register"
        subtitle="Audit master sets, communal fobs, contractor sign-outs, and overdue key returns."
        icon={<KeyRound className="h-5 w-5" aria-hidden="true" />}
      />

      <ModuleRouteTabs items={MAINTENANCE_TABS} ariaLabel="Maintenance module sections" />

      <Card className="p-5">
        <DataTable
          data={keys}
          columns={columns}
          caption="Branch key register"
          showSearch
          searchPlaceholder="Search key tag, property, or holder..."
          isLoading={loading}
        />
      </Card>

      <Dialog open={Boolean(signOutTarget)} onOpenChange={(o) => !o && setSignOutTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sign Out {signOutTarget?.keyTag}</DialogTitle>
            <DialogDescription>{signOutTarget?.propertyTitle}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmSignOut} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="kr-holder">Recipient Name</Label>
              <Input
                id="kr-holder"
                required
                placeholder="Contractor or staff name"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="kr-role">Role</Label>
                <Input
                  id="kr-role"
                  value={holderRole}
                  onChange={(e) => setHolderRole(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="kr-due">Due Back Date</Label>
                <Input
                  id="kr-due"
                  type="date"
                  required
                  value={dueBackAt}
                  onChange={(e) => setDueBackAt(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSignOutTarget(null)}>Cancel</Button>
              <Button type="submit">Confirm Sign-Out</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(returnTarget)}
        onOpenChange={(o) => !o && setReturnTarget(null)}
        title={`Confirm Return of ${returnTarget?.keyTag ?? ""}`}
        description={`Confirm that ${returnTarget?.keyType} for ${returnTarget?.propertyTitle} has been returned to the branch key cabinet.`}
        confirmLabel="Mark Returned"
        onConfirm={handleConfirmReturn}
      />
    </div>
  );
}
