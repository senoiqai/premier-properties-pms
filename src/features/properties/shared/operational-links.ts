import {
  INITIAL_MAINTENANCE_JOBS,
  type MaintenanceJobRecord,
} from "@/features/maintenance/data/maintenance-module-data";
import { resolveCrossModulePropertyLink } from "@/features/properties/shared/resolve-property-link";
import type { CanonicalPortfolioStore } from "@/types/entities";
import { CANONICAL_PORTFOLIO_STORE } from "@/services/migration";

const STAFF_INSPECTION_SUBTYPES = new Set<string>([
  "Routine Quarterly",
  "Move-In Inventory",
  "Move-Out Check",
  "HMO Safety",
  "Mid-Term",
]);

/**
 * Returns Maintenance Module jobs whose physical street address AND UK postcode
 * match the given canonical BuildingGroup via `resolveCrossModulePropertyLink`.
 *
 * Safeguards:
 * - Never matches by legacy `propertyId` alone (`prop-001`..`prop-006` collide across modules).
 * - Never matches by street name without an exact postcode match.
 * - Keeps unresolved maintenance properties (e.g. 72 Forest Lane, 10 Victoria Road,
 *   28 Station View) strictly unlinked.
 */
export function getVerifiedMaintenanceModuleJobsForBuilding(
  buildingGroupId: string | null | undefined,
  store: CanonicalPortfolioStore = CANONICAL_PORTFOLIO_STORE
): MaintenanceJobRecord[] {
  if (!buildingGroupId) return [];
  return INITIAL_MAINTENANCE_JOBS.filter((job) => {
    const resolution = resolveCrossModulePropertyLink(
      { propertyName: job.propertyName, postcode: job.postcode },
      store
    );
    return (
      resolution.resolved &&
      resolution.targetKind === "building_overview" &&
      resolution.canonicalId === buildingGroupId
    );
  });
}

/**
 * Returns Maintenance Module jobs whose physical street address AND UK postcode
 * match a standalone canonical RentableProperty (one with no parent BuildingGroup).
 */
export function getVerifiedMaintenanceModuleJobsForStandaloneProperty(
  propertyId: string,
  hasBuildingGroup: boolean,
  store: CanonicalPortfolioStore = CANONICAL_PORTFOLIO_STORE
): MaintenanceJobRecord[] {
  if (hasBuildingGroup) return [];
  return INITIAL_MAINTENANCE_JOBS.filter((job) => {
    const resolution = resolveCrossModulePropertyLink(
      { propertyName: job.propertyName, postcode: job.postcode },
      store
    );
    return (
      resolution.resolved &&
      resolution.targetKind === "property_details" &&
      resolution.canonicalId === propertyId
    );
  });
}

function formatGBPExact(amount: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

/**
 * Formats a Maintenance Module job's cost following the Stage M1 convention:
 * - Final invoice amount when submitted
 * - Estimated cost prefixed with "Est." when no invoice is submitted
 * - "Not set" when neither is available
 */
export function formatMaintenanceModuleJobCost(job: MaintenanceJobRecord): {
  label: string;
  isInvoiceFinal: boolean;
  isEstimate: boolean;
} {
  if (job.invoiceSubmitted && job.invoice) {
    return {
      label: formatGBPExact(job.invoice.finalAmount),
      isInvoiceFinal: true,
      isEstimate: false,
    };
  }
  if (job.estimatedCost != null) {
    return {
      label: `Est. ${formatGBPExact(job.estimatedCost)}`,
      isInvoiceFinal: false,
      isEstimate: true,
    };
  }
  return {
    label: "Not set",
    isInvoiceFinal: false,
    isEstimate: false,
  };
}

/**
 * Preserves the Stage 1A inspection source distinction:
 * only existing staff inspection subtypes are classified as "Staff Inspection".
 * Tenant questionnaires are never fabricated.
 */
export function isVerifiedStaffInspectionSubtype(type: string): boolean {
  return STAFF_INSPECTION_SUBTYPES.has(type);
}

export function buildMaintenanceJobHref(jobId: string): string {
  return `/maintenance/${encodeURIComponent(jobId)}`;
}

export function buildInspectionReviewHref(inspectionRecordId: string): string {
  return `/maintenance/inspections?review=${encodeURIComponent(inspectionRecordId)}`;
}

export function buildKeyRegisterHref(keyTag: string): string {
  return `/maintenance/keys?keyTag=${encodeURIComponent(keyTag)}`;
}
