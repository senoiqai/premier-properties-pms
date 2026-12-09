import { canonicalPropertiesService } from "@/services/api/canonical-properties-service";
import { getBranchDisplayName } from "@/lib/branch-display";
import type {
  BuildingGroup,
  DataProvenance,
  DerivedPropertyMetrics,
  MigrationSourceDataset,
  PropertyCategory,
  PropertyPortfolioTabStatus,
  RentableOccupancyStatus,
  RentableProperty,
  Tenant,
} from "@/types/entities";

/**
 * Pure, React-independent view-model adapter for the Units & Occupancy directory.
 *
 * Architecture & Safeguard Rules:
 * - Consumes canonical `RentableProperty` and `BuildingGroup` records (no duplicate Unit entities).
 * - Derives source-only metrics via the fail-safe default (`includeSessionPreview: false`, `includeHelperDemo: false`).
 * - Derives operational metrics via explicit `{ includeSessionPreview: true }` (still excluding `helper_generated_demo`).
 * - Preserves `null` for unavailable rent, tenant, floor/layout, and void-day fields (never fabricates values).
 * - Exposes explicit, deterministic review/provenance indicators without mutating or resolving conflicts silently.
 */

export const UNITS_DIRECTORY_PAGE_SIZE = 10;

export type UnitsStatusTabKey =
  | "All"
  | "Available"
  | "Occupied"
  | "Reserved"
  | "Under Maintenance"
  | "On Hold"
  | "Incomplete";

export type UnitsVoidDurationBucket = "any" | "1-7" | "8-14" | "15-30" | "30+";

export type UnitsDirectorySortKey =
  | "code-asc"
  | "code-desc"
  | "address-asc"
  | "rent-desc"
  | "rent-asc"
  | "void-desc"
  | "status-asc";

export type CanonicalUnitIndicatorKind =
  | "session_preview"
  | "derived_slot"
  | "possible_duplicate"
  | "conflict"
  | "incomplete_unconfirmed";

export interface CanonicalUnitIndicator {
  kind: CanonicalUnitIndicatorKind;
  label:
    | "Session Preview (Unsaved)"
    | "Derived Slot"
    | "Possible Duplicate"
    | "Conflict — Review"
    | "Incomplete / Unconfirmed";
  detail: string;
}

export interface UnitsDirectoryFilters {
  searchQuery: string;
  propertyGroupKey: string;
  branch: string;
  occupancyStatus: "all" | RentableOccupancyStatus;
  minRent: string;
  maxRent: string;
  voidDuration: UnitsVoidDurationBucket;
  reviewOnly?: boolean;
}

export const DEFAULT_UNITS_DIRECTORY_FILTERS: UnitsDirectoryFilters = {
  searchQuery: "",
  propertyGroupKey: "all",
  branch: "all",
  occupancyStatus: "all",
  minRent: "",
  maxRent: "",
  voidDuration: "any",
  reviewOnly: false,
};

export type DerivePropertyMetricsFn = (
  propertyId: string,
  options?: { includeSessionPreview?: boolean }
) => DerivedPropertyMetrics;

export interface CanonicalUnitDirectoryRow {
  // Canonical identity & preserved legacy references
  id: string;
  code: string;
  title: string;
  unitLabel: string | null;
  propertyIdNumber: string | null;
  legacyUnitId: string | null;
  legacyUnitCode: string | null;
  legacyPropertyId: string | null;

  // Building & address relationships
  buildingGroupId: string | null;
  buildingGroupCode: string | null;
  buildingGroupName: string | null;
  buildingType: string | null;
  buildingGroup: BuildingGroup | null;
  propertyGroupKey: string;
  propertyGroupLabel: string;
  streetAddress: string;
  city: string;
  postcode: string;
  fullAddress: string;

  // Branch metadata
  branchId: string;
  branchName: string;

  // Physical specification (null-preserving)
  propertyCategory: PropertyCategory;
  floor: string | null;
  roomLayout: string | null;
  floorRoomSummary: string | null;
  note: string | null;
  heroImage: string | null;

  // Occupancy & portfolio status
  occupancyStatus: RentableOccupancyStatus;
  portfolioStatus: PropertyPortfolioTabStatus;

