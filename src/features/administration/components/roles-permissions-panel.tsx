"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  Building2,
  Check,
  Coins,
  FileCheck2,
  Folder,
  Home,
  Info,
  Layers,
  RotateCcw,
  Save,
  Settings,
  ShieldAlert,
  User,
  Users,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dialogs/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useAdminStore } from "@/features/administration/context/admin-store-context";
import {
  ADMIN_ROLES,
  PERMISSION_ACTIONS,
  PERMISSION_MODULES,
  ROLE_LABEL_MAP,
  type AdminRoleKey,
  type PermissionAction,
  type PermissionModuleKey,
  type PermissionRowState,
} from "@/features/administration/data/admin-module-data";
import { cn } from "@/lib/utils";

const MODULE_ICONS: Record<PermissionModuleKey, React.ComponentType<{ className?: string }>> = {
  dashboard: Home,
  properties: Building2,
  units: Layers,
  tenants: Users,
  landlords: User,
  maintenance: Wrench,
  compliance: FileCheck2,
  finance: Coins,
  reports: BarChart3,
  files: Folder,
  administration: Settings,
};

function cloneRoleGrid(
  source: Record<PermissionModuleKey, PermissionRowState>
): Record<PermissionModuleKey, PermissionRowState> {
  const copy = {} as Record<PermissionModuleKey, PermissionRowState>;
  for (const mod of PERMISSION_MODULES) {
    copy[mod.key] = { ...source[mod.key] };
  }
  return copy;
}

function gridsEqual(
  a: Record<PermissionModuleKey, PermissionRowState>,
  b: Record<PermissionModuleKey, PermissionRowState>
): boolean {
  for (const mod of PERMISSION_MODULES) {
    for (const act of PERMISSION_ACTIONS) {
      if (a[mod.key][act.key] !== b[mod.key][act.key]) {
        return false;
      }
    }
  }
  return true;
}

interface RoleMatrixEditorProps {
  role: AdminRoleKey;
  savedGrid: Record<PermissionModuleKey, PermissionRowState>;
  draft: Record<PermissionModuleKey, PermissionRowState>;
  justSaved: boolean;
  isDirty: boolean;
  onToggle: (moduleKey: PermissionModuleKey, actionKey: PermissionAction) => void;
  onReset: () => void;
  onSave: () => void;
}

