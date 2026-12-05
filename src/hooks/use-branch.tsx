"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { adminService } from "@/services/api";
import type { Branch } from "@/types/entities";

interface BranchContextValue {
  branches: Branch[];
  activeBranchId: string;
  activeBranchName: string;
  setActiveBranchId: (branchId: string) => void;
  isLoading: boolean;
}

const BranchContext = createContext<BranchContextValue | null>(null);

export function BranchProvider({ children }: { children: React.ReactNode }) {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string>("all");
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