  // Rent & void figures (null-preserving; never fabricated)
  targetRent: number | null;
  sourceRentAchieved: number | null;
  operationalRentAchieved: number | null;
  sourceVoidDays: number | null;
  operationalVoidDays: number | null;

  // Active tenancy (strictly excludes helper_generated_demo; separates source vs session preview)
  sourceTenantId: string | null;
  sourceTenantName: string | null;
  sourceTenancyType: Tenant["type"] | null;
  operationalTenantId: string | null;
  operationalTenantName: string | null;
  operationalTenancyType: Tenant["type"] | null;
  isTenantFromSessionPreview: boolean;
  isRentFromSessionPreview: boolean;

  // Provenance, review & explicit indicators
  provenance: DataProvenance;
  sourceDataset: MigrationSourceDataset;
  reviewStatus: RentableProperty["reviewStatus"];
  unresolvedIssues: string[];
  preservedSourceSnapshot: Record<string, unknown> | null;
  hasSessionPreview: boolean;
  isDerivedSlot: boolean;
  isPossibleDuplicate: boolean;
  hasContradiction: boolean;
  isIncompleteOrUnconfirmed: boolean;
  excludedHelperDemoCounts: DerivedPropertyMetrics["excludedHelperDemoCounts"];
  indicators: CanonicalUnitIndicator[];

  // Underlying canonical entities & derived metrics
  property: RentableProperty;
  sourceDerived: DerivedPropertyMetrics;
  operationalDerived: DerivedPropertyMetrics;
}

export interface PropertyGroupFilterOption {
  key: string;
  label: string;
  buildingGroupId: string | null;
  buildingType: string | null;
  propertyCount: number;
}

export interface BranchFilterOption {
  branchId: string;
  branchName: string;
}

export interface UnitsStatusCounts {
  All: number;
  Available: number;
  Occupied: number;
  Reserved: number;
  "Under Maintenance": number;
  "On Hold": number;
  Unavailable: number;
  Incomplete: number;
  needsReview: number;
  sessionPreviewCount: number;
  sourceOnlyCount: number;
}

export interface PaginatedUnitDirectoryResult {
  items: CanonicalUnitDirectoryRow[];
  safePage: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  totalItems: number;
}

const OCCUPANCY_SORT_ORDER: Record<RentableOccupancyStatus, number> = {
  Available: 1,
  Reserved: 2,
  Occupied: 3,
  "Under Maintenance": 4,
  "On Hold": 5,
  Unavailable: 6,
  Incomplete: 7,
};

function formatFullAddress(property: RentableProperty): string {
  const parts = [
    property.address.addressLine1,
    property.address.addressLine2 ?? null,
    [property.address.city, property.address.postcode].filter(Boolean).join(" ") || null,
  ].filter((part): part is string => Boolean(part && part.trim().length > 0));
  return parts.join(", ");
}

function buildFloorRoomSummary(
  floor: string | null | undefined,
  roomLayout: string | null | undefined
): string | null {
  const parts = [floor?.trim() || null, roomLayout?.trim() || null].filter(
    (p): p is string => Boolean(p)
  );
  return parts.length > 0 ? parts.join(" / ") : null;
}

