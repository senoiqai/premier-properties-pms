"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { adminService } from "@/services/api";
import type { Branch } from "@/types/entities";

interface BranchContextValue {
  branches: Branch[];
  activeBranchId: string;
  activeBranchName: string;
  setActiveBranchId: (branchId: string) => void;
  refreshBranches: () => Promise<void>;
  isLoading: boolean;
}

const BranchContext = createContext<BranchContextValue | null>(null);

export function BranchProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string>("all");
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshBranches = useCallback(async () => {
    if (!isAuthenticated) {
      setBranches([]);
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

  const activeBranchName =
    activeBranchId === "all"
      ? "All Branches"
      : branches.find((b) => b.id === activeBranchId)?.name ?? "All Branches";

  return (
    <BranchContext.Provider
      value={{
        branches,
        activeBranchId,
        activeBranchName,
        setActiveBranchId,
        refreshBranches,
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
