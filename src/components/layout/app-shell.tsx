"use client";

import React from "react";
import { TopNavbar } from "@/components/layout/top-navbar";
import { IS_MOCK_MODE } from "@/lib/api-client";
import { useBranch } from "@/hooks/use-branch";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { activeBranchName, activeBranchId, setActiveBranchId } = useBranch();

  return (
    <div className="min-h-screen flex flex-col bg-[#F4EFE6] text-[#2F2F2F]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#B08D57] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <TopNavbar />

      {(IS_MOCK_MODE || activeBranchId !== "all") && (
        <div className="border-b border-[#E5E0D8] bg-[#FAF7F2]">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs text-[#6E6A63] sm:px-6">
            <div className="flex items-center gap-2">
              {IS_MOCK_MODE && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B08D57]/15 px-2.5 py-0.5 font-medium text-[#8E6F3E]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B08D57]" aria-hidden="true" />
                  Mock Data Mode — session changes are not persisted to a backend
                </span>
              )}
            </div>
            {activeBranchId !== "all" && (
              <div className="flex items-center gap-2">
                <span>
                  Filtered by branch: <strong className="text-[#0B1F3B]">{activeBranchName}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveBranchId("all")}
                  className="font-medium text-[#B08D57] hover:underline cursor-pointer"
                >
                  Show all
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6"
      >
        {children}
      </main>
    </div>
  );
}