function buildIndicators(params: {
  property: RentableProperty;
  sourceDerived: DerivedPropertyMetrics;
  operationalDerived: DerivedPropertyMetrics;
  hasSessionPreview: boolean;
  isDerivedSlot: boolean;
  isPossibleDuplicate: boolean;
  hasContradiction: boolean;
  isIncompleteOrUnconfirmed: boolean;
}): CanonicalUnitIndicator[] {
  const {
    property,
    hasSessionPreview,
    isDerivedSlot,
    isPossibleDuplicate,
    hasContradiction,
    isIncompleteOrUnconfirmed,
  } = params;

  const indicators: CanonicalUnitIndicator[] = [];

  if (hasSessionPreview) {
    indicators.push({
      kind: "session_preview",
      label: "Session Preview (Unsaved)",
      detail:
        property.provenance === "session_preview"
          ? "Created in the current browser session only (not persisted)."
          : "Includes temporary browser-session changes (not persisted to source data).",
    });
  }

  if (hasContradiction) {
    indicators.push({
      kind: "conflict",
      label: "Conflict — Review",
      detail:
        property.unresolvedIssues[0] ??
        "Contradictory source occupancy values preserved for manual review.",
    });
  }

  if (isPossibleDuplicate) {
    indicators.push({
      kind: "possible_duplicate",
      label: "Possible Duplicate",
      detail:
        property.unresolvedIssues.find((i) => i.toLowerCase().includes("possible duplicate")) ??
        "Possible duplicate record preserved without merging pending confirmation.",
    });
  }

  if (isDerivedSlot) {
    indicators.push({
      kind: "derived_slot",
      label: "Derived Slot",
      detail:
        property.unresolvedIssues[0] ??
        "Derived from legacy parent unit count; individual room details require confirmation.",
    });
  }

  if (isIncompleteOrUnconfirmed && !isDerivedSlot && !hasContradiction && !isPossibleDuplicate) {
    indicators.push({
      kind: "incomplete_unconfirmed",
      label: "Incomplete / Unconfirmed",
      detail:
        property.unresolvedIssues[0] ??
        "Property or linked legacy records require confirmation.",
    });
  }

  return indicators;
}

/**
 * Purely transforms a single canonical `RentableProperty` into a `CanonicalUnitDirectoryRow`.
 * Calls `deriveMetrics` twice:
 * 1. Default (`includeSessionPreview: false`) -> `sourceDerived` (strictly source-only, excludes demo & session)
 * 2. Explicit `{ includeSessionPreview: true }` -> `operationalDerived` (excludes demo, includes session preview)
 */
