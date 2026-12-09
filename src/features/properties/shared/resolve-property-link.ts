import { CANONICAL_PORTFOLIO_STORE } from "@/services/migration";
import type { CanonicalPortfolioStore } from "@/types/entities";

/**
 * Input describing a property reference originating from a separate legacy
 * module catalog (Maintenance, Finance, Compliance, Landlords, Reports,
 * Documents/Files, Notifications, Administration).
 *
 * IMPORTANT:
 * Legacy module catalogs reuse colliding IDs (`prop-001`..`prop-012`) for
 * completely different physical addresses. Therefore `propertyId` is NEVER
 * accepted or trusted as a lookup key by this resolver.
 */
export interface CrossModulePropertyReference {
  /** Street address or property label from the source module (e.g. "44 Clemence Road"). */
  propertyName?: string | null;
  /** Optional multi-part address (e.g. "18 Oak Street, Stratford, London"); first segment is compared as street line. */
  address?: string | null;
  /** UK postcode from the source module when available (e.g. "RM10 9YN"). */
  postcode?: string | null;
}

export type UnresolvedPropertyLinkReason =
  | "missing_address"
  | "missing_postcode"
  | "postcode_mismatch"
  | "no_canonical_match"
  | "ambiguous_canonical_match";

export type CrossModulePropertyLinkResolution =
  | {
      resolved: true;
      href: string;
      targetKind: "building_overview" | "property_details";
      canonicalId: string;
      canonicalBranchId: string;
      canonicalName: string;
      canonicalPostcode: string;
      matchBasis: "exact_address_and_postcode";
    }
  | {
      resolved: false;
      reason: UnresolvedPropertyLinkReason;
      detail: string;
    };

function normalizeStreetLine(raw: string | null | undefined): string {
  if (!raw) return "";
  const firstSegment = raw.split(",")[0] ?? raw;
  return firstSegment.trim().replace(/\s+/g, " ").toLowerCase();
}

function normalizePostcode(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw.trim().replace(/\s+/g, "").toUpperCase();
}

/**
 * Purely resolves a cross-module property reference to a canonical `/properties/...`
 * route ONLY when BOTH the normalized street address line AND normalized UK postcode
 * match a single unambiguous canonical BuildingGroup or standalone RentableProperty.
 *
 * Safeguards:
 * - Never maps by matching legacy `propertyId` alone.
 * - Never maps by partial address similarity or street-name-only heuristics.
 * - Never invents canonical records or silently falls back to an unrelated property.
 */
export function resolveCrossModulePropertyLink(
  ref: CrossModulePropertyReference,
  store: CanonicalPortfolioStore = CANONICAL_PORTFOLIO_STORE
): CrossModulePropertyLinkResolution {
  const street = normalizeStreetLine(ref.propertyName ?? ref.address);
  if (!street) {
    return {
      resolved: false,
      reason: "missing_address",
      detail: "No physical street address is available to verify a canonical property link.",
    };
  }

  const postcode = normalizePostcode(ref.postcode);
  if (!postcode) {
    return {
      resolved: false,
      reason: "missing_postcode",
      detail:
        "No postcode is recorded on this legacy module entry, so physical property identity cannot be confirmed.",
    };
  }

  const matches: Array<{
    href: string;
    targetKind: "building_overview" | "property_details";
    canonicalId: string;
    canonicalBranchId: string;
    canonicalName: string;
    canonicalPostcode: string;
  }> = [];

  let streetMatchedWithDifferentPostcode = false;

  // 1. Check canonical BuildingGroups (multi-unit buildings / HMOs)
  for (const bg of store.buildingGroups) {
    const bgStreet = normalizeStreetLine(bg.address.addressLine1);
    const bgPostcode = normalizePostcode(bg.address.postcode);
    if (bgStreet === street) {
      if (bgPostcode === postcode) {
        matches.push({
          href: `/properties/${bg.id}`,
          targetKind: "building_overview",
          canonicalId: bg.id,
          canonicalBranchId: bg.branchId,
          canonicalName: bg.name,
          canonicalPostcode: bg.address.postcode,
        });
      } else {
        streetMatchedWithDifferentPostcode = true;
      }
    }
  }

  // 2. Check standalone canonical RentableProperties (no parent BuildingGroup)
  for (const prop of store.properties) {
    if (prop.buildingGroupId) continue;
    const propStreet = normalizeStreetLine(prop.address.addressLine1);
    const propPostcode = normalizePostcode(prop.address.postcode);
    if (propStreet === street) {
      if (propPostcode === postcode) {
        matches.push({
          href: `/properties/${prop.id}`,
          targetKind: "property_details",
          canonicalId: prop.id,
          canonicalBranchId: prop.branchId,
          canonicalName: prop.title,
          canonicalPostcode: prop.address.postcode,
        });
      } else {
        streetMatchedWithDifferentPostcode = true;
      }
    }
  }

  if (matches.length === 1) {
    const match = matches[0];
    return {
      resolved: true,
      ...match,
      matchBasis: "exact_address_and_postcode",
    };
  }

  if (matches.length > 1) {
    return {
      resolved: false,
      reason: "ambiguous_canonical_match",
      detail: `Multiple canonical property records match "${ref.propertyName ?? ref.address}" (${ref.postcode}).`,
    };
  }

  if (streetMatchedWithDifferentPostcode) {
    return {
      resolved: false,
      reason: "postcode_mismatch",
      detail: `Postcode "${ref.postcode}" does not match any canonical record for "${ref.propertyName ?? ref.address}".`,
    };
  }

  return {
    resolved: false,
    reason: "no_canonical_match",
    detail: `No canonical property record exists for "${ref.propertyName ?? ref.address}" (${ref.postcode}).`,
  };
}
