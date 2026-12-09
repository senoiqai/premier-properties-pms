/**
 * Frontend-only display label alignment for canonical branch IDs and legacy
 * `MOCK_BRANCHES` labels.
 *
 * Preserves all internal branch IDs (`br-east`, `br-north`, `br-essex`),
 * property-to-branch assignments, filtering logic, and underlying mock records
 * without renaming or migrating any data records.
 */

const BRANCH_DISPLAY_NAME_BY_ID: Readonly<Record<string, string>> = {
  all: "All Branches",
  "br-east": "Premier Properties Stratford",
  "br-north": "Premier Properties Woodford",
  "br-essex": "Aymont Property",
};

const BRANCH_DISPLAY_NAME_BY_LEGACY_LABEL: Readonly<Record<string, string>> = {
  "all branches": "All Branches",
  "east london": "Premier Properties Stratford",
  "north london": "Premier Properties Woodford",
  "barking & dagenham": "Aymont Property",
};

export function getBranchDisplayName(
  branchId?: string | null,
  branchName?: string | null
): string {
  const normalizedId = branchId?.trim().toLowerCase() ?? "";
  if (normalizedId && BRANCH_DISPLAY_NAME_BY_ID[normalizedId]) {
    return BRANCH_DISPLAY_NAME_BY_ID[normalizedId];
  }

  const normalizedName = branchName?.trim().toLowerCase() ?? "";
  if (normalizedName && BRANCH_DISPLAY_NAME_BY_LEGACY_LABEL[normalizedName]) {
    return BRANCH_DISPLAY_NAME_BY_LEGACY_LABEL[normalizedName];
  }

  return branchName?.trim() || "Assigned Branch";
}