export function buildCanonicalUnitDirectoryRow(
  property: RentableProperty,
  buildingGroupById: ReadonlyMap<string, BuildingGroup>,
  deriveMetrics: DerivePropertyMetricsFn = (id, opts) =>
    canonicalPropertiesService.derivePropertyMetricsSync(id, opts)
): CanonicalUnitDirectoryRow {
  const buildingGroup = property.buildingGroupId
    ? buildingGroupById.get(property.buildingGroupId) ?? null
    : null;

  // 1. Fail-safe source-only metrics (excludes both helper_generated_demo and session_preview)
  const sourceDerived = deriveMetrics(property.id);

  // 2. Explicit operational opt-in metrics (excludes helper_generated_demo, includes session_preview)
  const operationalDerived = deriveMetrics(property.id, {
    includeSessionPreview: true,
  });

  const hasSessionPreview =
    property.provenance === "session_preview" || operationalDerived.hasSessionPreviewRecords;
  const isDerivedSlot = property.provenance === "derived_from_parent_unit_count";
  const isPossibleDuplicate = property.unresolvedIssues.some((issue) =>
    issue.toLowerCase().includes("possible duplicate")
  );
  const hasContradiction =
    property.reviewStatus === "contradictory_requires_review" ||
    sourceDerived.hasContradictoryData;
  const isIncompleteOrUnconfirmed =
    property.occupancyStatus === "Incomplete" ||
    property.portfolioStatus === "Incomplete" ||
    property.reviewStatus === "requires_confirmation" ||
    sourceDerived.hasUnconfirmedScopedRecords;

  const isTenantFromSessionPreview =
    operationalDerived.activeTenantId !== sourceDerived.activeTenantId ||
    operationalDerived.activeTenantName !== sourceDerived.activeTenantName;

  const isRentFromSessionPreview =
    operationalDerived.currentRentAchieved !== sourceDerived.currentRentAchieved;

  const propertyGroupKey = buildingGroup
    ? `bg:${buildingGroup.id}`
    : `addr:${property.address.addressLine1.trim().toLowerCase()}`;
  const propertyGroupLabel = buildingGroup?.name ?? property.address.addressLine1;

  const indicators = buildIndicators({
    property,
    sourceDerived,
    operationalDerived,
    hasSessionPreview,
    isDerivedSlot,
    isPossibleDuplicate,
    hasContradiction,
    isIncompleteOrUnconfirmed,
  });

  return {
    id: property.id,
    code: property.code,
    title: property.title,
    unitLabel: property.address.unitLabel ?? null,
    propertyIdNumber:
      property.propertyIdNumber ?? property.legacyRefs.legacyPropertyIdNumber ?? null,
    legacyUnitId: property.legacyRefs.legacyUnitId ?? null,
    legacyUnitCode: property.legacyRefs.legacyUnitCode ?? null,
    legacyPropertyId: property.legacyRefs.legacyPropertyId ?? null,

    buildingGroupId: property.buildingGroupId ?? null,
    buildingGroupCode: buildingGroup?.code ?? null,
    buildingGroupName: buildingGroup?.name ?? null,
    buildingType: buildingGroup?.buildingType ?? null,
    buildingGroup,
    propertyGroupKey,
    propertyGroupLabel,
    streetAddress: property.address.addressLine1,
    city: property.address.city,
    postcode: property.address.postcode,
    fullAddress: formatFullAddress(property),

    branchId: property.branchId,
    branchName: property.branchName,

    propertyCategory: property.propertyCategory,
    floor: property.floor ?? null,
    roomLayout: property.roomLayout ?? null,
    floorRoomSummary: buildFloorRoomSummary(property.floor, property.roomLayout),
    note: property.note ?? null,
    heroImage: property.heroImage ?? buildingGroup?.heroImage ?? null,

    occupancyStatus: property.occupancyStatus,
    portfolioStatus: property.portfolioStatus,

    targetRent: typeof property.targetRent === "number" ? property.targetRent : null,
    sourceRentAchieved: sourceDerived.currentRentAchieved,
    operationalRentAchieved: operationalDerived.currentRentAchieved,
    sourceVoidDays: sourceDerived.voidDays,
    operationalVoidDays: operationalDerived.voidDays,

    sourceTenantId: sourceDerived.activeTenantId,
    sourceTenantName: sourceDerived.activeTenantName,
    sourceTenancyType: sourceDerived.activeTenancyType,
    operationalTenantId: operationalDerived.activeTenantId,
    operationalTenantName: operationalDerived.activeTenantName,
    operationalTenancyType: operationalDerived.activeTenancyType,
    isTenantFromSessionPreview,
    isRentFromSessionPreview,

    provenance: property.provenance,
    sourceDataset: property.legacyRefs.sourceDataset,
    reviewStatus: property.reviewStatus,
    unresolvedIssues: [...property.unresolvedIssues],
    preservedSourceSnapshot: property.preservedSourceSnapshot
      ? { ...property.preservedSourceSnapshot }
      : null,
    hasSessionPreview,
    isDerivedSlot,
    isPossibleDuplicate,
    hasContradiction,
    isIncompleteOrUnconfirmed,
    excludedHelperDemoCounts: { ...sourceDerived.excludedHelperDemoCounts },
    indicators,

    property,
    sourceDerived,
    operationalDerived,
  };
}

/**
 * Purely transforms canonical `RentableProperty[]` and `BuildingGroup[]` into directory rows.
 * Preserves 1:1 canonical property IDs without duplicating or synthesizing Unit entities.
 */
export function buildCanonicalUnitDirectoryRows(
  properties: readonly RentableProperty[],
  buildingGroups: readonly BuildingGroup[],
  deriveMetrics: DerivePropertyMetricsFn = (id, opts) =>
    canonicalPropertiesService.derivePropertyMetricsSync(id, opts)
): CanonicalUnitDirectoryRow[] {
  const buildingGroupById = new Map<string, BuildingGroup>(
    buildingGroups.map((bg) => [bg.id, bg])
  );
  return properties.map((property) =>
    buildCanonicalUnitDirectoryRow(property, buildingGroupById, deriveMetrics)
  );
}

/**
 * Extracts deterministic Building / Property filter options from canonical rows.
 */
