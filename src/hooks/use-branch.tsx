"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useAuth } from "@/hooks/use-auth";
import { getBranchDisplayName } from "@/lib/branch-display";
import { adminService } from "@/services/api";
import type { Branch } from "@/types/entities";

interface BranchContextValue {
  branches: Branch[];
  accessibleBranches: Branch[];
  canAccessAllBranches: boolean;
  hasBranchAssignment: boolean;
  activeBranchId: string;
  activeBranchName: string;
  setActiveBranchId: (branchId: string) => void;
  canAccessBranch: (branchId: string | null | undefined) => boolean;
  refreshBranches: () => Promise<void>;
  isLoading: boolean;
}

const BranchContext = createContext<BranchContextValue | null>(null);

export function BranchProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>("all");
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load branches only after authentication is resolved.
  const refreshBranches = useCallback(async () => {
    if (!isAuthenticated) {
      setBranches([]);
      setSelectedBranchId("all");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      const data = await adminService.listBranches();
      setBranches(data);
    } catch {
      setBranches([]);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (authLoading) return;

    void refreshBranches();
  }, [authLoading, refreshBranches]);

  // Branch assignment and access permissions.
  const assignedBranchId = user?.branchId?.trim() ?? "";

  const hasBranchAssignment = Boolean(
    user && assignedBranchId.length > 0
  );

  const canAccessAllBranches = Boolean(
    user && assignedBranchId === "all"
  );

  const accessibleBranches = useMemo<Branch[]>(() => {
    if (!hasBranchAssignment) return [];

    if (canAccessAllBranches) {
      return branches;
    }

    return branches.filter(
      (branch) => branch.id === assignedBranchId
    );
  }, [
    branches,
    hasBranchAssignment,
    canAccessAllBranches,
    assignedBranchId,
  ]);

  const canAccessBranch = useCallback(
    (targetBranchId: string | null | undefined) => {
      if (!hasBranchAssignment) return false;

      const normalizedTarget = targetBranchId?.trim() ?? "";

      if (!normalizedTarget) return false;

      if (canAccessAllBranches) return true;

      return normalizedTarget === assignedBranchId;
    },
    [
      hasBranchAssignment,
      canAccessAllBranches,
      assignedBranchId,
    ]
  );

  // Resolve the active branch while enforcing assigned permissions.
  const activeBranchId = useMemo(() => {
    if (!hasBranchAssignment) return "";

    if (!canAccessAllBranches) {
      return assignedBranchId;
    }

    if (selectedBranchId === "all") {
      return "all";
    }

    if (branches.length === 0) {
      return selectedBranchId;
    }

    return branches.some(
      (branch) => branch.id === selectedBranchId
    )
      ? selectedBranchId
      : "all";
  }, [
    hasBranchAssignment,
    canAccessAllBranches,
    assignedBranchId,
    selectedBranchId,
    branches,
  ]);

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
    [
      hasBranchAssignment,
      canAccessAllBranches,
      canAccessBranch,
    ]
  );

  const activeBranchName = useMemo(() => {
    if (!hasBranchAssignment) {
      return "No Branch Assigned";
    }

    if (activeBranchId === "all") {
      return "All Branches";
    }

    const matched =
      accessibleBranches.find(
        (branch) => branch.id === activeBranchId
      ) ??
      branches.find(
        (branch) => branch.id === activeBranchId
      );

    return getBranchDisplayName(
      activeBranchId,
      matched?.name ?? user?.branchName ?? "Assigned Branch"
    );
  }, [
    hasBranchAssignment,
    activeBranchId,
    accessibleBranches,
    branches,
    user,
  ]);

  const value = useMemo<BranchContextValue>(
    () => ({
      branches,
      accessibleBranches,
      canAccessAllBranches,
      hasBranchAssignment,
      activeBranchId,
      activeBranchName,
      setActiveBranchId,
      canAccessBranch,
      refreshBranches,
      isLoading: authLoading || isLoading,
    }),
    [
      branches,
      accessibleBranches,
      canAccessAllBranches,
      hasBranchAssignment,
      activeBranchId,
      activeBranchName,
      setActiveBranchId,
      canAccessBranch,
      refreshBranches,
      authLoading,
      isLoading,
    ]
  );

  return (
    <BranchContext.Provider value={value}>
      {children}
    </BranchContext.Provider>
  );
}

export function useBranch(): BranchContextValue {
  const context = useContext(BranchContext);

  if (!context) {
    throw new Error(
      "useBranch must be used within BranchProvider"
    );
  }

  return context;
}