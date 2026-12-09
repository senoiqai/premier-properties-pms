import { getInitialPropertyCertificates } from "@/features/properties/compliance-certificates/types";
import { getInitialMaintenanceKeysData } from "@/features/properties/maintenance-keys/types";
import { getInitialPropertyTenants } from "@/features/properties/tenants-history/types";
import {
  getInitialDocumentsForUnit,
  getInitialMaintenanceForUnit,
  getInitialRentForUnit,
  getInitialTenancyForUnit,
  INITIAL_UNITS_LIST,
  type UnitListRecord,
} from "@/features/units/data/units-module-data";
import {
  MOCK_COMPLIANCE,
  MOCK_EXPENSES,
  MOCK_FILES,
  MOCK_INSPECTIONS,
  MOCK_KEYS,
  MOCK_LEASES,
  MOCK_MAINTENANCE_JOBS,
  MOCK_PROPERTIES,
  MOCK_RENT_INCOME,
  MOCK_TENANTS,
  MOCK_UNITS,
} from "@/services/mock/data";
import type {
  BuildingGroup,
  CanonicalComplianceRecord,
  CanonicalDocumentRecord,
  CanonicalExpenseRecord,
  CanonicalInspectionRecord,
  CanonicalKeyRecord,
  CanonicalLeaseRecord,
  CanonicalMaintenanceRecord,
  CanonicalPaymentRecord,
  CanonicalPortfolioStore,
  CanonicalTenantRecord,
  DataProvenance,
  MigrationManifestEntry,
  Property,
  PropertyCategory,
  RecordScope,
  RentableOccupancyStatus,
  RentableProperty,
  ScopeConfirmationStatus,
  Unit,
} from "@/types/entities";

/**
 * Non-destructive Phase 1 (v4) Migration Adapter.
 *
 * Reads strictly from the untouched legacy mock datasets (`MOCK_*`, `INITIAL_UNITS_LIST`,
 * and existing detail-tab seeders) and constructs:
 * 1. Canonical `BuildingGroup` containers (flexible, not HMO-centric).
 * 2. Provisional `RentableProperty` records (47 provisional records, zero silent merging/deletion).
 * 3. Conservatively scoped child records with explicit `DataProvenance` and original IDs preserved.
 * 4. Complete `MigrationManifest` containing a traceable entry for EVERY migrated source record.
 */

const MIGRATION_TIMESTAMP = "2026-12-08T00:00:00Z";
const REFERENCE_DATE_ISO = "2026-12-08";

