import type { LeaseRecord } from "@/types/entities";

export type PropertyTenantType = "Private" | "Council";
export type PropertyTenantStatus = "Active" | "Notice Given" | "Arrears";
export type ESignatureStatus = "Signed" | "Pending";
export type TenantCategoryTab = "current" | "previous" | "council";

export interface PropertyTenantRecord {
  id: string;
  unit: string;
  tenantName: string;
  type: PropertyTenantType;
  councilAuthority?: string | null;
  moveInDate: string; // ISO YYYY-MM-DD
  leaseEndDate: string; // ISO YYYY-MM-DD
  rentAmount: number;
  balance: number;
  eSignature: ESignatureStatus;
  status: PropertyTenantStatus;
}

export interface PreviousTenantRecord {
  id: string;
  tenantName: string;
  unit: string;
  type: PropertyTenantType;
  moveInDate: string; // ISO YYYY-MM-DD
  moveOutDate: string; // ISO YYYY-MM-DD
  monthlyRent: number;
  finalBalance: number;
  depositStatus: string;
  tenancyStatus: "Ended" | "Renewed" | "Terminated";
  endReason: string;
  notes: string;
}

/**
 * Sample mock records for Property ID 70653 (prop-001) matching Tenants.png,
 * with clean fallback derivation for other properties.
 */
export function getInitialPropertyTenants(
  propertyId: string,
  leases: LeaseRecord[]
): { current: PropertyTenantRecord[]; previous: PreviousTenantRecord[] } {
  if (propertyId === "prop-001") {
    return {
      current: [
        {
          id: "pt-01",
          unit: "Unit 1",
          tenantName: "John Smith",
          type: "Private",
          councilAuthority: null,
          moveInDate: "2026-04-01",
          leaseEndDate: "2027-03-31",
          rentAmount: 1250,
          balance: 0,
          eSignature: "Signed",
          status: "Active",
        },
        {
          id: "pt-02",
          unit: "Unit 2",
          tenantName: "Emily Carter",
          type: "Council",
          councilAuthority: "Local Housing Authority",
          moveInDate: "2026-06-01",
          leaseEndDate: "2027-05-31",
          rentAmount: 1450,
          balance: 0,
          eSignature: "Signed",
          status: "Active",
        },
        {
          id: "pt-03",
          unit: "Unit 3",
          tenantName: "David Brown",
          type: "Private",
          councilAuthority: null,
          moveInDate: "2026-05-15",
          leaseEndDate: "2027-05-14",
          rentAmount: 1200,
          balance: 0,
          eSignature: "Signed",
          status: "Active",
        },
      ],
      previous: [
        {
          id: "prev-01",
          tenantName: "David Brown",
          unit: "Unit 1",
          type: "Private",
          moveInDate: "2025-04-01",
          moveOutDate: "2026-03-31",
          monthlyRent: 1200,
          finalBalance: 0,
          depositStatus: "Returned in full",
          tenancyStatus: "Ended",
          endReason: "Fixed-term AST completed; transferred to Unit 3",
          notes: "Move-out inspection passed with no deductions.",
        },
        {
          id: "prev-02",
          tenantName: "David Brown",
          unit: "Unit 1",
          type: "Private",
          moveInDate: "2025-04-01",
          moveOutDate: "2026-03-31",
          monthlyRent: 1200,
          finalBalance: 0,
          depositStatus: "Returned in full",
          tenancyStatus: "Ended",
          endReason: "Historical renewal record archived",
          notes: "All rent statements settled prior to checkout.",
        },
      ],
    };
  }

  const derivedCurrent: PropertyTenantRecord[] = leases.map((ls, idx) => {
    const isCouncil =
      ls.tenantName.toLowerCase().includes("council") ||
      ls.tenantName.toLowerCase().startsWith("lb ");
    return {
      id: `pt-${ls.id}-${idx}`,
      unit: ls.unitCode,
      tenantName: ls.tenantName,
      type: isCouncil ? "Council" : "Private",
      councilAuthority: isCouncil ? "Local Housing Authority" : null,
      moveInDate: ls.startDate,
      leaseEndDate: ls.endDate,
      rentAmount: ls.monthlyRent,
      balance: 0,
      eSignature: "Signed",
      status: "Active",
    };
  });

  return { current: derivedCurrent, previous: [] };
}

export function formatGBPExact(amount: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatGBPMonthly(amount: number): string {
  const base = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
  return `${base}/month`;
}
