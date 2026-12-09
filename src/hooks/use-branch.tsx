"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getBranchDisplayName } from "@/lib/branch-display";
import { adminService } from "@/services/api";
import type { Branch } from "@/types/entities";

interface BranchContextValue {
  /** All configured branches loaded from the service. */
  branches: Branch[];
  /** Branches the currently signed-in user is permitted to access. */
  accessibleBranches: Branch[];
  /** True only when the current user is explicitly assigned cross-branch access (`branchId === "all"`). */
  canAccessAllBranches: boolean;
  /** True when the current user has an explicit branch assignment (either `"all"` or a specific branch ID). */
  hasBranchAssignment: boolean;
  /** Effective active branch ID (`"all"` only for cross-branch users, assigned branch ID for branch staff, or `""` when unassigned). */
  activeBranchId: string;
  activeBranchName: string;
  /** Updates the active branch only if the target is within the current user's accessible branch scope. */
  setActiveBranchId: (branchId: string) => void;
  /** Fail-closed check for whether the current user may view/access records belonging to `branchId`. */
  canAccessBranch: (branchId: string | null | undefined) => boolean;
  isLoading: boolean;
}

const BranchContext = createContext<BranchContextValue | null>(null);

export function BranchProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>("all");
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    adminService
      .listBranches()
      .then((data) => {
        if (active) setBranches(data);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const assignedBranchId = user?.branchId?.trim() ?? "";
  const hasBranchAssignment = Boolean(user && assignedBranchId.length > 0);
  // Fail-closed: only explicit `"all"` grants cross-branch visibility. Missing/blank branchId never grants all-branch access.
  const canAccessAllBranches = Boolean(user && assignedBranchId === "all");

  const accessibleBranches = useMemo<Branch[]>(() => {
    if (!hasBranchAssignment) return [];
    if (canAccessAllBranches) return branches;
    return branches.filter((b) => b.id === assignedBranchId);
  }, [branches, hasBranchAssignment, canAccessAllBranches, assignedBranchId]);

  const canAccessBranch = useCallback(
    (targetBranchId: string | null | undefined): boolean => {
      if (!hasBranchAssignment) return false;
      const normalizedTarget = targetBranchId?.trim() ?? "";
      if (!normalizedTarget) return false;
      if (canAccessAllBranches) return true;
      return normalizedTarget === assignedBranchId;
    },
    [hasBranchAssignment, canAccessAllBranches, assignedBranchId]
  );

  // Synchronously derive the effective branch scope so role switches or initial renders never flash inaccessible data.
  const activeBranchId = useMemo<string>(() => {
    if (!hasBranchAssignment) return "";
    if (!canAccessAllBranches) return assignedBranchId;
    if (selectedBranchId === "all") return "all";
    if (branches.length === 0) return selectedBranchId;
    return branches.some((b) => b.id === selectedBranchId) ? selectedBranchId : "all";
  }, [hasBranchAssignment, canAccessAllBranches, assignedBranchId, selectedBranchId, branches]);

  const setActiveBranchId = useCallback(
    (nextBranchId: string) => {
      const normalized = nextBranchId.trim();
      if (!hasBranchAssignment) return;
      if (normalized === "all") {
        if (!canAccessAllBranches) return;
        setSelectedBranchId("all");
        return;
      }
      if (!canAccessBranch(normalized)) return;
      setSelectedBranchId(normalized);
    },
    [hasBranchAssignment, canAccessAllBranches, canAccessBranch]
  );

  const activeBranchName = useMemo<string>(() => {
    if (!hasBranchAssignment) return "No Branch Assigned";
    if (activeBranchId === "all") return "All Branches";
    const matched =
      accessibleBranches.find((b) => b.id === activeBranchId) ??
      branches.find((b) => b.id === activeBranchId);
    return getBranchDisplayName(
      activeBranchId,
      matched?.name ?? user?.branchName ?? "Assigned Branch"
    );
  }, [hasBranchAssignment, activeBranchId, accessibleBranches, branches, user]);

  return (
    <BranchContext.Provider
      value={{
        branches,
        accessibleBranches,
        canAccessAllBranches,
        hasBranchAssignment,
        activeBranchId,
        activeBranchName,
        setActiveBranchId,
        canAccessBranch,
        isLoading,
      }}
    >
      {children}
    </BranchContext.Provider>
  );
}

export function useBranch(): BranchContextValue {
  const ctx = useContext(BranchContext);
  if (!ctx) {
    throw new Error("useBranch must be used within BranchProvider");
  }
  return ctx;
}
