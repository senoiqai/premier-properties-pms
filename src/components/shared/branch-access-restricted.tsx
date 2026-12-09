"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBranch } from "@/hooks/use-branch";

interface BranchAccessRestrictedProps {
  /** Human-readable resource type (e.g. "property" or "building"). Never pass sensitive address details here. */
  resourceType?: "property" | "building";
}

/**
 * Calm, non-technical restricted access screen rendered when a user navigates
 * directly to a property or building URL outside their accessible branch scope.
 * Never reveals property addresses, tenants, landlords, or financial details.
 */
export function BranchAccessRestricted({
  resourceType = "property",
}: BranchAccessRestrictedProps) {
  const { activeBranchName, hasBranchAssignment } = useBranch();

  return (
    <div className="mx-auto my-12 max-w-lg rounded-xl border border-[#E5E0D8] bg-white p-8 text-center shadow-xs">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#F4EFE6] text-[#B8955C]">
        <ShieldAlert className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold text-[#102541]">Restricted Access</h2>
      <p className="mt-2 text-sm text-[#64748B]">
        {hasBranchAssignment ? (
          <>
            This {resourceType} belongs to another branch and is not accessible under your current
            branch assignment (
            <span className="font-medium text-[#252B35]">{activeBranchName}</span>).
          </>
        ) : (
          <>
            Your account does not currently have an assigned branch, so this {resourceType} cannot
            be viewed.
          </>
        )}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <Button asChild>
          <Link href="/properties">Return to Properties</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard">Return to Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