function subtractDaysIso(referenceIso: string, days: number | null | undefined): string | null {
  if (days == null || days < 0) return null;
  const base = new Date(`${referenceIso}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() - days);
  return base.toISOString().slice(0, 10);
}

function resolveBranchId(branchName: string): string {
  switch (branchName) {
    case "East London":
      return "br-east";
    case "North London":
      return "br-north";
    case "Barking & Dagenham":
      return "br-essex";
    default:
      return "br-east";
  }
}

function mapLegacyPropertyOccupancy(
  prop: Property,
  companionUnit?: Unit
): RentableOccupancyStatus {
  if (companionUnit) {
    if (companionUnit.status === "Vacant") return "Available";
    return companionUnit.status;
  }
  switch (prop.occupancyStatus) {
    case "Booked":
      return "Occupied";
    case "Available":
      return "Available";
    case "Incomplete":
      return "Incomplete";
    case "Unavailable":
    default:
      return "Unavailable";
  }
}

function mapLegacyPropertyCategory(type: Property["type"]): PropertyCategory {
  if (type === "HMO") return "HMO Room";
  return type;
}

function parseFloorRoomLayout(floorRoomType: string): {
  floor: string | null;
  roomLayout: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  category: PropertyCategory;
} {
  const [rawFloor, rawLayout] = floorRoomType.split("/").map((part) => part.trim());
  const floor = rawFloor || null;
  const roomLayout = rawLayout || null;
  const lower = (rawLayout ?? floorRoomType).toLowerCase();

  if (lower.includes("studio")) {
    return { floor, roomLayout, bedrooms: 0, bathrooms: 1, category: "Studio" };
  }
  if (lower.includes("en-suite")) {
    return { floor, roomLayout, bedrooms: 1, bathrooms: 1, category: "HMO Room" };
  }
  if (lower.includes("2-bed")) {
    return { floor, roomLayout, bedrooms: 2, bathrooms: 1, category: "Flat" };
  }
  if (lower.includes("1-bed")) {
    return { floor, roomLayout, bedrooms: 1, bathrooms: 1, category: "Flat" };
  }
  return { floor, roomLayout, bedrooms: null, bathrooms: null, category: "Flat" };
}

function parseAddressParts(fullAddress: string): {
  addressLine1: string;
  city: string;
  postcode: string;
} {
  const parts = fullAddress.split(",").map((p) => p.trim());
  const addressLine1 = parts[0] ?? fullAddress;
  const postcode = parts[parts.length - 1] ?? "";
  const city =
    postcode.startsWith("RM9") || postcode.startsWith("RM10")
      ? "Dagenham"
      : "London";
  return { addressLine1, city, postcode };
}

interface InitialUnitsBuildingSpec {
  buildingGroupId: string;
  buildingCode: string;
  propertyCodePrefix: string;
  fullAddress: string;
  city: string;
  postcode: string;
  branchId: string;
  branchName: string;
  possibleDuplicateWithPropId?: string;
}

const INITIAL_UNITS_BUILDING_MAP: Record<string, InitialUnitsBuildingSpec> = {
  "44 Clemence Road, RM10 9YN": {
    buildingGroupId: "bldg-004",
    buildingCode: "B004",
    propertyCodePrefix: "P013",
    fullAddress: "44 Clemence Road, RM10 9YN",
    city: "Dagenham",
    postcode: "RM10 9YN",
    branchId: "br-east",
    branchName: "East London",
  },
  "18 Oak Street, E7 8JD": {
    buildingGroupId: "bldg-005",
    buildingCode: "B005",
    propertyCodePrefix: "P014",
    fullAddress: "18 Oak Street, E7 8JD",
    city: "London",
    postcode: "E7 8JD",
    branchId: "br-east",
    branchName: "East London",
  },
  "12 Maple Avenue, N1 2QP": {
    buildingGroupId: "bldg-006",
    buildingCode: "B006",
    propertyCodePrefix: "P015",
    fullAddress: "12 Maple Avenue, N1 2QP",
    city: "London",
    postcode: "N1 2QP",
    branchId: "br-north",
    branchName: "North London",
  },
  "26 Langley Crescent, RM9 4RX": {
    buildingGroupId: "bldg-007",
    buildingCode: "B007",
    propertyCodePrefix: "P016",
    fullAddress: "26 Langley Crescent, RM9 4RX",
    city: "Dagenham",
    postcode: "RM9 4RX",
    branchId: "br-essex",
    branchName: "Barking & Dagenham",
    possibleDuplicateWithPropId: "prop-003",
  },
};

export function buildCanonicalPortfolioStore(): CanonicalPortfolioStore {
  const buildingGroups: BuildingGroup[] = [];
  const properties: RentableProperty[] = [];
  const tenants: CanonicalTenantRecord[] = [];
  const leases: CanonicalLeaseRecord[] = [];
  const payments: CanonicalPaymentRecord[] = [];
  const maintenanceJobs: CanonicalMaintenanceRecord[] = [];
  const inspections: CanonicalInspectionRecord[] = [];
  const keys: CanonicalKeyRecord[] = [];
  const complianceItems: CanonicalComplianceRecord[] = [];
  const expenses: CanonicalExpenseRecord[] = [];
  const documents: CanonicalDocumentRecord[] = [];
  const manifestEntries: MigrationManifestEntry[] = [];

  const mockPropById = new Map(MOCK_PROPERTIES.map((p) => [p.id, p]));

  // ---------------------------------------------------------------------------
  // 1. BUILDING GROUPS (Flexible, non-HMO-centric containers: bldg-001..bldg-007)
  // ---------------------------------------------------------------------------
  const prop001 = mockPropById.get("prop-001")!;
  const prop006 = mockPropById.get("prop-006")!;
  const prop011 = mockPropById.get("prop-011")!;

  const bldg001: BuildingGroup = {
    id: "bldg-001",
    code: "B001",
    legacyPropertyId: "prop-001",
    name: prop001.title,
    buildingType: "Converted Block",
    address: {
      addressLine1: prop001.addressLine1,
      city: prop001.city,
      postcode: prop001.postcode,
      uprn: prop001.uprn,
    },
    branchId: prop001.branchId,
    branchName: prop001.branchName,
    landlordId: prop001.landlordId,
    landlordName: prop001.landlordName,
    managementMode: "per_unit",
    commercialHandling: "not_applicable",
    aggregationPolicy: {
      rollUpRentTargets: true,
      rollUpOccupancy: true,
      showSharedComplianceOnRooms: true,
      showSharedMaintenanceOnRooms: true,
    },
    licensingMetadata: null,
    scopeConfirmationStatus: "requires_confirmation",
    provenance: "original_mock_entity",
    note: prop001.note,
    heroImage: prop001.heroImage,
    unresolvedIssues: [
      "Legacy prop-001 has type 'Flat' with unitCount=4 (MOCK_UNITS unit-01..unit-04-p1) and an unmapped tenant/lease code U-001A (Sarah Jenkins, £2,150).",
      "INITIAL_UNITS_LIST reuses propertyId 'prop-001' for a different address ('44 Clemence Road, RM10 9YN'). Kept separate in bldg-004.",
    ],
    manifestId: "mig-bldg-001",
    createdAt: prop001.createdAt,
    updatedAt: prop001.updatedAt,
  };

  const bldg002: BuildingGroup = {
    id: "bldg-002",
    code: "B002",
    legacyPropertyId: "prop-006",
    name: prop006.title,
    buildingType: "HMO",
    address: {
      addressLine1: prop006.addressLine1,
      city: prop006.city,
      postcode: prop006.postcode,
      uprn: prop006.uprn,
    },
    branchId: prop006.branchId,
    branchName: prop006.branchName,
    landlordId: prop006.landlordId,
    landlordName: prop006.landlordName,
    managementMode: "per_unit",
    commercialHandling: "not_applicable",
    aggregationPolicy: {
      rollUpRentTargets: true,
      rollUpOccupancy: true,
      showSharedComplianceOnRooms: true,
      showSharedMaintenanceOnRooms: true,
    },
    licensingMetadata: {
      schemeType: "Mandatory HMO",
      licenceNumber: "NEWHAM-HMO-5502",
      maxOccupants: 5,
      licensingAuthority: "London Borough of Newham",
    },
    scopeConfirmationStatus: "confirmed",
    provenance: "original_mock_entity",
    note: prop006.note,
    heroImage: prop006.heroImage,
    unresolvedIssues: [
      "Rooms 3–5 (prop-006-r3..r5) were derived from parent unitCount=5 because MOCK_UNITS only enumerates Room 1 (unit-06) and Room 2 (unit-07).",
    ],
    manifestId: "mig-bldg-002",
    createdAt: prop006.createdAt,
    updatedAt: prop006.updatedAt,
  };

  const bldg003: BuildingGroup = {
    id: "bldg-003",
    code: "B003",
    legacyPropertyId: "prop-011",
    name: prop011.title,
    buildingType: "HMO",
    address: {
      addressLine1: prop011.addressLine1,
      city: prop011.city,
      postcode: prop011.postcode,
      uprn: prop011.uprn,
    },
    branchId: prop011.branchId,
    branchName: prop011.branchName,
    landlordId: prop011.landlordId,
    landlordName: prop011.landlordName,
    managementMode: "per_unit",
    commercialHandling: "not_applicable",
    aggregationPolicy: {
      rollUpRentTargets: true,
      rollUpOccupancy: true,
      showSharedComplianceOnRooms: true,
      showSharedMaintenanceOnRooms: true,
    },
    licensingMetadata: {
      schemeType: "Mandatory HMO",
      licenceNumber: null,
      maxOccupants: 4,
      licensingAuthority: "London Borough of Islington",
    },
    scopeConfirmationStatus: "confirmed",
    provenance: "original_mock_entity",
    note: prop011.note,
    heroImage: prop011.heroImage,
    unresolvedIssues: [
      "Rooms 1–4 (prop-011-r1..r4) were derived from parent unitCount=4 because MOCK_UNITS contains no individual room rows for prop-011.",
    ],
    manifestId: "mig-bldg-003",
    createdAt: prop011.createdAt,
    updatedAt: prop011.updatedAt,
  };

  const bldg004: BuildingGroup = {
    id: "bldg-004",
    code: "B004",
    legacyPropertyId: null,
    name: "44 Clemence Road, RM10 9YN",
    buildingType: "Multi-Unit Residential",
    address: {
      addressLine1: "44 Clemence Road",
      city: "Dagenham",
      postcode: "RM10 9YN",
      uprn: null,
    },
    branchId: "br-east",
    branchName: "East London",
    landlordId: null,
    landlordName: null,
    managementMode: "per_unit",
    commercialHandling: "unconfirmed",
    aggregationPolicy: {
      rollUpRentTargets: true,
      rollUpOccupancy: true,
      showSharedComplianceOnRooms: true,
      showSharedMaintenanceOnRooms: true,
    },
    licensingMetadata: null,
    scopeConfirmationStatus: "requires_confirmation",
    provenance: "original_mock_entity",
    note: "Grouped from INITIAL_UNITS_LIST records referencing legacy propertyId 'prop-001' (70653).",
    heroImage: "/images/property-exterior.svg",
    unresolvedIssues: [
      "INITIAL_UNITS_LIST records at '44 Clemence Road, RM10 9YN' reference legacy propertyId 'prop-001', which belongs to '12 High Street' in MOCK_PROPERTIES.",
      "Building classification (Converted Block vs. HMO vs. Purpose-Built Block) not established in source data.",
    ],
    manifestId: "mig-bldg-004",
    createdAt: "2026-04-01",
    updatedAt: "2026-11-28",
  };

  const bldg005: BuildingGroup = {
    id: "bldg-005",
    code: "B005",
    legacyPropertyId: null,
    name: "18 Oak Street, E7 8JD",
    buildingType: "Multi-Unit Residential",
    address: {
      addressLine1: "18 Oak Street",
      city: "London",
      postcode: "E7 8JD",
      uprn: null,
    },
    branchId: "br-east",
    branchName: "East London",
    landlordId: null,
    landlordName: null,
    managementMode: "per_unit",
    commercialHandling: "unconfirmed",
    aggregationPolicy: {
      rollUpRentTargets: true,
      rollUpOccupancy: true,
      showSharedComplianceOnRooms: true,
      showSharedMaintenanceOnRooms: true,
    },
    licensingMetadata: null,
    scopeConfirmationStatus: "requires_confirmation",
    provenance: "original_mock_entity",
    note: "Grouped from INITIAL_UNITS_LIST records referencing legacy propertyId 'prop-003' (70655).",
    heroImage: "/images/property-kitchen.svg",
    unresolvedIssues: [
      "INITIAL_UNITS_LIST records at '18 Oak Street, E7 8JD' reference legacy propertyId 'prop-003', which belongs to '26 Langley Crescent' in MOCK_PROPERTIES.",
      "Shares house number '18' and postcode 'E7 8JD' with prop-006 ('18 Cheshunt Road, E7 8JD') — possible mock-seed overlap; preserved separately.",
    ],
    manifestId: "mig-bldg-005",
    createdAt: "2026-04-01",
    updatedAt: "2026-11-28",
  };

  const bldg006: BuildingGroup = {
    id: "bldg-006",
    code: "B006",
    legacyPropertyId: null,
    name: "12 Maple Avenue, N1 2QP",
    buildingType: "Multi-Unit Residential",
    address: {
      addressLine1: "12 Maple Avenue",
      city: "London",
      postcode: "N1 2QP",
      uprn: null,
    },
    branchId: "br-north",
    branchName: "North London",
    landlordId: null,
    landlordName: null,
    managementMode: "per_unit",
    commercialHandling: "unconfirmed",
    aggregationPolicy: {
      rollUpRentTargets: true,
      rollUpOccupancy: true,
      showSharedComplianceOnRooms: true,
      showSharedMaintenanceOnRooms: true,
    },
    licensingMetadata: null,
    scopeConfirmationStatus: "requires_confirmation",
    provenance: "original_mock_entity",
    note: "Grouped from INITIAL_UNITS_LIST records referencing legacy propertyId 'prop-004' (70656).",
    heroImage: "/images/property-exterior.svg",
    unresolvedIssues: [
      "INITIAL_UNITS_LIST records at '12 Maple Avenue, N1 2QP' reference legacy propertyId 'prop-004', which belongs to '63a Brunswick Gardens' in MOCK_PROPERTIES.",
      "Shares postcode 'N1 2QP' with prop-011 ('88 St Pauls Road, London N1 2QP').",
    ],
    manifestId: "mig-bldg-006",
    createdAt: "2026-04-01",
    updatedAt: "2026-11-28",
  };

  const bldg007: BuildingGroup = {
    id: "bldg-007",
    code: "B007",
    legacyPropertyId: null,
    name: "26 Langley Crescent, RM9 4RX",
    buildingType: "Multi-Unit Residential",
    address: {
      addressLine1: "26 Langley Crescent",
      city: "Dagenham",
      postcode: "RM9 4RX",
      uprn: mockPropById.get("prop-003")?.uprn ?? null,
    },
    branchId: "br-essex",
    branchName: "Barking & Dagenham",
    landlordId: mockPropById.get("prop-003")?.landlordId ?? null,
    landlordName: mockPropById.get("prop-003")?.landlordName ?? null,
    managementMode: "unconfirmed",
    commercialHandling: "unconfirmed",
    aggregationPolicy: {
      rollUpRentTargets: true,
      rollUpOccupancy: true,
      showSharedComplianceOnRooms: true,
      showSharedMaintenanceOnRooms: true,
    },
    licensingMetadata: null,
    scopeConfirmationStatus: "requires_confirmation",
    provenance: "original_mock_entity",
    note: "Co-groups MOCK_PROPERTIES.prop-003 (Whole Flat) and 5 INITIAL_UNITS_LIST units at 26 Langley Crescent without merging.",
    heroImage: mockPropById.get("prop-003")?.heroImage ?? null,
    unresolvedIssues: [
      "Possible duplicate/overlapping properties at 26 Langley Crescent, RM9 4RX: MOCK_PROPERTIES.prop-003 (Whole Flat, £1,650, LB Barking & Dagenham) vs. INITIAL_UNITS_LIST unit-9, unit-13, unit-17, unit-21, unit-25 (each Ground / 2-Bed, referencing legacy propertyId 'prop-005'). Both sets preserved without merging or deleting.",
    ],
    manifestId: "mig-bldg-007",
    createdAt: mockPropById.get("prop-003")?.createdAt ?? "2024-07-04",
    updatedAt: "2026-11-29",
  };

  buildingGroups.push(bldg001, bldg002, bldg003, bldg004, bldg005, bldg006, bldg007);

  for (const bg of buildingGroups) {
    manifestEntries.push({
      manifestId: bg.manifestId,
      sourceDataset: "CANONICAL_DERIVED",
      originalRecordId: bg.id,
      originalRefs: {
        legacyPropertyId: bg.legacyPropertyId ?? null,
        originalAddress: bg.name,
      },
      destination: {
        canonicalPropertyId: null,
        canonicalPropertyCode: null,
        buildingGroupId: bg.id,
        recordScope: "building",
      },
      migrationAction:
        bg.scopeConfirmationStatus === "requires_confirmation"
          ? "requires_confirmation"
          : "create",
      relatedRecordIds: {
        buildingGroupIds: [bg.id],
      },
      provenance: bg.provenance,
      unresolvedIssues: [...bg.unresolvedIssues],
    });
  }

  // ---------------------------------------------------------------------------
  // 2. SINGLE-LET & MULTI-UNIT PARENTS FROM MOCK_PROPERTIES (prop-001..prop-012)
  // ---------------------------------------------------------------------------
  const multiUnitParentToBuilding: Record<string, string> = {
    "prop-001": "bldg-001",
    "prop-006": "bldg-002",
    "prop-011": "bldg-003",
  };

  const singleLetCompanionUnitByPropId = new Map<string, Unit>();
  for (const u of MOCK_UNITS) {
    if (!multiUnitParentToBuilding[u.propertyId]) {
      singleLetCompanionUnitByPropId.set(u.propertyId, u);
    }
  }

  for (const prop of MOCK_PROPERTIES) {
    const parentBuildingId = multiUnitParentToBuilding[prop.id];
    if (parentBuildingId) {
      // Multi-unit parent maps to BuildingGroup (child rooms created in Section 3)
      const childIds =
        prop.id === "prop-001"
          ? ["prop-001-u1", "prop-001-u2", "prop-001-u3", "prop-001-u4"]
          : prop.id === "prop-006"
            ? ["prop-006-r1", "prop-006-r2", "prop-006-r3", "prop-006-r4", "prop-006-r5"]
            : ["prop-011-r1", "prop-011-r2", "prop-011-r3", "prop-011-r4"];

      manifestEntries.push({
        manifestId: `mig-mp-${prop.id}`,
        sourceDataset: "MOCK_PROPERTIES",
        originalRecordId: prop.id,
        originalRefs: {
          legacyPropertyId: prop.id,
          legacyPropertyIdNumber: prop.propertyIdNumber,
          originalAddress: prop.title,
        },
        destination: {
          canonicalPropertyId: null,
          canonicalPropertyCode: null,
          buildingGroupId: parentBuildingId,
          recordScope: "building",
        },
        migrationAction: prop.id === "prop-001" ? "requires_confirmation" : "map",
        relatedRecordIds: {
          buildingGroupIds: [parentBuildingId],
          canonicalPropertyIds: childIds,
        },
        provenance: "original_mock_entity",
        unresolvedIssues:
          prop.id === "prop-001"
            ? [
                "Legacy prop-001 has type 'Flat', bedrooms=2, activeTenantName='Sarah Jenkins' (£2,150), while unitCount=4 with 4 distinct units in MOCK_UNITS.",
              ]
            : prop.id === "prop-006"
              ? [
                  "unitCount=5 declared on prop-006, but only 2 rooms (unit-06, unit-07) are explicitly listed in MOCK_UNITS; Rooms 3–5 scaffolded as derived_from_parent_unit_count.",
                ]
              : [
                  "unitCount=4 declared on prop-011, but 0 rooms are listed in MOCK_UNITS; Rooms 1–4 scaffolded as derived_from_parent_unit_count.",
                ],
        preservedSourceSnapshot: {
          type: prop.type,
          unitCount: prop.unitCount,
          activeTenantName: prop.activeTenantName,
          monthlyRentTarget: prop.monthlyRentTarget,
        },
      });
      continue;
    }

    // Single-let property (1:1 canonical RentableProperty)
    const companionUnit = singleLetCompanionUnitByPropId.get(prop.id);
    const isProp003 = prop.id === "prop-003";
    const isIncomplete = prop.portfolioStatus === "Incomplete";
    const manifestId = `mig-mp-${prop.id}`;
    const unresolvedIssues: string[] = [];

    if (isProp003) {
      unresolvedIssues.push(
        "Possible duplicate/overlap at '26 Langley Crescent, RM9 4RX': preserved alongside 5 INITIAL_UNITS_LIST records (unit-9, 13, 17, 21, 25) in bldg-007 without merging or deleting."
      );
    }

    const rentable: RentableProperty = {
      id: prop.id,
      code: prop.code,
      title: prop.title,
      address: {
        unitLabel: companionUnit?.unitNumber ?? null,
        buildingName: null,
        addressLine1: prop.addressLine1,
        city: prop.city,
        postcode: prop.postcode,
        uprn: prop.uprn || null,
      },
      propertyCategory: mapLegacyPropertyCategory(prop.type),
      branchId: prop.branchId,
      branchName: prop.branchName,
      portfolioStatus: prop.portfolioStatus,
      occupancyStatus: mapLegacyPropertyOccupancy(prop, companionUnit),
      createdAt: prop.createdAt,
      updatedAt: prop.updatedAt,
      propertyIdNumber: prop.propertyIdNumber || null,
      buildingGroupId: isProp003 ? "bldg-007" : null,
      floor: companionUnit?.floor ?? null,
      roomLayout: companionUnit?.type ?? null,
      bedrooms: prop.bedrooms ?? null,
      bathrooms: prop.bathrooms ?? null,
      floorAreaSqm: null,
      commercialUseClass: null,
      area: prop.area || null,
      note: prop.note || null,
      targetRent: isIncomplete && !prop.monthlyRentTarget ? null : prop.monthlyRentTarget,
      depositAmount: companionUnit?.depositAmount ?? null,
      landlordId: prop.landlordId || null,
      landlordName: prop.landlordName || null,
      heroImage: prop.heroImage || null,
      images: prop.images ?? [],
      provenance: "original_mock_entity",
      reviewStatus: isProp003 ? "requires_confirmation" : "verified",
      unresolvedIssues,
      legacyRefs: {
        sourceDataset: "MOCK_PROPERTIES",
        originalRecordId: prop.id,
        legacyPropertyId: prop.id,
        legacyPropertyIdNumber: prop.propertyIdNumber,
        legacyUnitId: companionUnit?.id ?? null,
        legacyUnitCode: companionUnit?.code ?? null,
        manifestId,
      },
    };

    properties.push(rentable);

    manifestEntries.push({
      manifestId,
      sourceDataset: "MOCK_PROPERTIES",
      originalRecordId: prop.id,
      originalRefs: {
        legacyPropertyId: prop.id,
        legacyPropertyIdNumber: prop.propertyIdNumber,
        legacyUnitId: companionUnit?.id ?? null,
        legacyUnitCode: companionUnit?.code ?? null,
        originalAddress: prop.title,
      },
      destination: {
        canonicalPropertyId: rentable.id,
        canonicalPropertyCode: rentable.code,
        buildingGroupId: rentable.buildingGroupId ?? null,
        recordScope: "property",
      },
      migrationAction: isProp003 ? "requires_confirmation" : "map",
      relatedRecordIds: {
        canonicalPropertyIds: [rentable.id],
        ...(isProp003 ? { buildingGroupIds: ["bldg-007"] } : {}),
      },
      provenance: "original_mock_entity",
      unresolvedIssues: [...unresolvedIssues],
    });

    // Traceable manifest entry for companion single-let MOCK_UNITS row
    if (companionUnit) {
      manifestEntries.push({
        manifestId: `mig-mu-${companionUnit.id}`,
        sourceDataset: "MOCK_UNITS",
        originalRecordId: companionUnit.id,
        originalRefs: {
          legacyPropertyId: companionUnit.propertyId,
          legacyUnitId: companionUnit.id,
          legacyUnitCode: companionUnit.code,
          originalAddress: companionUnit.propertyTitle,
        },
        destination: {
          canonicalPropertyId: rentable.id,
          canonicalPropertyCode: rentable.code,
          buildingGroupId: rentable.buildingGroupId ?? null,
          recordScope: "property",
        },
        migrationAction: isProp003 ? "requires_confirmation" : "map",
        relatedRecordIds: {
          canonicalPropertyIds: [rentable.id],
          ...(companionUnit.tenantId ? { tenancyIds: [companionUnit.tenantId] } : {}),
        },
        provenance: "original_mock_entity",
        unresolvedIssues: isProp003 ? [...unresolvedIssues] : [],
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 3. MULTI-UNIT RENTABLE PROPERTIES FROM MOCK_UNITS + SCAFFOLDED HMO ROOMS
  // ---------------------------------------------------------------------------
  const multiUnitExplicitMapping: Record<
    string,
    { canonicalId: string; code: string; buildingGroupId: string; category: PropertyCategory }
  > = {
    "unit-01": { canonicalId: "prop-001-u1", code: "P001-U1", buildingGroupId: "bldg-001", category: "Studio" },
    "unit-02": { canonicalId: "prop-001-u2", code: "P001-U2", buildingGroupId: "bldg-001", category: "Flat" },
    "unit-03-p1": { canonicalId: "prop-001-u3", code: "P001-U3", buildingGroupId: "bldg-001", category: "Studio" },
    "unit-04-p1": { canonicalId: "prop-001-u4", code: "P001-U4", buildingGroupId: "bldg-001", category: "Flat" },
    "unit-06": { canonicalId: "prop-006-r1", code: "P006-R1", buildingGroupId: "bldg-002", category: "HMO Room" },
    "unit-07": { canonicalId: "prop-006-r2", code: "P006-R2", buildingGroupId: "bldg-002", category: "HMO Room" },
  };

  for (const u of MOCK_UNITS) {
    const spec = multiUnitExplicitMapping[u.id];
    if (!spec) continue; // Single-let companion already mapped above

    const parent = mockPropById.get(u.propertyId)!;
    const manifestId = `mig-mu-${u.id}`;
    const issues: string[] = [];

    if (u.id === "unit-03-p1") {
      issues.push(
        "Unit assignment conflict with property-detail seeder pt-02: Emily Carter is assigned to Unit 3 (£1,200, Under Maintenance) here, vs. Unit 2 (£1,450, Active Council) in tenants-history/types.ts."
      );
    }

    const rentable: RentableProperty = {
      id: spec.canonicalId,
      code: spec.code,
      title: `${u.unitNumber}, ${parent.title}`,
      address: {
        unitLabel: u.unitNumber,
        buildingName: null,
        addressLine1: parent.addressLine1,
        city: parent.city,
        postcode: parent.postcode,
        uprn: parent.uprn || null,
      },
      propertyCategory: spec.category,
      branchId: u.branchId,
      branchName: u.branchName,
      portfolioStatus: parent.portfolioStatus,
      occupancyStatus: u.status === "Vacant" ? "Available" : u.status,
      createdAt: parent.createdAt,
      updatedAt: parent.updatedAt,
      propertyIdNumber: parent.propertyIdNumber,
      buildingGroupId: spec.buildingGroupId,
      floor: u.floor || null,
      roomLayout: u.type || null,
      bedrooms: u.bedrooms,
      bathrooms: u.bathrooms,
      floorAreaSqm: null,
      commercialUseClass: null,
      area: parent.area || null,
      note: null,
      targetRent: u.targetRent ?? u.monthlyRent,
      depositAmount: u.depositAmount,
      vacantSinceDate: subtractDaysIso(REFERENCE_DATE_ISO, u.voidDays),
      landlordId: parent.landlordId,
      landlordName: parent.landlordName,
      heroImage: parent.heroImage || null,
      images: parent.images ?? [],
      provenance: "original_mock_entity",
      reviewStatus: issues.length > 0 ? "requires_confirmation" : "verified",
      unresolvedIssues: issues,
      legacyRefs: {
        sourceDataset: "MOCK_UNITS",
        originalRecordId: u.id,
        legacyPropertyId: u.propertyId,
        legacyPropertyIdNumber: parent.propertyIdNumber,
        legacyUnitId: u.id,
        legacyUnitCode: u.code,
        manifestId,
      },
    };

    properties.push(rentable);

    manifestEntries.push({
      manifestId,
      sourceDataset: "MOCK_UNITS",
      originalRecordId: u.id,
      originalRefs: {
        legacyPropertyId: u.propertyId,
        legacyPropertyIdNumber: parent.propertyIdNumber,
        legacyUnitId: u.id,
        legacyUnitCode: u.code,
        originalAddress: u.propertyTitle,
      },
      destination: {
        canonicalPropertyId: rentable.id,
        canonicalPropertyCode: rentable.code,
        buildingGroupId: spec.buildingGroupId,
        recordScope: "property",
      },
      migrationAction: issues.length > 0 ? "requires_confirmation" : "create",
      relatedRecordIds: {
        canonicalPropertyIds: [rentable.id],
        buildingGroupIds: [spec.buildingGroupId],
        ...(u.tenantId ? { tenancyIds: [u.tenantId] } : {}),
      },
      provenance: "original_mock_entity",
      unresolvedIssues: [...issues],
    });

    // Preserve inline tenant from MOCK_UNITS if not already in MOCK_TENANTS (ten-101, ten-103, ten-104)
    if (u.tenantId && u.tenantName && !MOCK_TENANTS.some((t) => t.id === u.tenantId)) {
      const tenantManifestId = `mig-mu-ten-${u.tenantId}`;
      const inlineIssues =
        u.id === "unit-03-p1"
          ? [
              "Inline tenant Emily Carter on unit-03-p1 (Unit 3, £1,200) conflicts with property-detail seeder pt-02 (Unit 2, £1,450). Both preserved without overwriting.",
            ]
          : [];
      const inlineTenant: CanonicalTenantRecord = {
        id: u.tenantId,
        code: u.tenantId.toUpperCase(),
        name: u.tenantName,
        type: "Private",
        councilName: null,
        email: null,
        phone: null,
        branchId: u.branchId,
        branchName: u.branchName,
        moveInDate: null,
        leaseEndDate: u.leaseEndDate,
        monthlyRent: u.currentRent ?? u.monthlyRent,
        balance: null,
        status: "Active",
        sourceRecordKind: "unit_inline_tenant",
        scope: "property",
        scopeConfirmationStatus: inlineIssues.length > 0 ? "requires_confirmation" : "confirmed",
        propertyId: rentable.id,
        buildingGroupId: spec.buildingGroupId,
        provenance: "original_mock_entity",
        sourceDataset: "MOCK_UNITS",
        originalRecordId: `${u.id}:${u.tenantId}`,
        legacyPropertyId: u.propertyId,
        legacyUnitId: u.id,
        legacyUnitCode: u.code,
        scopeNote: "Inline tenant reference preserved from MOCK_UNITS record.",
        unresolvedIssues: inlineIssues,
        manifestId: tenantManifestId,
      };
      tenants.push(inlineTenant);

      manifestEntries.push({
        manifestId: tenantManifestId,
        sourceDataset: "MOCK_UNITS",
        originalRecordId: `${u.id}:${u.tenantId}`,
        originalRefs: {
          legacyPropertyId: u.propertyId,
          legacyUnitId: u.id,
          legacyUnitCode: u.code,
          originalAddress: u.propertyTitle,
        },
        destination: {
          canonicalPropertyId: rentable.id,
          canonicalPropertyCode: rentable.code,
          buildingGroupId: spec.buildingGroupId,
          recordScope: "property",
        },
        migrationAction: inlineIssues.length > 0 ? "requires_confirmation" : "map",
        relatedRecordIds: {
          canonicalPropertyIds: [rentable.id],
          tenancyIds: [inlineTenant.id],
        },
        provenance: "original_mock_entity",
        unresolvedIssues: [...inlineIssues],
      });
    }
  }

  // Scaffolded HMO room slots derived strictly from parent unitCount (prop-006 R3-R5, prop-011 R1-R4)
  const scaffoldedHmoSlots: Array<{
    parent: Property;
    buildingGroupId: string;
    roomNum: number;
    canonicalId: string;
    code: string;
    floor: string | null;
  }> = [
    { parent: prop006, buildingGroupId: "bldg-002", roomNum: 3, canonicalId: "prop-006-r3", code: "P006-R3", floor: "1st Floor" },
    { parent: prop006, buildingGroupId: "bldg-002", roomNum: 4, canonicalId: "prop-006-r4", code: "P006-R4", floor: "2nd Floor" },
    { parent: prop006, buildingGroupId: "bldg-002", roomNum: 5, canonicalId: "prop-006-r5", code: "P006-R5", floor: "2nd Floor" },
    { parent: prop011, buildingGroupId: "bldg-003", roomNum: 1, canonicalId: "prop-011-r1", code: "P011-R1", floor: "Ground Floor" },
    { parent: prop011, buildingGroupId: "bldg-003", roomNum: 2, canonicalId: "prop-011-r2", code: "P011-R2", floor: "1st Floor" },
    { parent: prop011, buildingGroupId: "bldg-003", roomNum: 3, canonicalId: "prop-011-r3", code: "P011-R3", floor: "1st Floor" },
    { parent: prop011, buildingGroupId: "bldg-003", roomNum: 4, canonicalId: "prop-011-r4", code: "P011-R4", floor: "2nd Floor" },
  ];

  for (const slot of scaffoldedHmoSlots) {
    const manifestId = `mig-derived-${slot.canonicalId}`;
    const issues = [
      `Scaffolded from ${slot.parent.id}.unitCount=${slot.parent.unitCount}; individual room rent, tenant, and floor details are not enumerated in MOCK_UNITS and require confirmation.`,
    ];
    const rentable: RentableProperty = {
      id: slot.canonicalId,
      code: slot.code,
      title: `Room ${slot.roomNum}, ${slot.parent.title}`,
      address: {
        unitLabel: `Room ${slot.roomNum}`,
        buildingName: null,
        addressLine1: slot.parent.addressLine1,
        city: slot.parent.city,
        postcode: slot.parent.postcode,
        uprn: slot.parent.uprn || null,
      },
      propertyCategory: "HMO Room",
      branchId: slot.parent.branchId,
      branchName: slot.parent.branchName,
      portfolioStatus: slot.parent.portfolioStatus,
      occupancyStatus: "Incomplete",
      createdAt: slot.parent.createdAt,
      updatedAt: slot.parent.updatedAt,
      propertyIdNumber: slot.parent.propertyIdNumber,
      buildingGroupId: slot.buildingGroupId,
      floor: slot.floor,
      roomLayout: "HMO Room",
      bedrooms: 1,
      bathrooms: null,
      floorAreaSqm: null,
      commercialUseClass: null,
      area: slot.parent.area || null,
      note: null,
      targetRent: null, // Not invented — awaits individual room rent confirmation
      depositAmount: null,
      landlordId: slot.parent.landlordId,
      landlordName: slot.parent.landlordName,
      heroImage: slot.parent.heroImage || null,
      images: [],
      provenance: "derived_from_parent_unit_count",
      reviewStatus: "requires_confirmation",
      unresolvedIssues: issues,
      legacyRefs: {
        sourceDataset: "CANONICAL_DERIVED",
        originalRecordId: `${slot.parent.id}:room-${slot.roomNum}`,
        legacyPropertyId: slot.parent.id,
        legacyPropertyIdNumber: slot.parent.propertyIdNumber,
        legacyUnitId: null,
        legacyUnitCode: null,
        manifestId,
      },
    };
    properties.push(rentable);

    manifestEntries.push({
      manifestId,
      sourceDataset: "CANONICAL_DERIVED",
      originalRecordId: `${slot.parent.id}:room-${slot.roomNum}`,
      originalRefs: {
        legacyPropertyId: slot.parent.id,
        legacyPropertyIdNumber: slot.parent.propertyIdNumber,
        originalAddress: slot.parent.title,
      },
      destination: {
        canonicalPropertyId: rentable.id,
        canonicalPropertyCode: rentable.code,
        buildingGroupId: slot.buildingGroupId,
        recordScope: "property",
      },
      migrationAction: "requires_confirmation",
      relatedRecordIds: {
        canonicalPropertyIds: [rentable.id],
        buildingGroupIds: [slot.buildingGroupId],
      },
      provenance: "derived_from_parent_unit_count",
      unresolvedIssues: issues,
    });
  }

  // ---------------------------------------------------------------------------
  // 4. ALL 25 INITIAL_UNITS_LIST RECORDS (unit-1..unit-25) + HELPER SUB-RECORDS
  // ---------------------------------------------------------------------------
  for (let idx = 0; idx < INITIAL_UNITS_LIST.length; idx += 1) {
    const u: UnitListRecord = INITIAL_UNITS_LIST[idx];
    const numStr = u.id.replace(/\D/g, "").padStart(2, "0");
    const numPad3 = u.id.replace(/\D/g, "").padStart(3, "0");
    const unitProvenance: DataProvenance =
      idx < 5 ? "original_mock_entity" : "generated_list_fixture";

    const buildingSpec = INITIAL_UNITS_BUILDING_MAP[u.parentPropertyFull];
    const parsedLayout = parseFloorRoomLayout(u.floorRoomType);
    const parsedAddr = parseAddressParts(u.parentPropertyFull);
    const canonicalId = `prop-u${numPad3}`;
    const canonicalCode = `${buildingSpec.propertyCodePrefix}-U${numStr}`;
    const branchId = buildingSpec.branchId || resolveBranchId(u.branchName);
    const manifestId = `mig-iul-${u.id}`;

    const isUnit2Contradiction = u.id === "unit-2";
    const isPossibleDuplicate = Boolean(buildingSpec.possibleDuplicateWithPropId);
    const linkedMockProp = mockPropById.get(u.propertyId);

    const issues: string[] = [];
    if (isUnit2Contradiction) {
      issues.push(
        "Contradictory occupancy: status is 'Available' with voidDays=24 and currentRent=null, while currentTenant is 'Sarah Jones' (Private Tenant). Original values preserved verbatim without silent conversion or deletion."
      );
    }
    if (isPossibleDuplicate) {
      issues.push(
        `Possible duplicate/overlap with MOCK_PROPERTIES.${buildingSpec.possibleDuplicateWithPropId} ('26 Langley Crescent, RM9 4RX', Whole Flat). Preserved without merging or deleting.`
      );
    }
    if (linkedMockProp && linkedMockProp.title !== u.parentPropertyFull) {
      issues.push(
        `Legacy propertyId '${u.propertyId}' maps to '${linkedMockProp.title}' in MOCK_PROPERTIES, but this record's address is '${u.parentPropertyFull}'.`
      );
    }
    if (u.id === "unit-1" || u.id === "unit-17") {
      issues.push(
        "Helper getInitialTenancyForUnit generates colliding contractRef 'PJ-2026-0017' for both unit-1 and unit-17."
      );
    }

    // Gather helper-generated sub-records (all tagged provenance: "helper_generated_demo")
    const helperTenancy = getInitialTenancyForUnit(u);
    const helperRent = getInitialRentForUnit(u);
    const helperMaintenance = getInitialMaintenanceForUnit(u.id);
    const helperDocuments = getInitialDocumentsForUnit(u.id);

    const relatedTenancyIds: string[] = [];
    const relatedPaymentIds: string[] = [];
    const relatedMaintenanceIds: string[] = [];
    const relatedDocumentIds: string[] = [];

    // 4a. Confirmed inline active tenant ONLY when unit is genuinely Occupied (NOT unit-2!)
    if (u.status === "Occupied" && u.currentTenant) {
      const inlineTenantId = `ten-iul-${u.id}`;
      const inlineManifestId = `mig-iul-ten-${u.id}`;
      const isCouncil = u.tenancyType === "Council Placement";
      relatedTenancyIds.push(inlineTenantId);

      tenants.push({
        id: inlineTenantId,
        code: `T-U${numStr}`,
        name: u.currentTenant,
        type: isCouncil ? "Council / Housing" : "Private",
        councilName: isCouncil ? "Local Housing Authority" : null,
        email: null,
        phone: null,
        branchId,
        branchName: u.branchName,
        moveInDate: helperTenancy.details.startDate,
        leaseEndDate: helperTenancy.details.endDate,
        monthlyRent: u.currentRent,
        balance: 0,
        status: "Active",
        sourceRecordKind: "unit_inline_tenant",
        scope: "property",
        scopeConfirmationStatus: isPossibleDuplicate ? "requires_confirmation" : "confirmed",
        propertyId: canonicalId,
        buildingGroupId: buildingSpec.buildingGroupId,
        provenance: unitProvenance,
        sourceDataset: "INITIAL_UNITS_LIST",
        originalRecordId: `${u.id}:currentTenant`,
        legacyPropertyId: u.propertyId,
        legacyUnitId: u.id,
        legacyUnitCode: u.unitNumber,
        scopeNote: "Active tenant directly stated on Occupied INITIAL_UNITS_LIST record.",
        unresolvedIssues: isPossibleDuplicate
          ? [`Parent record ${u.id} is in possible duplicate cluster bldg-007.`]
          : [],
        manifestId: inlineManifestId,
      });

      manifestEntries.push({
        manifestId: inlineManifestId,
        sourceDataset: "INITIAL_UNITS_LIST",
        originalRecordId: `${u.id}:currentTenant`,
        originalRefs: {
          legacyPropertyId: u.propertyId,
          legacyPropertyIdNumber: u.propertyIdNumber,
          legacyUnitId: u.id,
          legacyUnitCode: u.unitNumber,
          originalAddress: u.parentPropertyFull,
        },
        destination: {
          canonicalPropertyId: canonicalId,
          canonicalPropertyCode: canonicalCode,
          buildingGroupId: buildingSpec.buildingGroupId,
          recordScope: "property",
        },
        migrationAction: isPossibleDuplicate ? "requires_confirmation" : "map",
        relatedRecordIds: {
          canonicalPropertyIds: [canonicalId],
          tenancyIds: [inlineTenantId],
        },
        provenance: unitProvenance,
        unresolvedIssues: isPossibleDuplicate
          ? [`Parent record ${u.id} is in possible duplicate cluster bldg-007.`]
          : [],
      });
    }

    // 4b. Helper-generated tenancy history rows (preserved verbatim, tagged helper_generated_demo)
    for (const hist of helperTenancy.history) {
      const histManifestId = `mig-uhlp-${hist.id}`;
      relatedTenancyIds.push(hist.id);
      const isVacantFallbackBug =
        u.status !== "Occupied" && hist.id.endsWith("-1");
      const histIssues = [
        "Helper-generated demo tenancy history row from getInitialTenancyForUnit; not a verified historical transaction.",
      ];
      if (isVacantFallbackBug) {
        histIssues.push(
          `Helper fallback emitted tenant '${hist.tenantName}' with status '${hist.status}' on non-occupied unit '${u.id}' (status '${u.status}'). Preserved verbatim as demo fixture and excluded from verified occupancy totals.`
        );
      }

      tenants.push({
        id: hist.id,
        code: hist.id.toUpperCase(),
        name: hist.tenantName,
        type: hist.tenancyType === "Council Placement" ? "Council / Housing" : "Private",
        councilName: hist.tenancyType === "Council Placement" ? "Local Housing Authority" : null,
        email: null,
        phone: null,
        branchId,
        branchName: u.branchName,
        moveInDate: null,
        leaseEndDate: null,
        monthlyRent: hist.rentAmount,
        balance: null,
        status: hist.status === "Active" ? "Active" : "Ended",
        sourceRecordKind: "unit_history_row",
        scope: "property",
        scopeConfirmationStatus: isVacantFallbackBug ? "requires_confirmation" : "confirmed",
        propertyId: canonicalId,
        buildingGroupId: buildingSpec.buildingGroupId,
        provenance: "helper_generated_demo",
        sourceDataset: "UNITS_HELPER_GENERATOR",
        originalRecordId: hist.id,
        legacyPropertyId: u.propertyId,
        legacyUnitId: u.id,
        legacyUnitCode: u.unitNumber,
        scopeNote: "Generated by getInitialTenancyForUnit for demo display; excluded from verified summaries.",
        unresolvedIssues: histIssues,
        manifestId: histManifestId,
        preservedSourceSnapshot: {
          period: hist.period,
          tenantName: hist.tenantName,
          status: hist.status,
          rentAmount: hist.rentAmount,
        },
      });

      manifestEntries.push({
        manifestId: histManifestId,
        sourceDataset: "UNITS_HELPER_GENERATOR",
        originalRecordId: hist.id,
        originalRefs: {
          legacyPropertyId: u.propertyId,
          legacyUnitId: u.id,
          legacyUnitCode: u.unitNumber,
          originalAddress: u.parentPropertyFull,
        },
        destination: {
          canonicalPropertyId: canonicalId,
          canonicalPropertyCode: canonicalCode,
          buildingGroupId: buildingSpec.buildingGroupId,
          recordScope: "property",
        },
        migrationAction: isVacantFallbackBug ? "requires_confirmation" : "preserve",
        relatedRecordIds: {
          canonicalPropertyIds: [canonicalId],
          tenancyIds: [hist.id],
        },
        provenance: "helper_generated_demo",
        unresolvedIssues: histIssues,
      });
    }

    // 4c. Helper-generated payment & upcoming rows (tagged helper_generated_demo)
    for (const pay of helperRent.payments) {
      const payManifestId = `mig-uhlp-${pay.id}`;
      relatedPaymentIds.push(pay.id);
      const payIssues = [
        "Helper-generated demo payment row from getInitialRentForUnit; excluded from verified financial totals.",
      ];
      if (u.status !== "Occupied") {
        payIssues.push(
          `Generated payment row attached to non-occupied unit '${u.id}' (status '${u.status}'); preserved for demo continuity only.`
        );
      }

      payments.push({
        id: pay.id,
        invoiceNumber: pay.reference,
        tenantName: u.currentTenant,
        payerType:
          u.tenancyType === "Council Placement"
            ? "Council"
            : u.tenancyType === "Private Tenant"
              ? "Tenant"
              : "Unknown",
        branchId,
        period: pay.period,
        dueDate: pay.paymentDate,
        paidDate: pay.status === "Paid" ? pay.paymentDate : null,
        amountDue: pay.amount,
        amountPaid: pay.status === "Paid" ? pay.amount : 0,
        paymentType: pay.type,
        paymentMethod: null,
        status: pay.status,
        isUpcomingSchedule: false,
        scope: "property",
        scopeConfirmationStatus: "confirmed",
        propertyId: canonicalId,
        buildingGroupId: buildingSpec.buildingGroupId,
        provenance: "helper_generated_demo",
        sourceDataset: "UNITS_HELPER_GENERATOR",
        originalRecordId: pay.id,
        legacyPropertyId: u.propertyId,
        legacyUnitId: u.id,
        legacyUnitCode: u.unitNumber,
        scopeNote: "Generated by getInitialRentForUnit; excluded from verified finance summaries.",
        unresolvedIssues: payIssues,
        manifestId: payManifestId,
      });

      manifestEntries.push({
        manifestId: payManifestId,
        sourceDataset: "UNITS_HELPER_GENERATOR",
        originalRecordId: pay.id,
        originalRefs: {
          legacyPropertyId: u.propertyId,
          legacyUnitId: u.id,
          legacyUnitCode: u.unitNumber,
          originalAddress: u.parentPropertyFull,
        },
        destination: {
          canonicalPropertyId: canonicalId,
          canonicalPropertyCode: canonicalCode,
          buildingGroupId: buildingSpec.buildingGroupId,
          recordScope: "property",
        },
        migrationAction: "preserve",
        relatedRecordIds: {
          canonicalPropertyIds: [canonicalId],
          paymentIds: [pay.id],
        },
        provenance: "helper_generated_demo",
        unresolvedIssues: payIssues,
      });
    }

    for (const up of helperRent.upcoming) {
      const upManifestId = `mig-uhlp-${up.id}`;
      relatedPaymentIds.push(up.id);
      const upIssues = [
        "Helper-generated demo upcoming payment row from getInitialRentForUnit; excluded from verified financial totals.",
      ];

      payments.push({
        id: up.id,
        invoiceNumber: `SCHED-${up.id.toUpperCase()}`,
        tenantName: u.currentTenant,
        payerType:
          u.tenancyType === "Council Placement"
            ? "Council"
            : u.tenancyType === "Private Tenant"
              ? "Tenant"
              : "Unknown",
        branchId,
        period: up.period,
        dueDate: up.dueDate,
        paidDate: null,
        amountDue: up.amount,
        amountPaid: 0,
        paymentType: "Rent",
        paymentMethod: null,
        status: up.status,
        isUpcomingSchedule: true,
        scope: "property",
        scopeConfirmationStatus: "confirmed",
        propertyId: canonicalId,
        buildingGroupId: buildingSpec.buildingGroupId,
        provenance: "helper_generated_demo",
        sourceDataset: "UNITS_HELPER_GENERATOR",
        originalRecordId: up.id,
        legacyPropertyId: u.propertyId,
        legacyUnitId: u.id,
        legacyUnitCode: u.unitNumber,
        scopeNote: "Generated upcoming payment row; excluded from verified finance summaries.",
        unresolvedIssues: upIssues,
        manifestId: upManifestId,
      });

      manifestEntries.push({
        manifestId: upManifestId,
        sourceDataset: "UNITS_HELPER_GENERATOR",
        originalRecordId: up.id,
        originalRefs: {
          legacyPropertyId: u.propertyId,
          legacyUnitId: u.id,
          legacyUnitCode: u.unitNumber,
          originalAddress: u.parentPropertyFull,
        },
        destination: {
          canonicalPropertyId: canonicalId,
          canonicalPropertyCode: canonicalCode,
          buildingGroupId: buildingSpec.buildingGroupId,
          recordScope: "property",
        },
        migrationAction: "preserve",
        relatedRecordIds: {
          canonicalPropertyIds: [canonicalId],
          paymentIds: [up.id],
        },
        provenance: "helper_generated_demo",
        unresolvedIssues: upIssues,
      });
    }

    // 4d. Helper-generated maintenance jobs (preserving raw ticketId "MJ-1042")
    for (const job of helperMaintenance) {
      const jobManifestId = `mig-uhlp-${job.id}`;
      relatedMaintenanceIds.push(job.id);
      const jobIssues = [
        "Helper-generated demo maintenance job from getInitialMaintenanceForUnit; excluded from verified operational KPIs.",
        `Duplicate source ticketId '${job.ticketId}' preserved verbatim; keyed by unique record id '${job.id}'.`,
      ];

      maintenanceJobs.push({
        id: job.id,
        jobNumber: job.ticketId,
        title: job.issue,
        category: job.issue.toLowerCase().includes("boiler") ? "Heating & Gas" : "Plumbing",
        branchId,
        branchName: u.branchName,
        reportedBy: null,
        contractorId: null,
        contractorName: job.assignedTo,
        priority: job.priority,
        status: job.status,
        reportedDate: job.reportedDate,
        scheduledDate: null,
        estimatedCost: job.cost,
        description: job.description,
        scope: "property",
        scopeConfirmationStatus: "confirmed",
        propertyId: canonicalId,
        buildingGroupId: buildingSpec.buildingGroupId,
        provenance: "helper_generated_demo",
        sourceDataset: "UNITS_HELPER_GENERATOR",
        originalRecordId: job.id,
        legacyPropertyId: u.propertyId,
        legacyUnitId: u.id,
        legacyUnitCode: u.unitNumber,
        scopeNote: "Generated by getInitialMaintenanceForUnit; excluded from verified maintenance KPIs.",
        unresolvedIssues: jobIssues,
        manifestId: jobManifestId,
      });

      manifestEntries.push({
        manifestId: jobManifestId,
        sourceDataset: "UNITS_HELPER_GENERATOR",
        originalRecordId: job.id,
        originalRefs: {
          legacyPropertyId: u.propertyId,
          legacyUnitId: u.id,
          legacyUnitCode: u.unitNumber,
          originalAddress: u.parentPropertyFull,
        },
        destination: {
          canonicalPropertyId: canonicalId,
          canonicalPropertyCode: canonicalCode,
          buildingGroupId: buildingSpec.buildingGroupId,
          recordScope: "property",
        },
        migrationAction: "preserve",
        relatedRecordIds: {
          canonicalPropertyIds: [canonicalId],
          maintenanceIds: [job.id],
        },
        provenance: "helper_generated_demo",
        unresolvedIssues: jobIssues,
      });
    }

    // 4e. Helper-generated documents (udoc-unit-X-1 Property; udoc-unit-X-2..3 Requires Confirmation)
    for (const doc of helperDocuments) {
      const docManifestId = `mig-uhlp-${doc.id}`;
      relatedDocumentIds.push(doc.id);
      const isTenancyDoc = doc.category === "Tenancy";
      const docScope: RecordScope = isTenancyDoc ? "property" : "unconfirmed";
      const docConfirm: ScopeConfirmationStatus = isTenancyDoc
        ? "confirmed"
        : "requires_confirmation";
      const docIssues = [
        "Helper-generated demo document from getInitialDocumentsForUnit; not a verified stored file.",
      ];
      if (!isTenancyDoc) {
        docIssues.push(
          `Document '${doc.documentName}' (${doc.category}) scope not proven as unit-only vs. building-level; preserved on unit reference pending confirmation.`
        );
      }

      documents.push({
        id: doc.id,
        name: doc.documentName,
        category: doc.category,
        entityType: isTenancyDoc ? "Tenant" : "Property",
        entityReference: `${canonicalCode} — ${u.unitNumber}, ${u.parentProperty}`,
        branchId,
        uploadedBy: doc.uploadedBy,
        uploadedAt: doc.dateUploaded,
        expiryDate: doc.expiryDate,
        fileSize: doc.fileSize,
        fileType: "PDF",
        scope: docScope,
        scopeConfirmationStatus: docConfirm,
        propertyId: canonicalId,
        buildingGroupId: buildingSpec.buildingGroupId,
        provenance: "helper_generated_demo",
        sourceDataset: "UNITS_HELPER_GENERATOR",
        originalRecordId: doc.id,
        legacyPropertyId: u.propertyId,
        legacyUnitId: u.id,
        legacyUnitCode: u.unitNumber,
        scopeNote: isTenancyDoc
          ? "Helper-generated tenancy document."
          : "Helper-generated compliance/maintenance document; scope unconfirmed.",
        unresolvedIssues: docIssues,
        manifestId: docManifestId,
      });

      manifestEntries.push({
        manifestId: docManifestId,
        sourceDataset: "UNITS_HELPER_GENERATOR",
        originalRecordId: doc.id,
        originalRefs: {
          legacyPropertyId: u.propertyId,
          legacyUnitId: u.id,
          legacyUnitCode: u.unitNumber,
          originalAddress: u.parentPropertyFull,
        },
        destination: {
          canonicalPropertyId: canonicalId,
          canonicalPropertyCode: canonicalCode,
          buildingGroupId: buildingSpec.buildingGroupId,
          recordScope: docScope,
        },
        migrationAction: isTenancyDoc ? "preserve" : "requires_confirmation",
        relatedRecordIds: {
          canonicalPropertyIds: [canonicalId],
          documentIds: [doc.id],
        },
        provenance: "helper_generated_demo",
        unresolvedIssues: docIssues,
      });
    }

    // 4f. Canonical RentableProperty record for INITIAL_UNITS_LIST item
    const rentable: RentableProperty = {
      id: canonicalId,
      code: canonicalCode,
      title: `${u.unitNumber}, ${u.parentPropertyFull}`,
      address: {
        unitLabel: u.unitNumber,
        buildingName: null,
        addressLine1: parsedAddr.addressLine1,
        city: buildingSpec.city,
        postcode: buildingSpec.postcode,
        uprn: null,
      },
      propertyCategory: parsedLayout.category,
      branchId,
      branchName: u.branchName,
      portfolioStatus: "Active",
      occupancyStatus: u.status,
      createdAt: "2026-04-01",
      updatedAt: "2026-11-28",
      propertyIdNumber: u.propertyIdNumber || null,
      buildingGroupId: buildingSpec.buildingGroupId,
      floor: parsedLayout.floor,
      roomLayout: parsedLayout.roomLayout,
      bedrooms: parsedLayout.bedrooms,
      bathrooms: parsedLayout.bathrooms,
      floorAreaSqm: null,
      commercialUseClass: null,
      area: null,
      note: u.notes === "–" ? null : u.notes,
      targetRent: u.targetRent,
      depositAmount: u.currentRent ?? u.targetRent,
      vacantSinceDate: subtractDaysIso(REFERENCE_DATE_ISO, u.voidDays),
      landlordId: null,
      landlordName: null,
      heroImage: u.heroImage || null,
      images: u.heroImage
        ? [{ id: `img-${u.id}`, url: u.heroImage, caption: u.unitNumber, uploadedAt: "2026-04-01" }]
        : [],
      provenance: unitProvenance,
      reviewStatus: isUnit2Contradiction
        ? "contradictory_requires_review"
        : issues.length > 0
          ? "requires_confirmation"
          : "verified",
      unresolvedIssues: issues,
      preservedSourceSnapshot: isUnit2Contradiction
        ? {
            id: u.id,
            status: u.status,
            currentRent: u.currentRent,
            currentTenant: u.currentTenant,
            tenancyType: u.tenancyType,
            voidDays: u.voidDays,
            notes: u.notes,
          }
        : undefined,
      legacyRefs: {
        sourceDataset: "INITIAL_UNITS_LIST",
        originalRecordId: u.id,
        legacyPropertyId: u.propertyId,
        legacyPropertyIdNumber: u.propertyIdNumber,
        legacyUnitId: u.id,
        legacyUnitCode: u.unitNumber,
        manifestId,
      },
    };

    properties.push(rentable);

    manifestEntries.push({
      manifestId,
      sourceDataset: "INITIAL_UNITS_LIST",
      originalRecordId: u.id,
      originalRefs: {
        legacyPropertyId: u.propertyId,
        legacyPropertyIdNumber: u.propertyIdNumber,
        legacyUnitId: u.id,
        legacyUnitCode: u.unitNumber,
        originalAddress: u.parentPropertyFull,
      },
      destination: {
        canonicalPropertyId: rentable.id,
        canonicalPropertyCode: rentable.code,
        buildingGroupId: buildingSpec.buildingGroupId,
        recordScope: "property",
      },
      migrationAction:
        isUnit2Contradiction || isPossibleDuplicate || issues.length > 0
          ? "requires_confirmation"
          : "create",
      relatedRecordIds: {
        canonicalPropertyIds: [rentable.id],
        buildingGroupIds: [buildingSpec.buildingGroupId],
        tenancyIds: relatedTenancyIds,
        paymentIds: relatedPaymentIds,
        maintenanceIds: relatedMaintenanceIds,
        documentIds: relatedDocumentIds,
      },
      provenance: unitProvenance,
      unresolvedIssues: issues,
      preservedSourceSnapshot: rentable.preservedSourceSnapshot,
    });
  }

  // ---------------------------------------------------------------------------
  // 5. CORE LEGACY CHILD RECORDS (CONSERVATIVE SCOPE CLASSIFICATION)
  // ---------------------------------------------------------------------------

  // Helper to resolve unambiguous property/unit targets for core records
  function resolveCoreUnitTarget(
    legacyPropertyId: string,
    legacyUnitCode: string | null
  ): {
    propertyId: string | null;
    buildingGroupId: string | null;
    scope: RecordScope;
    confirmation: ScopeConfirmationStatus;
    issues: string[];
  } {
    // Unambiguous single-let properties
    if (!multiUnitParentToBuilding[legacyPropertyId]) {
      const bgId = legacyPropertyId === "prop-003" ? "bldg-007" : null;
      return {
        propertyId: legacyPropertyId,
        buildingGroupId: bgId,
        scope: "property",
        confirmation: "confirmed",
        issues: [],
      };
    }

    // Explicit HMO room code on prop-006
    if (legacyPropertyId === "prop-006" && legacyUnitCode === "U-006R1") {
      return {
        propertyId: "prop-006-r1",
        buildingGroupId: "bldg-002",
        scope: "property",
        confirmation: "confirmed",
        issues: [],
      };
    }

    // Ambiguous U-001A on prop-001 (12 High Street has U-001..U-004 in MOCK_UNITS)
    if (legacyPropertyId === "prop-001" && legacyUnitCode === "U-001A") {
      return {
        propertyId: null,
        buildingGroupId: "bldg-001",
        scope: "unconfirmed",
        confirmation: "requires_confirmation",
        issues: [
          "Legacy unitCode 'U-001A' (Sarah Jenkins, £2,150) on prop-001 does not match any unit code in MOCK_UNITS (U-001..U-004). Preserved on bldg-001 without overwriting unit-01 (John Smith).",
        ],
      };
    }

    return {
      propertyId: null,
      buildingGroupId: multiUnitParentToBuilding[legacyPropertyId] ?? null,
      scope: "unconfirmed",
      confirmation: "requires_confirmation",
      issues: [
        `Target unit/scope on multi-unit parent '${legacyPropertyId}' is not conclusively established in source data.`,
      ],
    };
  }

  // 5a. MOCK_TENANTS (ten-01..ten-06)
  for (const t of MOCK_TENANTS) {
    const resolved = resolveCoreUnitTarget(t.propertyId, t.unitCode);
    const manifestId = `mig-ten-${t.id}`;
    tenants.push({
      id: t.id,
      code: t.code,
      name: t.name,
      type: t.type,
      councilName: t.councilName,
      email: t.email,
      phone: t.phone,
      branchId: t.branchId,
      branchName: t.branchName,
      moveInDate: t.moveInDate,
      monthlyRent: t.monthlyRent,
      balance: t.balance,
      status: t.status,
      sourceRecordKind: "core_tenant",
      scope: resolved.scope,
      scopeConfirmationStatus: resolved.confirmation,
      propertyId: resolved.propertyId,
      buildingGroupId: resolved.buildingGroupId,
      provenance: "original_mock_entity",
      sourceDataset: "MOCK_TENANTS",
      originalRecordId: t.id,
      legacyPropertyId: t.propertyId,
      legacyUnitId: null,
      legacyUnitCode: t.unitCode,
      scopeNote: resolved.issues[0] ?? "Confirmed property-level tenancy.",
      unresolvedIssues: resolved.issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "MOCK_TENANTS",
      originalRecordId: t.id,
      originalRefs: {
        legacyPropertyId: t.propertyId,
        legacyUnitCode: t.unitCode,
        originalAddress: t.propertyTitle,
      },
      destination: {
        canonicalPropertyId: resolved.propertyId,
        buildingGroupId: resolved.buildingGroupId,
        recordScope: resolved.scope,
      },
      migrationAction: resolved.confirmation === "requires_confirmation" ? "requires_confirmation" : "map",
      relatedRecordIds: {
        tenancyIds: [t.id],
        ...(resolved.propertyId ? { canonicalPropertyIds: [resolved.propertyId] } : {}),
        ...(resolved.buildingGroupId ? { buildingGroupIds: [resolved.buildingGroupId] } : {}),
      },
      provenance: "original_mock_entity",
      unresolvedIssues: resolved.issues,
    });
  }

  // 5b. MOCK_LEASES (ls-01..ls-05)
  for (const ls of MOCK_LEASES) {
    const resolved = resolveCoreUnitTarget(ls.propertyId, ls.unitCode);
    const manifestId = `mig-ls-${ls.id}`;
    leases.push({
      id: ls.id,
      leaseNumber: ls.leaseNumber,
      tenantId: ls.tenantId,
      tenantName: ls.tenantName,
      landlordName: ls.landlordName,
      branchId: ls.branchId,
      startDate: ls.startDate,
      endDate: ls.endDate,
      monthlyRent: ls.monthlyRent,
      depositAmount: ls.depositAmount,
      depositScheme: ls.depositScheme,
      status: ls.status,
      scope: resolved.scope,
      scopeConfirmationStatus: resolved.confirmation,
      propertyId: resolved.propertyId,
      buildingGroupId: resolved.buildingGroupId,
      provenance: "original_mock_entity",
      sourceDataset: "MOCK_LEASES",
      originalRecordId: ls.id,
      legacyPropertyId: ls.propertyId,
      legacyUnitId: null,
      legacyUnitCode: ls.unitCode,
      scopeNote: resolved.issues[0] ?? "Confirmed property-level lease.",
      unresolvedIssues: resolved.issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "MOCK_LEASES",
      originalRecordId: ls.id,
      originalRefs: {
        legacyPropertyId: ls.propertyId,
        legacyUnitCode: ls.unitCode,
        originalAddress: ls.propertyTitle,
      },
      destination: {
        canonicalPropertyId: resolved.propertyId,
        buildingGroupId: resolved.buildingGroupId,
        recordScope: resolved.scope,
      },
      migrationAction: resolved.confirmation === "requires_confirmation" ? "requires_confirmation" : "map",
      relatedRecordIds: {
        leaseIds: [ls.id],
        tenancyIds: [ls.tenantId],
        ...(resolved.propertyId ? { canonicalPropertyIds: [resolved.propertyId] } : {}),
      },
      provenance: "original_mock_entity",
      unresolvedIssues: resolved.issues,
    });
  }

  // 5c. MOCK_RENT_INCOME (inc-01..inc-06)
  for (const inc of MOCK_RENT_INCOME) {
    const resolved = resolveCoreUnitTarget(inc.propertyId, inc.unitCode);
    const manifestId = `mig-inc-${inc.id}`;
    payments.push({
      id: inc.id,
      invoiceNumber: inc.invoiceNumber,
      tenantName: inc.tenantName,
      payerType: inc.payerType,
      branchId: inc.branchId,
      period: null,
      dueDate: inc.dueDate,
      paidDate: inc.paidDate,
      amountDue: inc.amountDue,
      amountPaid: inc.amountPaid,
      paymentType: "Rent",
      paymentMethod: inc.paymentMethod,
      status: inc.status,
      isUpcomingSchedule: false,
      scope: resolved.scope,
      scopeConfirmationStatus: resolved.confirmation,
      propertyId: resolved.propertyId,
      buildingGroupId: resolved.buildingGroupId,
      provenance: "original_mock_entity",
      sourceDataset: "MOCK_RENT_INCOME",
      originalRecordId: inc.id,
      legacyPropertyId: inc.propertyId,
      legacyUnitId: null,
      legacyUnitCode: inc.unitCode,
      scopeNote: resolved.issues[0] ?? "Confirmed property-level rent invoice.",
      unresolvedIssues: resolved.issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "MOCK_RENT_INCOME",
      originalRecordId: inc.id,
      originalRefs: {
        legacyPropertyId: inc.propertyId,
        legacyUnitCode: inc.unitCode,
        originalAddress: inc.propertyTitle,
      },
      destination: {
        canonicalPropertyId: resolved.propertyId,
        buildingGroupId: resolved.buildingGroupId,
        recordScope: resolved.scope,
      },
      migrationAction: resolved.confirmation === "requires_confirmation" ? "requires_confirmation" : "map",
      relatedRecordIds: {
        paymentIds: [inc.id],
        ...(resolved.propertyId ? { canonicalPropertyIds: [resolved.propertyId] } : {}),
      },
      provenance: "original_mock_entity",
      unresolvedIssues: resolved.issues,
    });
  }

  // 5d. MOCK_MAINTENANCE_JOBS (mnt-01..mnt-06) — Conservative scope!
  for (const mnt of MOCK_MAINTENANCE_JOBS) {
    const manifestId = `mig-mnt-${mnt.id}`;
    let scope: RecordScope = "property";
    let confirmation: ScopeConfirmationStatus = "confirmed";
    let propertyId: string | null = mnt.propertyId;
    let buildingGroupId: string | null = mnt.propertyId === "prop-003" ? "bldg-007" : null;
    let issues: string[] = [];

    if (mnt.id === "mnt-04") {
      // Explicitly communal fire door on HMO prop-006
      scope = "building";
      confirmation = "confirmed";
      propertyId = null;
      buildingGroupId = "bldg-002";
    } else if (mnt.id === "mnt-01") {
      // U-001A on prop-001 (unmapped unitCode)
      scope = "unconfirmed";
      confirmation = "requires_confirmation";
      propertyId = null;
      buildingGroupId = "bldg-001";
      issues = [
        "Property-level job for unitCode 'U-001A' (Sarah Jenkins) on prop-001; target canonical unit inside 12 High Street requires confirmation.",
      ];
    } else if (mnt.id === "mnt-06") {
      // Bathroom shower valve leak on 4-room, 2-bathroom HMO prop-011 with unitCode=null
      scope = "unconfirmed";
      confirmation = "requires_confirmation";
      propertyId = null;
      buildingGroupId = "bldg-003";
      issues = [
        "Source data does not establish whether 'Bathroom shower valve leak' at 88 St Pauls Road (4-room, 2-bathroom HMO) is a shared communal bathroom (Building-level) or a specific room en-suite (Property-level).",
      ];
    }

    maintenanceJobs.push({
      id: mnt.id,
      jobNumber: mnt.jobNumber,
      title: mnt.title,
      category: mnt.category,
      branchId: mnt.branchId,
      branchName: mnt.branchName,
      reportedBy: mnt.reportedBy,
      contractorId: mnt.contractorId,
      contractorName: mnt.contractorName,
      priority: mnt.priority,
      status: mnt.status,
      reportedDate: mnt.reportedDate,
      scheduledDate: mnt.scheduledDate,
      estimatedCost: mnt.estimatedCost,
      description: mnt.description,
      scope,
      scopeConfirmationStatus: confirmation,
      propertyId,
      buildingGroupId,
      provenance: "original_mock_entity",
      sourceDataset: "MOCK_MAINTENANCE_JOBS",
      originalRecordId: mnt.id,
      legacyPropertyId: mnt.propertyId,
      legacyUnitId: null,
      legacyUnitCode: mnt.unitCode,
      scopeNote: issues[0] ?? (scope === "building" ? "Explicit communal HMO job." : "Confirmed property-level job."),
      unresolvedIssues: issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "MOCK_MAINTENANCE_JOBS",
      originalRecordId: mnt.id,
      originalRefs: {
        legacyPropertyId: mnt.propertyId,
        legacyUnitCode: mnt.unitCode,
        originalAddress: mnt.propertyTitle,
      },
      destination: {
        canonicalPropertyId: propertyId,
        buildingGroupId,
        recordScope: scope,
      },
      migrationAction: confirmation === "requires_confirmation" ? "requires_confirmation" : "map",
      relatedRecordIds: {
        maintenanceIds: [mnt.id],
        ...(propertyId ? { canonicalPropertyIds: [propertyId] } : {}),
        ...(buildingGroupId ? { buildingGroupIds: [buildingGroupId] } : {}),
      },
      provenance: "original_mock_entity",
      unresolvedIssues: issues,
    });
  }

  // 5e. MOCK_INSPECTIONS (ins-01..ins-05)
  for (const ins of MOCK_INSPECTIONS) {
    const manifestId = `mig-ins-${ins.id}`;
    let scope: RecordScope = "property";
    let confirmation: ScopeConfirmationStatus = "confirmed";
    let propertyId: string | null = ins.propertyId;
    let buildingGroupId: string | null = ins.propertyId === "prop-003" ? "bldg-007" : null;
    let issues: string[] = [];

    if (ins.id === "ins-02") {
      // Explicit HMO Safety inspection on prop-006
      scope = "building";
      confirmation = "confirmed";
      propertyId = null;
      buildingGroupId = "bldg-002";
    } else if (ins.id === "ins-01") {
      scope = "unconfirmed";
      confirmation = "requires_confirmation";
      propertyId = null;
      buildingGroupId = "bldg-001";
      issues = [
        "Routine Quarterly inspection for unitCode 'U-001A' on prop-001; target canonical unit inside 12 High Street requires confirmation.",
      ];
    }

    inspections.push({
      id: ins.id,
      reference: ins.reference,
      type: ins.type,
      branchId: ins.branchId,
      branchName: ins.branchName,
      inspectorName: ins.inspectorName,
      scheduledDate: ins.scheduledDate,
      completedDate: ins.completedDate,
      status: ins.status,
      findingsCount: ins.findingsCount,
      summary: ins.summary,
      scope,
      scopeConfirmationStatus: confirmation,
      propertyId,
      buildingGroupId,
      provenance: "original_mock_entity",
      sourceDataset: "MOCK_INSPECTIONS",
      originalRecordId: ins.id,
      legacyPropertyId: ins.propertyId,
      legacyUnitId: null,
      legacyUnitCode: ins.unitCode,
      scopeNote: issues[0] ?? (scope === "building" ? "Explicit HMO safety inspection." : "Confirmed property-level inspection."),
      unresolvedIssues: issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "MOCK_INSPECTIONS",
      originalRecordId: ins.id,
      originalRefs: {
        legacyPropertyId: ins.propertyId,
        legacyUnitCode: ins.unitCode,
        originalAddress: ins.propertyTitle,
      },
      destination: {
        canonicalPropertyId: propertyId,
        buildingGroupId,
        recordScope: scope,
      },
      migrationAction: confirmation === "requires_confirmation" ? "requires_confirmation" : "map",
      relatedRecordIds: {
        inspectionIds: [ins.id],
        ...(propertyId ? { canonicalPropertyIds: [propertyId] } : {}),
        ...(buildingGroupId ? { buildingGroupIds: [buildingGroupId] } : {}),
      },
      provenance: "original_mock_entity",
      unresolvedIssues: issues,
    });
  }

  // 5f. MOCK_KEYS (key-01..key-05)
  for (const key of MOCK_KEYS) {
    const manifestId = `mig-key-${key.id}`;
    let scope: RecordScope = "property";
    let confirmation: ScopeConfirmationStatus = "confirmed";
    let propertyId: string | null = key.propertyId;
    let buildingGroupId: string | null = null;
    let issues: string[] = [];

    if (key.id === "key-03") {
      // Explicit Communal Fob on prop-006
      scope = "building";
      confirmation = "confirmed";
      propertyId = null;
      buildingGroupId = "bldg-002";
    } else if (key.id === "key-01") {
      scope = "unconfirmed";
      confirmation = "requires_confirmation";
      propertyId = null;
      buildingGroupId = "bldg-001";
      issues = [
        "KEY-001-M (Master Set) on prop-001 does not establish whether it is a building-wide master set or a single-flat key set (held by Thames Valley Heating Ltd for mnt-01/U-001A).",
      ];
    }

    keys.push({
      id: key.id,
      keyTag: key.keyTag,
      branchId: key.branchId,
      branchName: key.branchName,
      keyType: key.keyType,
      holderName: key.holderName,
      holderRole: key.holderRole,
      signedOutAt: key.signedOutAt,
      dueBackAt: key.dueBackAt,
      status: key.status,
      scope,
      scopeConfirmationStatus: confirmation,
      propertyId,
      buildingGroupId,
      provenance: "original_mock_entity",
      sourceDataset: "MOCK_KEYS",
      originalRecordId: key.id,
      legacyPropertyId: key.propertyId,
      legacyUnitId: null,
      legacyUnitCode: null,
      scopeNote: issues[0] ?? (scope === "building" ? "Explicit communal building fob." : "Confirmed property-level key set."),
      unresolvedIssues: issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "MOCK_KEYS",
      originalRecordId: key.id,
      originalRefs: {
        legacyPropertyId: key.propertyId,
        originalAddress: key.propertyTitle,
      },
      destination: {
        canonicalPropertyId: propertyId,
        buildingGroupId,
        recordScope: scope,
      },
      migrationAction: confirmation === "requires_confirmation" ? "requires_confirmation" : "map",
      relatedRecordIds: {
        keyIds: [key.id],
        ...(propertyId ? { canonicalPropertyIds: [propertyId] } : {}),
        ...(buildingGroupId ? { buildingGroupIds: [buildingGroupId] } : {}),
      },
      provenance: "original_mock_entity",
      unresolvedIssues: issues,
    });
  }

  // 5g. MOCK_COMPLIANCE (cmp-01..cmp-07)
  for (const cmp of MOCK_COMPLIANCE) {
    const manifestId = `mig-cmp-${cmp.id}`;
    let scope: RecordScope = "property";
    let confirmation: ScopeConfirmationStatus = "confirmed";
    let propertyId: string | null = cmp.propertyId;
    let buildingGroupId: string | null = null;
    let issues: string[] = [];

    if (cmp.id === "cmp-04") {
      // HMO Licence for prop-006
      scope = "building";
      confirmation = "confirmed";
      propertyId = null;
      buildingGroupId = "bldg-002";
    } else if (cmp.id === "cmp-06") {
      // Fire Risk Assessment for prop-011 HMO
      scope = "building";
      confirmation = "confirmed";
      propertyId = null;
      buildingGroupId = "bldg-003";
    } else if (cmp.id === "cmp-01" || cmp.id === "cmp-02") {
      // Gas Safety / EICR on 4-unit prop-001: communal vs. single flat unconfirmed
      scope = "unconfirmed";
      confirmation = "requires_confirmation";
      propertyId = null;
      buildingGroupId = "bldg-001";
      issues = [
        `Source data does not establish whether ${cmp.documentName ?? cmp.certificateType} covers communal services for all 4 units at 12 High Street (Building-level) or a single flat (Property-level).`,
      ];
    }

    complianceItems.push({
      id: cmp.id,
      certificateType: cmp.certificateType,
      certificateNumber: cmp.certificateNumber,
      branchId: cmp.branchId,
      branchName: cmp.branchName,
      issuedDate: cmp.issuedDate,
      expiryDate: cmp.expiryDate,
      provider: cmp.provider,
      status: cmp.status,
      documentName: cmp.documentName,
      scope,
      scopeConfirmationStatus: confirmation,
      propertyId,
      buildingGroupId,
      provenance: "original_mock_entity",
      sourceDataset: "MOCK_COMPLIANCE",
      originalRecordId: cmp.id,
      legacyPropertyId: cmp.propertyId,
      legacyUnitId: null,
      legacyUnitCode: null,
      scopeNote: issues[0] ?? (scope === "building" ? "Explicit HMO building-level certificate." : "Confirmed property-level certificate."),
      unresolvedIssues: issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "MOCK_COMPLIANCE",
      originalRecordId: cmp.id,
      originalRefs: {
        legacyPropertyId: cmp.propertyId,
        originalAddress: cmp.propertyTitle,
      },
      destination: {
        canonicalPropertyId: propertyId,
        buildingGroupId,
        recordScope: scope,
      },
      migrationAction: confirmation === "requires_confirmation" ? "requires_confirmation" : "map",
      relatedRecordIds: {
        complianceIds: [cmp.id],
        ...(cmp.id === "cmp-01" ? { documentIds: ["doc-01"] } : {}),
        ...(propertyId ? { canonicalPropertyIds: [propertyId] } : {}),
        ...(buildingGroupId ? { buildingGroupIds: [buildingGroupId] } : {}),
      },
      provenance: "original_mock_entity",
      unresolvedIssues: issues,
    });
  }

  // 5h. MOCK_EXPENSES (exp-01..exp-05)
  for (const exp of MOCK_EXPENSES) {
    const manifestId = `mig-exp-${exp.id}`;
    let scope: RecordScope = "property";
    let confirmation: ScopeConfirmationStatus = "confirmed";
    let propertyId: string | null = exp.propertyId;
    let buildingGroupId: string | null = null;
    let issues: string[] = [];

    if (exp.id === "exp-03") {
      // Annual HMO fire alarm testing & emergency lighting on prop-006
      scope = "building";
      confirmation = "confirmed";
      propertyId = null;
      buildingGroupId = "bldg-002";
    } else if (exp.id === "exp-05") {
      // HMO communal gas & electricity standing bill on prop-011
      scope = "building";
      confirmation = "confirmed";
      propertyId = null;
      buildingGroupId = "bldg-003";
    } else if (exp.id === "exp-02") {
      // Boiler expansion vessel call-out (£280) on prop-001 (matches mnt-01 / U-001A, but exp-02 omits unitCode)
      scope = "unconfirmed";
      confirmation = "requires_confirmation";
      propertyId = null;
      buildingGroupId = "bldg-001";
      issues = [
        "EXP-3102 (£280 boiler call-out on prop-001) omits unitCode and corresponds to mnt-01 (U-001A); scope/unit inside 12 High Street requires confirmation.",
      ];
    }

    expenses.push({
      id: exp.id,
      reference: exp.reference,
      branchId: exp.branchId,
      category: exp.category,
      vendorName: exp.vendorName,
      date: exp.date,
      amount: exp.amount,
      rechargeableToLandlord: exp.rechargeableToLandlord,
      status: exp.status,
      description: exp.description,
      scope,
      scopeConfirmationStatus: confirmation,
      propertyId,
      buildingGroupId,
      provenance: "original_mock_entity",
      sourceDataset: "MOCK_EXPENSES",
      originalRecordId: exp.id,
      legacyPropertyId: exp.propertyId,
      legacyUnitId: null,
      legacyUnitCode: null,
      scopeNote: issues[0] ?? (scope === "building" ? "Explicit HMO communal expense." : "Confirmed property-level expense."),
      unresolvedIssues: issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "MOCK_EXPENSES",
      originalRecordId: exp.id,
      originalRefs: {
        legacyPropertyId: exp.propertyId,
        originalAddress: exp.propertyTitle,
      },
      destination: {
        canonicalPropertyId: propertyId,
        buildingGroupId,
        recordScope: scope,
      },
      migrationAction: confirmation === "requires_confirmation" ? "requires_confirmation" : "map",
      relatedRecordIds: {
        expenseIds: [exp.id],
        ...(exp.id === "exp-02" ? { maintenanceIds: ["mnt-01"] } : {}),
        ...(propertyId ? { canonicalPropertyIds: [propertyId] } : {}),
        ...(buildingGroupId ? { buildingGroupIds: [buildingGroupId] } : {}),
      },
      provenance: "original_mock_entity",
      unresolvedIssues: issues,
    });
  }

  // 5i. MOCK_FILES (doc-01..doc-06)
  for (const doc of MOCK_FILES) {
    const manifestId = `mig-doc-${doc.id}`;
    let scope: RecordScope = "system";
    let confirmation: ScopeConfirmationStatus = "confirmed";
    const propertyId: string | null = null;
    let buildingGroupId: string | null = null;
    let issues: string[] = [];

    if (doc.id === "doc-04" || doc.id === "doc-05") {
      scope = "system";
      confirmation = "confirmed";
    } else if (doc.id === "doc-03") {
      scope = "building";
      confirmation = "confirmed";
      buildingGroupId = "bldg-002";
    } else if (doc.id === "doc-01") {
      scope = "unconfirmed";
      confirmation = "requires_confirmation";
      buildingGroupId = "bldg-001";
      issues = [
        "CP12_12HighSt_2026.pdf on prop-001 does not establish communal building vs. single flat scope (mirrors cmp-01).",
      ];
    } else if (doc.id === "doc-02") {
      scope = "unconfirmed";
      confirmation = "requires_confirmation";
      buildingGroupId = "bldg-001";
      issues = [
        "AST_Agreement_SarahJenkins_2025.pdf belongs to ten-01 (U-001A on prop-001); target canonical unit inside 12 High Street requires confirmation.",
      ];
    } else if (doc.id === "doc-06") {
      scope = "unconfirmed";
      confirmation = "requires_confirmation";
      buildingGroupId = "bldg-001";
      issues = [
        "Landlord_Statement_Nov2026_Montgomery.xlsx has entityType='Landlord' (LL-201 owns multiple properties: prop-001 and prop-004) but legacy propertyId='prop-001'; likely Landlord/Portfolio-level rather than single property.",
      ];
    }

    documents.push({
      id: doc.id,
      name: doc.name,
      category: doc.category,
      entityType: doc.entityType,
      entityReference: doc.entityReference,
      branchId: doc.branchId,
      uploadedBy: doc.uploadedBy,
      uploadedAt: doc.uploadedAt,
      expiryDate: null,
      fileSize: doc.fileSize,
      fileType: doc.fileType,
      scope,
      scopeConfirmationStatus: confirmation,
      propertyId,
      buildingGroupId,
      provenance: "original_mock_entity",
      sourceDataset: "MOCK_FILES",
      originalRecordId: doc.id,
      legacyPropertyId: doc.propertyId,
      legacyUnitId: null,
      legacyUnitCode: doc.id === "doc-02" ? "U-001A" : null,
      scopeNote: issues[0] ?? (scope === "building" ? "Explicit HMO inspection report." : "System template."),
      unresolvedIssues: issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "MOCK_FILES",
      originalRecordId: doc.id,
      originalRefs: {
        legacyPropertyId: doc.propertyId,
        legacyUnitCode: doc.id === "doc-02" ? "U-001A" : null,
        originalAddress: doc.entityReference,
      },
      destination: {
        canonicalPropertyId: propertyId,
        buildingGroupId,
        recordScope: scope,
      },
      migrationAction: confirmation === "requires_confirmation" ? "requires_confirmation" : "map",
      relatedRecordIds: {
        documentIds: [doc.id],
        ...(doc.id === "doc-01" ? { complianceIds: ["cmp-01"] } : {}),
        ...(doc.id === "doc-02" ? { tenancyIds: ["ten-01"], leaseIds: ["ls-01"] } : {}),
        ...(doc.id === "doc-03" ? { inspectionIds: ["ins-02"] } : {}),
      },
      provenance: "original_mock_entity",
      unresolvedIssues: issues,
    });
  }

  // ---------------------------------------------------------------------------
  // 6. EXPLICIT PROP-001 DETAIL-TAB FIXTURES (PROPERTY_TAB_SEEDER — helper_generated_demo)
  // ---------------------------------------------------------------------------
  const prop001TabTenants = getInitialPropertyTenants("prop-001", []);
  const unitLabelToProp001Canonical: Record<string, string> = {
    "Unit 1": "prop-001-u1",
    "Unit 2": "prop-001-u2",
    "Unit 3": "prop-001-u3",
    "Unit 4": "prop-001-u4",
  };

  for (const pt of prop001TabTenants.current) {
    const manifestId = `mig-ptab-${pt.id}`;
    const targetPropId = unitLabelToProp001Canonical[pt.unit] ?? null;
    const issues = [
      "Detail-tab demo fixture from getInitialPropertyTenants('prop-001'); excluded from verified portfolio summaries.",
    ];
    if (pt.id === "pt-02") {
      issues.push(
        "Unit mismatch with MOCK_UNITS.unit-03-p1: Emily Carter is listed on Unit 2 (£1,450, Council) here vs. Unit 3 (£1,200, Under Maintenance) in MOCK_UNITS."
      );
    }
    if (pt.id === "pt-03") {
      issues.push(
        "Unit mismatch with MOCK_UNITS.unit-03-p1: David Brown is listed on Unit 3 here while MOCK_UNITS lists Emily Carter on Unit 3."
      );
    }

    tenants.push({
      id: pt.id,
      code: pt.id.toUpperCase(),
      name: pt.tenantName,
      type: pt.type === "Council" ? "Council / Housing" : "Private",
      councilName: pt.councilAuthority ?? null,
      email: null,
      phone: null,
      branchId: prop001.branchId,
      branchName: prop001.branchName,
      moveInDate: pt.moveInDate,
      leaseEndDate: pt.leaseEndDate,
      monthlyRent: pt.rentAmount,
      balance: pt.balance,
      status: pt.status,
      sourceRecordKind: "property_tab_tenant",
      scope: targetPropId && issues.length === 1 ? "property" : "unconfirmed",
      scopeConfirmationStatus: issues.length > 1 ? "requires_confirmation" : "confirmed",
      propertyId: targetPropId,
      buildingGroupId: "bldg-001",
      provenance: "helper_generated_demo",
      sourceDataset: "PROPERTY_TAB_SEEDER",
      originalRecordId: pt.id,
      legacyPropertyId: "prop-001",
      legacyUnitId: null,
      legacyUnitCode: pt.unit,
      scopeNote: issues[0],
      unresolvedIssues: issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "PROPERTY_TAB_SEEDER",
      originalRecordId: pt.id,
      originalRefs: {
        legacyPropertyId: "prop-001",
        legacyUnitCode: pt.unit,
        originalAddress: prop001.title,
      },
      destination: {
        canonicalPropertyId: targetPropId,
        buildingGroupId: "bldg-001",
        recordScope: issues.length > 1 ? "unconfirmed" : "property",
      },
      migrationAction: issues.length > 1 ? "requires_confirmation" : "preserve",
      relatedRecordIds: {
        tenancyIds: [pt.id],
        ...(targetPropId ? { canonicalPropertyIds: [targetPropId] } : {}),
      },
      provenance: "helper_generated_demo",
      unresolvedIssues: issues,
    });
  }

  for (const prev of prop001TabTenants.previous) {
    const manifestId = `mig-ptab-${prev.id}`;
    const targetPropId = unitLabelToProp001Canonical[prev.unit] ?? null;
    const issues = [
      "Detail-tab demo previous-tenant fixture from getInitialPropertyTenants('prop-001'); excluded from verified summaries.",
    ];
    tenants.push({
      id: prev.id,
      code: prev.id.toUpperCase(),
      name: prev.tenantName,
      type: prev.type === "Council" ? "Council / Housing" : "Private",
      councilName: null,
      email: null,
      phone: null,
      branchId: prop001.branchId,
      branchName: prop001.branchName,
      moveInDate: prev.moveInDate,
      leaseEndDate: prev.moveOutDate,
      monthlyRent: prev.monthlyRent,
      balance: prev.finalBalance,
      status: "Ended",
      sourceRecordKind: "property_tab_tenant",
      scope: "property",
      scopeConfirmationStatus: "confirmed",
      propertyId: targetPropId,
      buildingGroupId: "bldg-001",
      provenance: "helper_generated_demo",
      sourceDataset: "PROPERTY_TAB_SEEDER",
      originalRecordId: prev.id,
      legacyPropertyId: "prop-001",
      legacyUnitId: null,
      legacyUnitCode: prev.unit,
      scopeNote: issues[0],
      unresolvedIssues: issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "PROPERTY_TAB_SEEDER",
      originalRecordId: prev.id,
      originalRefs: {
        legacyPropertyId: "prop-001",
        legacyUnitCode: prev.unit,
        originalAddress: prop001.title,
      },
      destination: {
        canonicalPropertyId: targetPropId,
        buildingGroupId: "bldg-001",
        recordScope: "property",
      },
      migrationAction: "preserve",
      relatedRecordIds: {
        tenancyIds: [prev.id],
        ...(targetPropId ? { canonicalPropertyIds: [targetPropId] } : {}),
      },
      provenance: "helper_generated_demo",
      unresolvedIssues: issues,
    });
  }

  const prop001TabCerts = getInitialPropertyCertificates("prop-001");
  for (const cert of prop001TabCerts) {
    const manifestId = `mig-ptab-${cert.id}`;
    const issues = [
      "Detail-tab demo certificate from getInitialPropertyCertificates('prop-001'); scope (communal building vs. individual flat) unconfirmed and excluded from verified compliance counts.",
    ];
    complianceItems.push({
      id: cert.id,
      certificateType: cert.certificateType,
      certificateNumber: null,
      branchId: prop001.branchId,
      branchName: prop001.branchName,
      issuedDate: cert.issueDate,
      expiryDate: cert.expiryDate,
      provider: null,
      status: cert.status,
      documentName: cert.fileName,
      fileSize: cert.fileSize,
      notes: cert.notes ?? null,
      scope: "unconfirmed",
      scopeConfirmationStatus: "requires_confirmation",
      propertyId: null,
      buildingGroupId: "bldg-001",
      provenance: "helper_generated_demo",
      sourceDataset: "PROPERTY_TAB_SEEDER",
      originalRecordId: cert.id,
      legacyPropertyId: "prop-001",
      legacyUnitId: null,
      legacyUnitCode: null,
      scopeNote: issues[0],
      unresolvedIssues: issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "PROPERTY_TAB_SEEDER",
      originalRecordId: cert.id,
      originalRefs: {
        legacyPropertyId: "prop-001",
        originalAddress: prop001.title,
      },
      destination: {
        canonicalPropertyId: null,
        buildingGroupId: "bldg-001",
        recordScope: "unconfirmed",
      },
      migrationAction: "requires_confirmation",
      relatedRecordIds: {
        complianceIds: [cert.id],
        buildingGroupIds: ["bldg-001"],
      },
      provenance: "helper_generated_demo",
      unresolvedIssues: issues,
    });
  }

  const prop001TabMaintKeys = getInitialMaintenanceKeysData("prop-001");
  {
    const keyId = "key-tab-prop-001";
    const manifestId = `mig-ptab-${keyId}`;
    const issues = [
      "Detail-tab demo key fixture KEY-001 from getInitialMaintenanceKeysData('prop-001'); overlaps conceptually with MOCK_KEYS.key-01 (KEY-001-M) and has unconfirmed building vs. unit scope.",
    ];
    keys.push({
      id: keyId,
      keyTag: prop001TabMaintKeys.keyInfo.keyTagNumber,
      branchId: prop001.branchId,
      branchName: prop001.branchName,
      keyType: "Master Set",
      holderName: prop001TabMaintKeys.keyInfo.currentlyWith,
      holderRole: null,
      signedOutAt: prop001TabMaintKeys.keyInfo.signedOutDate,
      dueBackAt: prop001TabMaintKeys.keyInfo.expectedReturnDate,
      status: prop001TabMaintKeys.keyInfo.keyStatus,
      notes: prop001TabMaintKeys.keyInfo.notes ?? null,
      scope: "unconfirmed",
      scopeConfirmationStatus: "requires_confirmation",
      propertyId: null,
      buildingGroupId: "bldg-001",
      provenance: "helper_generated_demo",
      sourceDataset: "PROPERTY_TAB_SEEDER",
      originalRecordId: prop001TabMaintKeys.keyInfo.keyTagNumber,
      legacyPropertyId: "prop-001",
      legacyUnitId: null,
      legacyUnitCode: null,
      scopeNote: issues[0],
      unresolvedIssues: issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "PROPERTY_TAB_SEEDER",
      originalRecordId: prop001TabMaintKeys.keyInfo.keyTagNumber,
      originalRefs: {
        legacyPropertyId: "prop-001",
        originalAddress: prop001.title,
      },
      destination: {
        canonicalPropertyId: null,
        buildingGroupId: "bldg-001",
        recordScope: "unconfirmed",
      },
      migrationAction: "requires_confirmation",
      relatedRecordIds: {
        keyIds: [keyId, "key-01"],
        buildingGroupIds: ["bldg-001"],
      },
      provenance: "helper_generated_demo",
      unresolvedIssues: issues,
    });
  }

  for (const pins of prop001TabMaintKeys.inspections) {
    const manifestId = `mig-ptab-${pins.id}`;
    const issues = [
      "Detail-tab demo inspection from getInitialMaintenanceKeysData('prop-001'); unit vs. building scope unconfirmed and excluded from verified inspection KPIs.",
    ];
    inspections.push({
      id: pins.id,
      reference: pins.id.toUpperCase(),
      type: pins.type,
      branchId: prop001.branchId,
      branchName: prop001.branchName,
      inspectorName: pins.inspector,
      scheduledDate: pins.inspectionDate,
      completedDate: pins.status === "Completed" ? pins.inspectionDate : null,
      status: pins.status,
      findingsCount: 0,
      summary: pins.notes,
      scope: "unconfirmed",
      scopeConfirmationStatus: "requires_confirmation",
      propertyId: null,
      buildingGroupId: "bldg-001",
      provenance: "helper_generated_demo",
      sourceDataset: "PROPERTY_TAB_SEEDER",
      originalRecordId: pins.id,
      legacyPropertyId: "prop-001",
      legacyUnitId: null,
      legacyUnitCode: null,
      scopeNote: issues[0],
      unresolvedIssues: issues,
      manifestId,
    });

    manifestEntries.push({
      manifestId,
      sourceDataset: "PROPERTY_TAB_SEEDER",
      originalRecordId: pins.id,
      originalRefs: {
        legacyPropertyId: "prop-001",
        originalAddress: prop001.title,
      },
      destination: {
        canonicalPropertyId: null,
        buildingGroupId: "bldg-001",
        recordScope: "unconfirmed",
      },
      migrationAction: "requires_confirmation",
      relatedRecordIds: {
        inspectionIds: [pins.id],
        buildingGroupIds: ["bldg-001"],
      },
      provenance: "helper_generated_demo",
      unresolvedIssues: issues,
    });
  }

  // ---------------------------------------------------------------------------
  // 7. ASSEMBLE PROVISIONAL COUNTS & RETURN IMMUTABLE CANONICAL STORE
  // ---------------------------------------------------------------------------
  const possibleDuplicatePropertyRecords = properties.filter(
    (p) => p.buildingGroupId === "bldg-007"
  ).length;

  const contradictoryRecords = properties.filter(
    (p) => p.reviewStatus === "contradictory_requires_review"
  ).length;

  const helperGeneratedDemoRecords = manifestEntries.filter(
    (e) => e.provenance === "helper_generated_demo"
  ).length;

  const derivedFromParentUnitCountRecords = manifestEntries.filter(
    (e) => e.provenance === "derived_from_parent_unit_count"
  ).length;

  const recordsRequiringConfirmation = manifestEntries.filter(
    (e) => e.migrationAction === "requires_confirmation"
  ).length;

  return {
    buildingGroups,
    properties,
    tenants,
    leases,
    payments,
    maintenanceJobs,
    inspections,
    keys,
    complianceItems,
    expenses,
    documents,
    manifest: {
      version: "phase-1-v4",
      generatedAt: MIGRATION_TIMESTAMP,
      provisionalCounts: {
        canonicalPropertyRecords: properties.length,
        buildingGroups: buildingGroups.length,
        totalManifestEntries: manifestEntries.length,
        recordsRequiringConfirmation,
        contradictoryRecords,
        helperGeneratedDemoRecords,
        derivedFromParentUnitCountRecords,
        possibleDuplicatePropertyRecords,
      },
      entries: manifestEntries,
    },
  };
}