export function extractPropertyGroupOptions(
  rows: readonly CanonicalUnitDirectoryRow[]
): PropertyGroupFilterOption[] {
  const map = new Map<string, PropertyGroupFilterOption>();
  for (const row of rows) {
    const existing = map.get(row.propertyGroupKey);
    if (existing) {
      existing.propertyCount += 1;
    } else {
      map.set(row.propertyGroupKey, {
        key: row.propertyGroupKey,
        label: row.propertyGroupLabel,
        buildingGroupId: row.buildingGroupId,
        buildingType: row.buildingType,
        propertyCount: 1,
      });
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => a.label.localeCompare(b.label) || a.key.localeCompare(b.key)
  );
}

/**
 * Extracts deterministic Branch filter options from canonical rows.
 */
export function extractBranchOptions(
  rows: readonly CanonicalUnitDirectoryRow[]
): BranchFilterOption[] {
  const map = new Map<string, BranchFilterOption>();
  for (const row of rows) {
    if (!map.has(row.branchId)) {
      map.set(row.branchId, {
        branchId: row.branchId,
        branchName: row.branchName,
      });
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => a.branchName.localeCompare(b.branchName) || a.branchId.localeCompare(b.branchId)
  );
}

/**
 * Computes occupancy tab & review summary counts over canonical directory rows.
 */
export function computeUnitsStatusCounts(
  rows: readonly CanonicalUnitDirectoryRow[]
): UnitsStatusCounts {
  const counts: UnitsStatusCounts = {
    All: rows.length,
    Available: 0,
    Occupied: 0,
    Reserved: 0,
    "Under Maintenance": 0,
    "On Hold": 0,
    Unavailable: 0,
    Incomplete: 0,
    needsReview: 0,
    sessionPreviewCount: 0,
    sourceOnlyCount: 0,
  };

  for (const row of rows) {
    counts[row.occupancyStatus] += 1;
    if (
      row.hasContradiction ||
      row.isPossibleDuplicate ||
      row.isDerivedSlot ||
      row.isIncompleteOrUnconfirmed
    ) {
      counts.needsReview += 1;
    }
    if (row.hasSessionPreview) {
      counts.sessionPreviewCount += 1;
    }
    if (row.provenance !== "session_preview") {
      counts.sourceOnlyCount += 1;
    }
  }

  return counts;
}

/**
 * Pure filtering helper for the Units & Occupancy directory.
 * Preserves null safety: rows with `targetRent === null` or `operationalVoidDays === null`
 * are excluded only when an explicit numeric/duration bound is applied (never coerced to 0).
 */
export function filterCanonicalUnitRows(
  rows: readonly CanonicalUnitDirectoryRow[],
  statusTab: UnitsStatusTabKey,
  filters: UnitsDirectoryFilters
): CanonicalUnitDirectoryRow[] {
  const query = filters.searchQuery.trim().toLowerCase();
  const minRentParsed =
    filters.minRent.trim() !== "" ? Number(filters.minRent.trim()) : null;
  const maxRentParsed =
    filters.maxRent.trim() !== "" ? Number(filters.maxRent.trim()) : null;
  const minRentNum =
    minRentParsed !== null && Number.isFinite(minRentParsed) && minRentParsed > 0
      ? minRentParsed
      : null;
  const maxRentNum =
    maxRentParsed !== null && Number.isFinite(maxRentParsed) && maxRentParsed > 0
      ? maxRentParsed
      : null;

  return rows.filter((row) => {
    if (statusTab !== "All" && row.occupancyStatus !== statusTab) {
      return false;
    }

    if (
      filters.occupancyStatus !== "all" &&
      row.occupancyStatus !== filters.occupancyStatus
    ) {
      return false;
    }

    if (
      filters.propertyGroupKey !== "all" &&
      row.propertyGroupKey !== filters.propertyGroupKey
    ) {
      return false;
    }

    if (
      filters.branch !== "all" &&
      row.branchId !== filters.branch &&
      row.branchName !== filters.branch
    ) {
      return false;
    }

    if (minRentNum !== null) {
      if (row.targetRent === null || row.targetRent < minRentNum) {
        return false;
      }
    }

    if (maxRentNum !== null) {
      if (row.targetRent === null || row.targetRent > maxRentNum) {
        return false;
      }
    }

    if (filters.voidDuration !== "any") {
      const vd = row.operationalVoidDays;
      if (vd === null) return false;
      if (filters.voidDuration === "1-7" && !(vd >= 1 && vd <= 7)) return false;
      if (filters.voidDuration === "8-14" && !(vd >= 8 && vd <= 14)) return false;
      if (filters.voidDuration === "15-30" && !(vd >= 15 && vd <= 30)) return false;
      if (filters.voidDuration === "30+" && !(vd > 30)) return false;
    }

    if (
      filters.reviewOnly &&
      !(
        row.hasContradiction ||
        row.isPossibleDuplicate ||
        row.isDerivedSlot ||
        row.isIncompleteOrUnconfirmed
      )
    ) {
      return false;
    }

    if (query.length > 0) {
      const searchable = [
        row.code,
        row.id,
        row.title,
        row.unitLabel,
        row.streetAddress,
        row.fullAddress,
        row.postcode,
        row.buildingGroupCode,
        row.buildingGroupName,
        row.branchName,
        getBranchDisplayName(row.branchId, row.branchName),
        row.propertyCategory,
        row.floorRoomSummary,
        row.operationalTenantName,
        row.legacyUnitId,
        row.legacyUnitCode,
        row.propertyIdNumber,
      ]
        .filter((val): val is string => Boolean(val))
        .join(" ")
        .toLowerCase();

      if (!searchable.includes(query)) {
        return false;
      }
    }

    return true;
  });
}

function compareNullableNumbers(
  a: number | null,
  b: number | null,
  direction: "asc" | "desc"
): number {
  if (a === null && b === null) return 0;
  // Always keep null values last so missing rents/void days are never ordered as 0
  if (a === null) return 1;
  if (b === null) return -1;
  return direction === "asc" ? a - b : b - a;
}

/**
 * Deterministic sort over canonical directory rows (returns a new array; never mutates input).
 * Tie-breaks strictly by `(code, id)` so ordering is 100% reproducible.
 */
export function sortCanonicalUnitRows(
  rows: readonly CanonicalUnitDirectoryRow[],
  sortKey: UnitsDirectorySortKey = "code-asc"
): CanonicalUnitDirectoryRow[] {
  const copy = [...rows];
  copy.sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case "code-asc":
        cmp = a.code.localeCompare(b.code, "en", { numeric: true });
        break;
      case "code-desc":
        cmp = b.code.localeCompare(a.code, "en", { numeric: true });
        break;
      case "address-asc":
        cmp =
          a.streetAddress.localeCompare(b.streetAddress, "en", { numeric: true }) ||
          (a.unitLabel ?? "").localeCompare(b.unitLabel ?? "", "en", { numeric: true });
        break;
      case "rent-desc":
        cmp = compareNullableNumbers(a.targetRent, b.targetRent, "desc");
        break;
      case "rent-asc":
        cmp = compareNullableNumbers(a.targetRent, b.targetRent, "asc");
        break;
      case "void-desc":
        cmp = compareNullableNumbers(a.operationalVoidDays, b.operationalVoidDays, "desc");
        break;
      case "status-asc":
        cmp =
          (OCCUPANCY_SORT_ORDER[a.occupancyStatus] ?? 99) -
          (OCCUPANCY_SORT_ORDER[b.occupancyStatus] ?? 99);
        break;
    }

    if (cmp !== 0) return cmp;
    return (
      a.code.localeCompare(b.code, "en", { numeric: true }) ||
      a.id.localeCompare(b.id, "en", { numeric: true })
    );
  });
  return copy;
}

/**
 * Pure pagination helper defaulting to `UNITS_DIRECTORY_PAGE_SIZE` (10 rows/page).
 */
export function paginateCanonicalUnitRows(
  rows: readonly CanonicalUnitDirectoryRow[],
  page: number,
  pageSize: number = UNITS_DIRECTORY_PAGE_SIZE
): PaginatedUnitDirectoryResult {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const safePage = Math.min(Math.max(1, Math.floor(page)), totalPages);
  const startIndex = (safePage - 1) * safePageSize;
  const endIndex = Math.min(startIndex + safePageSize, totalItems);

  return {
    items: rows.slice(startIndex, endIndex),
    safePage,
    totalPages,
    startIndex,
    endIndex,
    totalItems,
  };
}