function RoleMatrixEditor({
  role,
  savedGrid,
  draft,
  justSaved,
  isDirty,
  onToggle,
  onReset,
  onSave,
}: RoleMatrixEditorProps) {
  const roleMeta = ADMIN_ROLES.find((r) => r.key === role);

  return (
    <div className="space-y-4">
      {/* Unsaved Changes Warning Banner */}
      {isDirty && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-xl border border-[#FDE68A] bg-[#FEF3C7]/75 px-4 py-3 text-sm text-[#92400E] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
            <span>
              You have unsaved permission changes for{" "}
              <strong className="font-semibold text-[#78350F]">{ROLE_LABEL_MAP[role]}</strong>.
              Save or reset before switching roles.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onReset}
              className="h-8 border-[#F59E0B]/40 bg-white text-xs text-[#92400E] hover:bg-[#FFFBEB]"
            >
              Discard
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onSave}
              className="h-8 bg-[#102541] text-xs text-white hover:bg-[#19365E]"
            >
              Save Changes
            </Button>
          </div>
        </div>
      )}

      {/* Info row + Reset/Save controls matching screenshot */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-sm text-[#64748B]">
          <Info className="h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true" />
          <span>Permissions are configured separately for each role.</span>
          {isDirty && (
            <span className="inline-flex items-center rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#D97706]">
              Unsaved changes
            </span>
          )}
          {!isDirty && justSaved && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#16A34A]">
              <Check className="h-3 w-3" aria-hidden="true" />
              Saved
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={onReset}
            disabled={!isDirty}
            className="h-9 border-[#DCD6CC] bg-white text-[#252B35] hover:bg-[#FAF8F4]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Changes
          </Button>
          <Button
            type="button"
            onClick={onSave}
            disabled={!isDirty}
            className="h-9 bg-[#102541] text-white hover:bg-[#19365E]"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save Changes
          </Button>
        </div>
      </div>

      {/* Role description + frontend disclaimer */}
      {roleMeta && (
        <div className="flex flex-col gap-1.5 rounded-xl border border-[#E5E7EB] bg-white/80 px-4 py-3 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="font-semibold text-[#102541]">{roleMeta.label}:</span>{" "}
            {roleMeta.shortDescription}
          </div>
          <span className="inline-flex items-center gap-1.5 shrink-0 text-[11px] text-[#64748B]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
            UI preview configuration — API authorization is enforced server-side
          </span>
        </div>
      )}

      {/* Permission Matrix Card */}
      <Card className="overflow-hidden border-[#E5E7EB] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F1F3F6]">
                <th
                  scope="col"
                  className="px-5 py-3.5 text-sm font-semibold text-[#102541]"
                >
                  Module
                </th>
                {PERMISSION_ACTIONS.map((action) => (
                  <th
                    key={action.key}
                    scope="col"
                    className="w-28 px-4 py-3.5 text-center text-sm font-semibold text-[#102541]"
                  >
                    {action.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE4]">
              {PERMISSION_MODULES.map((mod) => {
                const Icon = MODULE_ICONS[mod.key];
                const rowState = draft[mod.key];
                return (
                  <tr
                    key={mod.key}
                    className="transition-colors hover:bg-[#FAF8F4]"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Icon
                          className="h-4 w-4 shrink-0 text-[#4B5563]"
                          aria-hidden="true"
                        />
                        <span className="text-sm font-medium text-[#252B35]">
                          {mod.label}
                        </span>
                      </div>
                    </td>
                    {PERMISSION_ACTIONS.map((action) => {
                      const checked = rowState[action.key];
                      const changed = checked !== savedGrid[mod.key][action.key];
                      return (
                        <td key={action.key} className="px-4 py-3.5 text-center">
                          <div className="flex items-center justify-center">
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => onToggle(mod.key, action.key)}
                              aria-label={`${ROLE_LABEL_MAP[role]} ${mod.label} ${action.label}`}
                              className={cn(
                                "h-4.5 w-4.5 rounded-[4px] border-[#102541]/45 data-[state=checked]:border-[#102541] data-[state=checked]:bg-[#102541]",
                                changed && "ring-2 ring-[#B8955C]/60 ring-offset-1"
                              )}
                            />
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Legend matching Screenshot 2 */}
      <div className="flex flex-wrap items-center gap-6 pt-1 text-sm text-[#252B35]">
        <div className="inline-flex items-center gap-2">
          <span
            className="inline-flex h-4.5 w-4.5 items-center justify-center rounded-[4px] bg-[#102541] text-white"
            aria-hidden="true"
          >
            <Check className="h-3 w-3 stroke-[3]" />
          </span>
          <span>= Allowed</span>
        </div>
        <div className="inline-flex items-center gap-2">
          <span
            className="inline-flex h-4.5 w-4.5 rounded-[4px] border border-[#102541]/50 bg-white"
            aria-hidden="true"
          />
          <span>= Not Allowed</span>
        </div>
      </div>
    </div>
  );
}

export function RolesPermissionsPanel({
  selectedRole,
  onSelectRole,
}: {
  selectedRole: AdminRoleKey;
  onSelectRole: (role: AdminRoleKey) => void;
}) {
  const { permissionMatrix, saveRolePermissions } = useAdminStore();
  const [draftState, setDraftState] = useState<{
    role: AdminRoleKey;
    grid: Record<PermissionModuleKey, PermissionRowState>;
  }>(() => ({
    role: selectedRole,
    grid: cloneRoleGrid(permissionMatrix[selectedRole]),
  }));
  const [justSavedRole, setJustSavedRole] = useState<AdminRoleKey | null>(null);
  const [pendingSwitchRole, setPendingSwitchRole] = useState<AdminRoleKey | null>(null);

  const activeDraft =
    draftState.role === selectedRole
      ? draftState.grid
      : cloneRoleGrid(permissionMatrix[selectedRole]);

  const savedGrid = permissionMatrix[selectedRole];
  const isDirty = useMemo(() => !gridsEqual(activeDraft, savedGrid), [activeDraft, savedGrid]);

  const handleToggle = (moduleKey: PermissionModuleKey, actionKey: PermissionAction) => {
    setJustSavedRole(null);
    const base =
      draftState.role === selectedRole
        ? draftState.grid
        : cloneRoleGrid(permissionMatrix[selectedRole]);
    setDraftState({
      role: selectedRole,
      grid: {
        ...base,
        [moduleKey]: {
          ...base[moduleKey],
          [actionKey]: !base[moduleKey][actionKey],
        },
      },
    });
  };

  const handleReset = () => {
    setDraftState({
      role: selectedRole,
      grid: cloneRoleGrid(savedGrid),
    });
    setJustSavedRole(null);
    toast.info(`Reverted unsaved permission changes for ${ROLE_LABEL_MAP[selectedRole]}.`);
  };

  const handleSave = () => {
    const next = cloneRoleGrid(activeDraft);
    saveRolePermissions(selectedRole, next);
    setDraftState({ role: selectedRole, grid: next });
    setJustSavedRole(selectedRole);
    toast.success(`Saved ${ROLE_LABEL_MAP[selectedRole]} permissions (frontend mock state).`);
  };

  const handleRequestRoleSwitch = (targetRole: AdminRoleKey) => {
    if (targetRole === selectedRole) return;
    if (isDirty) {
      setPendingSwitchRole(targetRole);
      return;
    }
    setDraftState({
      role: targetRole,
      grid: cloneRoleGrid(permissionMatrix[targetRole]),
    });
    setJustSavedRole(null);
    onSelectRole(targetRole);
  };

  const handleConfirmDiscardAndSwitch = () => {
    if (!pendingSwitchRole) return;
    const nextRole = pendingSwitchRole;
    setDraftState({
      role: nextRole,
      grid: cloneRoleGrid(permissionMatrix[nextRole]),
    });
    setJustSavedRole(null);
    setPendingSwitchRole(null);
    onSelectRole(nextRole);
  };

  return (
    <div className="space-y-5">
      {/* Role Selector Pills */}
      <div
        role="tablist"
        aria-label="Select role to configure permissions"
        className="flex flex-wrap items-center gap-2.5"
      >
        {ADMIN_ROLES.map((role) => {
          const active = selectedRole === role.key;
          return (
            <button
              key={role.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleRequestRoleSwitch(role.key)}
              className={cn(
                "rounded-lg px-4 py-2 text-sm font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8955C]",
                active
                  ? "bg-[#B8955C] text-white shadow-xs"
                  : "border border-[#E5E7EB] bg-white text-[#252B35] hover:border-[#B8955C]/60 hover:bg-[#FAF8F4]"
              )}
            >
              {role.label}
            </button>
          );
        })}
      </div>

      <RoleMatrixEditor
        role={selectedRole}
        savedGrid={savedGrid}
        draft={activeDraft}
        justSaved={justSavedRole === selectedRole}
        isDirty={isDirty}
        onToggle={handleToggle}
        onReset={handleReset}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={Boolean(pendingSwitchRole)}
        onOpenChange={(open) => {
          if (!open) setPendingSwitchRole(null);
        }}
        title="Discard Unsaved Permission Changes?"
        description={
          pendingSwitchRole
            ? `You have unsaved permission edits for ${ROLE_LABEL_MAP[selectedRole]}. Switching to ${ROLE_LABEL_MAP[pendingSwitchRole]} will discard those changes.`
            : ""
        }
        confirmLabel="Discard & Switch Role"
        destructive
        onConfirm={handleConfirmDiscardAndSwitch}
      />
    </div>
  );
}
