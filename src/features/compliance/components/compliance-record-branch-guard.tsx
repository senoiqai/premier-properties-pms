"use client";

import React from "react";
import { BranchAccessRestricted } from "@/components/shared/branch-access-restricted";
import { useComplianceStore } from "@/features/compliance/context/compliance-store-context";
import {
  COMPLIANCE_BRANCHES,
  type ComplianceBranch,
} from "@/features/compliance/data/compliance-module-data";
import { useBranch } from "@/hooks/use-branch";

/**
 * Fail-closed mapping from canonical branch IDs to legacy Compliance regional labels.
 *
 * IMPORTANT:
 * - Cross-branch Directors (`canAccessAllBranches === true`) retain access to all regions.
 * - `br-essex` (Aymont Property) maps safely to `"Essex"`.
 * - `br-east` (Premier Properties Stratford) and `br-north` (Premier Properties Woodford)
 *   are NOT mapped to `"London"` because the regional `"London"` records cannot be reliably
 *   attributed to Stratford vs. Woodford without risking cross-branch exposure.
 */
export function getAccessibleComplianceBranches(
  accessibleBranchIds: string[],
  canAccessAllBranches: boolean,
  hasBranchAssignment: boolean,
  accessibleBranchNames?: string[]
): ComplianceBranch[] {
  if (!hasBranchAssignment) return [];
  if (accessibleBranchNames && accessibleBranchNames.length > 0) {
    return Array.from(new Set(accessibleBranchNames));
  }
  if (canAccessAllBranches) return [...COMPLIANCE_BRANCHES];
  const allowed = new Set<ComplianceBranch>();
  for (const id of accessibleBranchIds) {
    if (id === "br-essex") allowed.add("Essex");
  }
  return COMPLIANCE_BRANCHES.filter((b) => allowed.has(b));
}

/**
 * Enforces fail-closed branch scoping on all `/compliance/[recordId]/*` routes
 * so direct URL entry cannot expose compliance records from inaccessible branches.
 */
export function ComplianceRecordBranchGuard({
  recordId,
  children,
}: {
  recordId: string;
  children: React.ReactNode;
}) {
  const { getRecordById } = useComplianceStore();
  const { accessibleBranches, canAccessAllBranches, hasBranchAssignment } = useBranch();
  const record = getRecordById(recordId);

  if (!record) return <>{children}</>;

  const allowedBranchIds = accessibleBranches.map((b) => b.id);
  if (record.branchId && allowedBranchIds.includes(record.branchId)) {
    return <>{children}</>;
  }

  const allowedBranches = getAccessibleComplianceBranches(
    allowedBranchIds,
    canAccessAllBranches,
    hasBranchAssignment,
    accessibleBranches.map((b) => b.name)
  );

  if (!allowedBranches.includes(record.branch)) {
    return <BranchAccessRestricted resourceType="property" />;
  }

  return <>{children}</>;
}
