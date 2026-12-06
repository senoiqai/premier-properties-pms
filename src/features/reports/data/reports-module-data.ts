import { exportRowsToCsv } from "@/features/properties/shared/download-helper";

export type ReportDateRange =
  | "this_month"
  | "last_month"
  | "last_3_months"
  | "this_quarter"
  | "this_year"
  | "custom";

export type ReportBranch =
  | "All Branches"
  | "Premier Properties Stratford"
  | "Premier Properties Woodford"
  | "Aymont Property";

export type ReportSlug =
  | "portfolio-occupancy"
  | "rent-collection"
  | "profitability"
  | "compliance-audit"
  | "maintenance-spend"
  | "property-inspection";

export interface ReportFilterState {
  dateRange: ReportDateRange;
  customStart: string;
  customEnd: string;
  branch: ReportBranch;
}

export const REPORT_DATE_RANGE_OPTIONS: {
  value: ReportDateRange;
  label: string;
  start: string;
  end: string;
}[] = [
  { value: "this_month", label: "This Month", start: "2026-12-01", end: "2026-12-31" },
  { value: "last_month", label: "Last Month", start: "2026-11-01", end: "2026-11-30" },
  { value: "last_3_months", label: "Last 3 Months", start: "2026-10-01", end: "2026-12-31" },
  { value: "this_quarter", label: "This Quarter", start: "2026-10-01", end: "2026-12-31" },
  { value: "this_year", label: "This Year", start: "2026-01-01", end: "2026-12-31" },
  { value: "custom", label: "Custom Range", start: "2026-01-01", end: "2026-12-31" },
];

export const REPORT_BRANCH_OPTIONS: readonly ReportBranch[] = [
  "All Branches",
  "Premier Properties Stratford",
  "Premier Properties Woodford",
  "Aymont Property",
] as const;

export interface PortfolioPropertyReportRow {
  id: string;
  propertyId: string;
  propertyName: string;
  postcode: string;
  branch: Exclude<ReportBranch, "All Branches">;
  landlordName: string;
  propertyCountWeight: number; // Represents portfolio grouping so totals reconcile cleanly to 48 properties
  totalUnits: number;
  occupiedUnits: number;
  status: "Fully Occupied" | "Partially Vacant" | "Available";
  lastUpdated: string; // YYYY-MM-DD
}

export interface RentCollectionReportRow {
  id: string;
  invoiceNumber: string;
  tenantOrCouncil: string;
  payerType: "Tenant" | "Council";
  propertyName: string;
  unitName: string;
  branch: Exclude<ReportBranch, "All Branches">;
  landlordName: string;
  dueDate: string; // YYYY-MM-DD
  rentDue: number;
  rentCollected: number;
  status: "Paid" | "Part-paid" | "Overdue" | "Awaiting Council";
}

export interface ProfitabilityPropertyRow {
  id: string;
  propertyId: string;
  propertyName: string;
  branch: Exclude<ReportBranch, "All Branches">;
  landlordName: string;
  periodDate: string; // YYYY-MM-DD
  grossIncome: number;
  operatingExpenses: number;
  maintenanceExpenses: number;
}

export interface ComplianceAuditRow {
  id: string;
  recordCode: string;
  certificateType: string;
  propertyName: string;
  unitName: string;
  branch: Exclude<ReportBranch, "All Branches">;
  relatedParty: string;
  issueDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
}

export interface MaintenanceSpendRow {
  id: string;
  ticketId: string;
  issueTitle: string;
  propertyName: string;
  unitName: string;
  branch: Exclude<ReportBranch, "All Branches">;
  contractorName: string;
  category: string;
  reportedDate: string; // YYYY-MM-DD
  status: "Open" | "In Progress" | "Completed";
  cost: number;
}

export interface PropertyInspectionRow {
  id: string;
  inspectionCode: string;
  propertyName: string;
  unitName: string;
  branch: Exclude<ReportBranch, "All Branches">;
  inspector: string;
  inspectionType: "Routine" | "Move-In" | "Move-Out" | "HMO Safety";
  scheduledDate: string; // YYYY-MM-DD
  completedDate?: string; // YYYY-MM-DD
  actionsRequired: number;
}

// Reference date matching the system's current reporting month (Dec 2026)
const REFERENCE_TODAY_ISO = "2026-12-05";

export function formatGbp(amount: number, showDecimals = false): string {
  return `£${amount.toLocaleString("en-GB", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 2,
  })}`;
}

export function formatPct(numerator: number, denominator: number): string {
  if (denominator <= 0) return "0.0%";
  return `${((numerator / denominator) * 100).toFixed(1)}%`;
}

export function calcPctNumber(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Number(((numerator / denominator) * 100).toFixed(1));
}

export function formatUkDate(iso: string | undefined): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || "—";
  const [y, m, d] = iso.split("-").map(Number);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${String(d).padStart(2, "0")} ${months[(m - 1) % 12]} ${y}`;
}

export function getDateBounds(filter: ReportFilterState): {
  start: string;
  end: string;
  label: string;
} {
  if (filter.dateRange === "custom") {
    return {
      start: filter.customStart || "2026-01-01",
      end: filter.customEnd || "2026-12-31",
      label: `${formatUkDate(filter.customStart)} – ${formatUkDate(filter.customEnd)}`,
    };
  }
  const found =
    REPORT_DATE_RANGE_OPTIONS.find((opt) => opt.value === filter.dateRange) ??
    REPORT_DATE_RANGE_OPTIONS[0];
  return { start: found.start, end: found.end, label: found.label };
}

export function matchesDateAndBranch(
  isoDate: string,
  branch: Exclude<ReportBranch, "All Branches">,
  filter: ReportFilterState
): boolean {
  if (filter.branch !== "All Branches" && branch !== filter.branch) {
    return false;
  }
  const { start, end } = getDateBounds(filter);
  if (start && isoDate < start) return false;
  if (end && isoDate > end) return false;
  return true;
}

export function daysBetweenIso(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split("-").map(Number);
  const [ty, tm, td] = toIso.split("-").map(Number);
  const a = Date.UTC(fy, fm - 1, fd);
  const b = Date.UTC(ty, tm - 1, td);
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function getComplianceStatusFromDate(
  expiryDate: string
): "Valid" | "Expiring Soon" | "Expired" {
  const daysLeft = daysBetweenIso(REFERENCE_TODAY_ISO, expiryDate);
  if (daysLeft <= 0) return "Expired";
  if (daysLeft <= 30) return "Expiring Soon";
  return "Valid";
}

export function getInspectionStatusFromDate(
  row: PropertyInspectionRow
): "Completed" | "Upcoming" | "Overdue" {
  if (row.completedDate) return "Completed";
  const daysLeft = daysBetweenIso(REFERENCE_TODAY_ISO, row.scheduledDate);
  if (daysLeft < 0) return "Overdue";
  return "Upcoming";
}

/**
 * Portfolio & Occupancy Dataset:
 * Strictly reconciled so All Branches totals:
 * - Total Properties: 48  (Stratford 18 + Woodford 16 + Aymont 14)
 * - Total Units:      72  (Stratford 28 + Woodford 24 + Aymont 20)
 * - Occupied Units:   66  (Stratford 26 + Woodford 22 + Aymont 18)
 * - Available Units:   6  (Stratford  2 + Woodford  2 + Aymont  2)
 * - Occupancy Rate: 91.7% (66 / 72 × 100 = 91.666... -> 91.7%)
 */
export const PORTFOLIO_OCCUPANCY_ROWS: PortfolioPropertyReportRow[] = [
  {
    id: "po-1",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    postcode: "E15 4AB",
    branch: "Premier Properties Stratford",
    landlordName: "James Carter",
    propertyCountWeight: 6,
    totalUnits: 10,
    occupiedUnits: 9,
    status: "Partially Vacant",
    lastUpdated: "2026-12-04",
  },
  {
    id: "po-2",
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    postcode: "E15 2QN",
    branch: "Premier Properties Stratford",
    landlordName: "Sarah Williams",
    propertyCountWeight: 6,
    totalUnits: 10,
    occupiedUnits: 10,
    status: "Fully Occupied",
    lastUpdated: "2026-12-03",
  },
  {
    id: "po-3",
    propertyId: "prop-005",
    propertyName: "12 High Street",
    postcode: "E15 1RG",
    branch: "Premier Properties Stratford",
    landlordName: "Sarah Wilson",
    propertyCountWeight: 6,
    totalUnits: 8,
    occupiedUnits: 7,
    status: "Partially Vacant",
    lastUpdated: "2026-12-02",
  },
  {
    id: "po-4",
    propertyId: "prop-006",
    propertyName: "78 Victoria Road",
    postcode: "IG8 7LN",
    branch: "Premier Properties Woodford",
    landlordName: "David Brown",
    propertyCountWeight: 6,
    totalUnits: 9,
    occupiedUnits: 9,
    status: "Fully Occupied",
    lastUpdated: "2026-12-04",
  },
  {
    id: "po-5",
    propertyId: "prop-004",
    propertyName: "26 Langley Crescent",
    postcode: "IG8 8PU",
    branch: "Premier Properties Woodford",
    landlordName: "James Carter",
    propertyCountWeight: 5,
    totalUnits: 8,
    occupiedUnits: 7,
    status: "Partially Vacant",
    lastUpdated: "2026-12-01",
  },
  {
    id: "po-6",
    propertyId: "prop-005",
    propertyName: "19 Woodford Green",
    postcode: "IG8 0AD",
    branch: "Premier Properties Woodford",
    landlordName: "Sarah Wilson",
    propertyCountWeight: 5,
    totalUnits: 7,
    occupiedUnits: 6,
    status: "Partially Vacant",
    lastUpdated: "2026-12-03",
  },
  {
    id: "po-7",
    propertyId: "prop-003",
    propertyName: "12 Maple Avenue",
    postcode: "RM10 9YN",
    branch: "Aymont Property",
    landlordName: "Aymont Property Ltd",
    propertyCountWeight: 7,
    totalUnits: 11,
    occupiedUnits: 10,
    status: "Partially Vacant",
    lastUpdated: "2026-12-04",
  },
  {
    id: "po-8",
    propertyId: "prop-003",
    propertyName: "41 Maple Close",
    postcode: "RM10 8TR",
    branch: "Aymont Property",
    landlordName: "Aymont Property Ltd",
    propertyCountWeight: 7,
    totalUnits: 9,
    occupiedUnits: 8,
    status: "Partially Vacant",
    lastUpdated: "2026-12-02",
  },
];

export const RENT_COLLECTION_ROWS: RentCollectionReportRow[] = [
  {
    id: "rc-1",
    invoiceNumber: "INV-2041",
    tenantOrCouncil: "Sarah Jones",
    payerType: "Tenant",
    propertyName: "18 Oak Street",
    unitName: "Unit 3",
    branch: "Premier Properties Stratford",
    landlordName: "James Carter",
    dueDate: "2026-12-01",
    rentDue: 1450,
    rentCollected: 1450,
    status: "Paid",
  },
  {
    id: "rc-2",
    invoiceNumber: "INV-2042",
    tenantOrCouncil: "London Borough of Newham",
    payerType: "Council",
    propertyName: "44 Clemence Road",
    unitName: "Unit 1",
    branch: "Premier Properties Stratford",
    landlordName: "Sarah Williams",
    dueDate: "2026-12-03",
    rentDue: 2600,
    rentCollected: 2600,
    status: "Paid",
  },
  {
    id: "rc-3",
    invoiceNumber: "INV-2043",
    tenantOrCouncil: "Mark Evans",
    payerType: "Tenant",
    propertyName: "12 Maple Avenue",
    unitName: "Unit 2",
    branch: "Aymont Property",
    landlordName: "Aymont Property Ltd",
    dueDate: "2026-12-02",
    rentDue: 1400,
    rentCollected: 700,
    status: "Part-paid",
  },
  {
    id: "rc-4",
    invoiceNumber: "INV-2044",
    tenantOrCouncil: "Daniel Hughes",
    payerType: "Tenant",
    propertyName: "78 Victoria Road",
    unitName: "Flat A",
    branch: "Premier Properties Woodford",
    landlordName: "David Brown",
    dueDate: "2026-12-01",
    rentDue: 1250,
    rentCollected: 0,
    status: "Overdue",
  },
  {
    id: "rc-5",
    invoiceNumber: "INV-2045",
    tenantOrCouncil: "London Borough of Redbridge",
    payerType: "Council",
    propertyName: "26 Langley Crescent",
    unitName: "Flat B",
    branch: "Premier Properties Woodford",
    landlordName: "James Carter",
    dueDate: "2026-12-04",
    rentDue: 2450,
    rentCollected: 2450,
    status: "Paid",
  },
  {
    id: "rc-6",
    invoiceNumber: "INV-2046",
    tenantOrCouncil: "Aymont Council Housing",
    payerType: "Council",
    propertyName: "41 Maple Close",
    unitName: "Unit 1",
    branch: "Aymont Property",
    landlordName: "Aymont Property Ltd",
    dueDate: "2026-12-04",
    rentDue: 2300,
    rentCollected: 1150,
    status: "Part-paid",
  },
  {
    id: "rc-7",
    invoiceNumber: "INV-2047",
    tenantOrCouncil: "Oliver Bennett",
    payerType: "Tenant",
    propertyName: "12 High Street",
    unitName: "Unit 2",
    branch: "Premier Properties Stratford",
    landlordName: "Sarah Wilson",
    dueDate: "2026-12-02",
    rentDue: 1550,
    rentCollected: 1550,
    status: "Paid",
  },
  // November 2026 records
  {
    id: "rc-8",
    invoiceNumber: "INV-1988",
    tenantOrCouncil: "Sarah Jones",
    payerType: "Tenant",
    propertyName: "18 Oak Street",
    unitName: "Unit 3",
    branch: "Premier Properties Stratford",
    landlordName: "James Carter",
    dueDate: "2026-11-05",
    rentDue: 1450,
    rentCollected: 1450,
    status: "Paid",
  },
  {
    id: "rc-9",
    invoiceNumber: "INV-1989",
    tenantOrCouncil: "London Borough of Redbridge",
    payerType: "Council",
    propertyName: "26 Langley Crescent",
    unitName: "Flat B",
    branch: "Premier Properties Woodford",
    landlordName: "James Carter",
    dueDate: "2026-11-10",
    rentDue: 2450,
    rentCollected: 2450,
    status: "Paid",
  },
  {
    id: "rc-10",
    invoiceNumber: "INV-1990",
    tenantOrCouncil: "Chloe Davies",
    payerType: "Tenant",
    propertyName: "12 Maple Avenue",
    unitName: "Unit 4",
    branch: "Aymont Property",
    landlordName: "Aymont Property Ltd",
    dueDate: "2026-11-12",
    rentDue: 1200,
    rentCollected: 800,
    status: "Overdue",
  },
  // October 2026 records
  {
    id: "rc-11",
    invoiceNumber: "INV-1920",
    tenantOrCouncil: "Priya Sharma",
    payerType: "Tenant",
    propertyName: "44 Clemence Road",
    unitName: "Unit 2",
    branch: "Premier Properties Stratford",
    landlordName: "Sarah Williams",
    dueDate: "2026-10-08",
    rentDue: 1650,
    rentCollected: 1650,
    status: "Paid",
  },
  {
    id: "rc-12",
    invoiceNumber: "INV-1921",
    tenantOrCouncil: "Essex County Council",
    payerType: "Council",
    propertyName: "78 Victoria Road",
    unitName: "Flat B",
    branch: "Premier Properties Woodford",
    landlordName: "David Brown",
    dueDate: "2026-10-15",
    rentDue: 2500,
    rentCollected: 2500,
    status: "Paid",
  },
];

export const PROFITABILITY_ROWS: ProfitabilityPropertyRow[] = [
  {
    id: "pr-1",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    branch: "Premier Properties Stratford",
    landlordName: "James Carter",
    periodDate: "2026-12-03",
    grossIncome: 11200,
    operatingExpenses: 7100,
    maintenanceExpenses: 620,
  },
  {
    id: "pr-2",
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    branch: "Premier Properties Stratford",
    landlordName: "Sarah Williams",
    periodDate: "2026-12-04",
    grossIncome: 12400,
    operatingExpenses: 7900,
    maintenanceExpenses: 480,
  },
  {
    id: "pr-3",
    propertyId: "prop-005",
    propertyName: "12 High Street",
    branch: "Premier Properties Stratford",
    landlordName: "Sarah Wilson",
    periodDate: "2026-12-02",
    grossIncome: 9600,
    operatingExpenses: 6150,
    maintenanceExpenses: 390,
  },
  {
    id: "pr-4",
    propertyId: "prop-006",
    propertyName: "78 Victoria Road",
    branch: "Premier Properties Woodford",
    landlordName: "David Brown",
    periodDate: "2026-12-03",
    grossIncome: 10800,
    operatingExpenses: 6950,
    maintenanceExpenses: 540,
  },
  {
    id: "pr-5",
    propertyId: "prop-004",
    propertyName: "26 Langley Crescent",
    branch: "Premier Properties Woodford",
    landlordName: "James Carter",
    periodDate: "2026-12-04",
    grossIncome: 9200,
    operatingExpenses: 5800,
    maintenanceExpenses: 310,
  },
  {
    id: "pr-6",
    propertyId: "prop-003",
    propertyName: "12 Maple Avenue",
    branch: "Aymont Property",
    landlordName: "Aymont Property Ltd",
    periodDate: "2026-12-04",
    grossIncome: 13100,
    operatingExpenses: 8400,
    maintenanceExpenses: 720,
  },
  // November 2026 records
  {
    id: "pr-7",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    branch: "Premier Properties Stratford",
    landlordName: "James Carter",
    periodDate: "2026-11-28",
    grossIncome: 11000,
    operatingExpenses: 7050,
    maintenanceExpenses: 420,
  },
  {
    id: "pr-8",
    propertyId: "prop-006",
    propertyName: "78 Victoria Road",
    branch: "Premier Properties Woodford",
    landlordName: "David Brown",
    periodDate: "2026-11-26",
    grossIncome: 10400,
    operatingExpenses: 6700,
    maintenanceExpenses: 380,
  },
  {
    id: "pr-9",
    propertyId: "prop-003",
    propertyName: "12 Maple Avenue",
    branch: "Aymont Property",
    landlordName: "Aymont Property Ltd",
    periodDate: "2026-11-25",
    grossIncome: 12800,
    operatingExpenses: 8250,
    maintenanceExpenses: 610,
  },
  // October 2026 records
  {
    id: "pr-10",
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    branch: "Premier Properties Stratford",
    landlordName: "Sarah Williams",
    periodDate: "2026-10-28",
    grossIncome: 12100,
    operatingExpenses: 7800,
    maintenanceExpenses: 350,
  },
];

export const COMPLIANCE_AUDIT_ROWS: ComplianceAuditRow[] = [
  {
    id: "ca-1",
    recordCode: "CMP-0101",
    certificateType: "Gas Safety (CP12)",
    propertyName: "18 Oak Street",
    unitName: "Unit 3",
    branch: "Premier Properties Stratford",
    relatedParty: "James Carter",
    issueDate: "2025-12-14",
    expiryDate: "2026-12-14", // Expiring Soon (9d)
  },
  {
    id: "ca-2",
    recordCode: "CMP-0102",
    certificateType: "EICR",
    propertyName: "44 Clemence Road",
    unitName: "Unit 1",
    branch: "Premier Properties Stratford",
    relatedParty: "Sarah Williams",
    issueDate: "2021-12-24",
    expiryDate: "2026-12-24", // Expiring Soon (19d)
  },
  {
    id: "ca-3",
    recordCode: "CMP-0103",
    certificateType: "Fire Safety Certificate",
    propertyName: "12 High Street",
    unitName: "Whole Property",
    branch: "Premier Properties Stratford",
    relatedParty: "Sarah Wilson",
    issueDate: "2026-06-15",
    expiryDate: "2027-06-15", // Valid
  },
  {
    id: "ca-4",
    recordCode: "CMP-0104",
    certificateType: "EPC",
    propertyName: "26 Langley Crescent",
    unitName: "Whole Property",
    branch: "Premier Properties Woodford",
    relatedParty: "James Carter",
    issueDate: "2016-11-15",
    expiryDate: "2026-11-15", // Expired
  },
  {
    id: "ca-5",
    recordCode: "CMP-0105",
    certificateType: "Gas Safety (CP12)",
    propertyName: "78 Victoria Road",
    unitName: "Flat A",
    branch: "Premier Properties Woodford",
    relatedParty: "David Brown",
    issueDate: "2026-04-10",
    expiryDate: "2027-04-10", // Valid
  },
  {
    id: "ca-6",
    recordCode: "CMP-0106",
    certificateType: "HMO Licence",
    propertyName: "19 Woodford Green",
    unitName: "Whole Property",
    branch: "Premier Properties Woodford",
    relatedParty: "Sarah Wilson",
    issueDate: "2026-02-01",
    expiryDate: "2028-02-01", // Valid
  },
  {
    id: "ca-7",
    recordCode: "CMP-0107",
    certificateType: "PAT Testing",
    propertyName: "12 Maple Avenue",
    unitName: "Unit 1",
    branch: "Aymont Property",
    relatedParty: "Aymont Property Ltd",
    issueDate: "2025-12-28",
    expiryDate: "2026-12-28", // Expiring Soon (23d)
  },
  {
    id: "ca-8",
    recordCode: "CMP-0108",
    certificateType: "Legionella Risk Assessment",
    propertyName: "41 Maple Close",
    unitName: "Whole Property",
    branch: "Aymont Property",
    relatedParty: "Aymont Property Ltd",
    issueDate: "2024-11-20",
    expiryDate: "2026-11-20", // Expired
  },
  {
    id: "ca-9",
    recordCode: "CMP-0109",
    certificateType: "EICR",
    propertyName: "12 Maple Avenue",
    unitName: "Unit 4",
    branch: "Aymont Property",
    relatedParty: "Aymont Property Ltd",
    issueDate: "2026-05-12",
    expiryDate: "2031-05-12", // Valid
  },
];

export const MAINTENANCE_SPEND_ROWS: MaintenanceSpendRow[] = [
  {
    id: "ms-1",
    ticketId: "MJ-0128",
    issueTitle: "Leaking Bathroom Tap",
    propertyName: "18 Oak Street",
    unitName: "Unit 3",
    branch: "Premier Properties Stratford",
    contractorName: "ABC Plumbing",
    category: "Plumbing",
    reportedDate: "2026-12-01",
    status: "Open",
    cost: 180,
  },
  {
    id: "ms-2",
    ticketId: "MJ-0127",
    issueTitle: "Heating Pressure Drop",
    propertyName: "44 Clemence Road",
    unitName: "Unit 2",
    branch: "Premier Properties Stratford",
    contractorName: "Apex Heating Solutions",
    category: "Heating & Boiler",
    reportedDate: "2026-12-02",
    status: "Completed",
    cost: 440,
  },
  {
    id: "ms-3",
    ticketId: "MJ-0126",
    issueTitle: "Broken Bedroom Window Pane",
    propertyName: "12 High Street",
    unitName: "Unit 1",
    branch: "Premier Properties Stratford",
    contractorName: "City Glazing",
    category: "Glazing",
    reportedDate: "2026-12-03",
    status: "In Progress",
    cost: 390,
  },
  {
    id: "ms-4",
    ticketId: "MJ-0125",
    issueTitle: "Kitchen Socket RCD Fault",
    propertyName: "78 Victoria Road",
    unitName: "Flat A",
    branch: "Premier Properties Woodford",
    contractorName: "EK Electrical",
    category: "Electrical",
    reportedDate: "2026-12-01",
    status: "Completed",
    cost: 320,
  },
  {
    id: "ms-5",
    ticketId: "MJ-0124",
    issueTitle: "Extractor Fan Replacement",
    propertyName: "26 Langley Crescent",
    unitName: "Flat B",
    branch: "Premier Properties Woodford",
    contractorName: "EK Electrical",
    category: "Electrical",
    reportedDate: "2026-12-04",
    status: "Completed",
    cost: 220,
  },
  {
    id: "ms-6",
    ticketId: "MJ-0123",
    issueTitle: "Roof Flashing & Damp Seal",
    propertyName: "12 Maple Avenue",
    unitName: "Unit 4",
    branch: "Aymont Property",
    contractorName: "Shield Roofing & Damp",
    category: "Roofing",
    reportedDate: "2026-12-02",
    status: "Completed",
    cost: 560,
  },
  {
    id: "ms-7",
    ticketId: "MJ-0122",
    issueTitle: "Front Door Cylinder Lock",
    propertyName: "41 Maple Close",
    unitName: "Unit 1",
    branch: "Aymont Property",
    contractorName: "ABC Plumbing",
    category: "General Maintenance",
    reportedDate: "2026-12-04",
    status: "Open",
    cost: 160,
  },
  // November 2026 records
  {
    id: "ms-8",
    ticketId: "MJ-0119",
    issueTitle: "Boiler Annual Service",
    propertyName: "18 Oak Street",
    unitName: "Unit 1",
    branch: "Premier Properties Stratford",
    contractorName: "Apex Heating Solutions",
    category: "Heating & Boiler",
    reportedDate: "2026-11-20",
    status: "Completed",
    cost: 420,
  },
  {
    id: "ms-9",
    ticketId: "MJ-0118",
    issueTitle: "Hallway Emergency Lighting",
    propertyName: "78 Victoria Road",
    unitName: "Whole Property",
    branch: "Premier Properties Woodford",
    contractorName: "EK Electrical",
    category: "Electrical",
    reportedDate: "2026-11-16",
    status: "Completed",
    cost: 380,
  },
  {
    id: "ms-10",
    ticketId: "MJ-0117",
    issueTitle: "Kitchen Sink Trap & Valve",
    propertyName: "12 Maple Avenue",
    unitName: "Unit 2",
    branch: "Aymont Property",
    contractorName: "ABC Plumbing",
    category: "Plumbing",
    reportedDate: "2026-11-12",
    status: "Completed",
    cost: 290,
  },
];

export const PROPERTY_INSPECTION_ROWS: PropertyInspectionRow[] = [
  {
    id: "ins-1",
    inspectionCode: "INS-401",
    propertyName: "18 Oak Street",
    unitName: "Unit 3",
    branch: "Premier Properties Stratford",
    inspector: "John Miller",
    inspectionType: "Routine",
    scheduledDate: "2026-12-02",
    completedDate: "2026-12-02",
    actionsRequired: 1,
  },
  {
    id: "ins-2",
    inspectionCode: "INS-402",
    propertyName: "44 Clemence Road",
    unitName: "Unit 1",
    branch: "Premier Properties Stratford",
    inspector: "Daniel Cooper",
    inspectionType: "HMO Safety",
    scheduledDate: "2026-12-03",
    completedDate: "2026-12-03",
    actionsRequired: 0,
  },
  {
    id: "ins-3",
    inspectionCode: "INS-403",
    propertyName: "12 High Street",
    unitName: "Unit 2",
    branch: "Premier Properties Stratford",
    inspector: "John Miller",
    inspectionType: "Routine",
    scheduledDate: "2026-12-14",
    actionsRequired: 0,
  },
  {
    id: "ins-4",
    inspectionCode: "INS-404",
    propertyName: "78 Victoria Road",
    unitName: "Flat A",
    branch: "Premier Properties Woodford",
    inspector: "Samira Ali",
    inspectionType: "Move-In",
    scheduledDate: "2026-12-01",
    completedDate: "2026-12-01",
    actionsRequired: 0,
  },
  {
    id: "ins-5",
    inspectionCode: "INS-405",
    propertyName: "26 Langley Crescent",
    unitName: "Flat B",
    branch: "Premier Properties Woodford",
    inspector: "Samira Ali",
    inspectionType: "Routine",
    scheduledDate: "2026-12-03", // Past 2026-12-05 with no completedDate -> Overdue
    actionsRequired: 2,
  },
  {
    id: "ins-6",
    inspectionCode: "INS-406",
    propertyName: "12 Maple Avenue",
    unitName: "Unit 4",
    branch: "Aymont Property",
    inspector: "Daniel Cooper",
    inspectionType: "HMO Safety",
    scheduledDate: "2026-12-04",
    completedDate: "2026-12-04",
    actionsRequired: 1,
  },
  {
    id: "ins-7",
    inspectionCode: "INS-407",
    propertyName: "41 Maple Close",
    unitName: "Unit 2",
    branch: "Aymont Property",
    inspector: "John Miller",
    inspectionType: "Move-Out",
    scheduledDate: "2026-12-18",
    actionsRequired: 0,
  },
  // November 2026 records
  {
    id: "ins-8",
    inspectionCode: "INS-392",
    propertyName: "18 Oak Street",
    unitName: "Unit 1",
    branch: "Premier Properties Stratford",
    inspector: "John Miller",
    inspectionType: "Routine",
    scheduledDate: "2026-11-18",
    completedDate: "2026-11-18",
    actionsRequired: 0,
  },
  {
    id: "ins-9",
    inspectionCode: "INS-393",
    propertyName: "19 Woodford Green",
    unitName: "Whole Property",
    branch: "Premier Properties Woodford",
    inspector: "Samira Ali",
    inspectionType: "HMO Safety",
    scheduledDate: "2026-11-22",
    completedDate: "2026-11-22",
    actionsRequired: 1,
  },
];

export function filterPortfolioRows(filter: ReportFilterState) {
  return PORTFOLIO_OCCUPANCY_ROWS.filter((row) =>
    filter.branch === "All Branches" ? true : row.branch === filter.branch
  );
}

export function computePortfolioKpis(filter: ReportFilterState) {
  const rows = filterPortfolioRows(filter);
  const totalProperties = rows.reduce((s, r) => s + r.propertyCountWeight, 0);
  const totalUnits = rows.reduce((s, r) => s + r.totalUnits, 0);
  const occupiedUnits = rows.reduce((s, r) => s + Math.min(r.occupiedUnits, r.totalUnits), 0);
  const availableUnits = Math.max(0, totalUnits - occupiedUnits);
  const occupancyRate = calcPctNumber(occupiedUnits, totalUnits);
  return {
    rows,
    totalProperties,
    totalUnits,
    occupiedUnits,
    availableUnits,
    occupancyRate,
  };
}

export function exportReportBySlug(slug: ReportSlug, filter: ReportFilterState): number {
  const { label } = getDateBounds(filter);
  const branchTag = filter.branch.replace(/[^a-zA-Z0-9]+/g, "_").toLowerCase();

  if (slug === "portfolio-occupancy") {
    const { rows } = computePortfolioKpis(filter);
    exportRowsToCsv(
      `portfolio_occupancy_${branchTag}.csv`,
      [
        "Property",
        "Postcode",
        "Branch",
        "Landlord",
        "Properties in Group",
        "Total Units",
        "Occupied Units",
        "Available Units",
        "Occupancy Rate",
        "Status",
      ],
      rows.map((r) => [
        r.propertyName,
        r.postcode,
        r.branch,
        r.landlordName,
        r.propertyCountWeight,
        r.totalUnits,
        r.occupiedUnits,
        r.totalUnits - r.occupiedUnits,
        formatPct(r.occupiedUnits, r.totalUnits),
        r.status,
      ])
    );
    return rows.length;
  }

  if (slug === "rent-collection") {
    const rows = RENT_COLLECTION_ROWS.filter((r) =>
      matchesDateAndBranch(r.dueDate, r.branch, filter)
    );
    exportRowsToCsv(
      `rent_collection_${branchTag}.csv`,
      [
        "Invoice No",
        "Tenant / Council",
        "Payer Type",
        "Property",
        "Unit",
        "Branch",
        "Due Date",
        "Rent Due (GBP)",
        "Rent Collected (GBP)",
        "Outstanding Arrears (GBP)",
        "Status",
      ],
      rows.map((r) => [
        r.invoiceNumber,
        r.tenantOrCouncil,
        r.payerType,
        r.propertyName,
        r.unitName,
        r.branch,
        formatUkDate(r.dueDate),
        r.rentDue.toFixed(2),
        r.rentCollected.toFixed(2),
        Math.max(0, r.rentDue - r.rentCollected).toFixed(2),
        r.status,
      ])
    );
    return rows.length;
  }

  if (slug === "profitability") {
    const rows = PROFITABILITY_ROWS.filter((r) =>
      matchesDateAndBranch(r.periodDate, r.branch, filter)
    );
    exportRowsToCsv(
      `profitability_pnl_${branchTag}.csv`,
      [
        "Period Date",
        "Property",
        "Branch",
        "Landlord",
        "Gross Income (GBP)",
        "Operating Expenses (GBP)",
        "Maintenance Expenses (GBP)",
        "Net Profit (GBP)",
      ],
      rows.map((r) => [
        formatUkDate(r.periodDate),
        r.propertyName,
        r.branch,
        r.landlordName,
        r.grossIncome.toFixed(2),
        r.operatingExpenses.toFixed(2),
        r.maintenanceExpenses.toFixed(2),
        (r.grossIncome - r.operatingExpenses - r.maintenanceExpenses).toFixed(2),
      ])
    );
    return rows.length;
  }

  if (slug === "compliance-audit") {
    const rows = COMPLIANCE_AUDIT_ROWS.filter((r) =>
      filter.branch === "All Branches" ? true : r.branch === filter.branch
    );
    exportRowsToCsv(
      `compliance_audit_${branchTag}.csv`,
      [
        "Record Code",
        "Certificate Type",
        "Property",
        "Unit",
        "Branch",
        "Related Party",
        "Issue Date",
        "Expiry Date",
        "Status",
      ],
      rows.map((r) => [
        r.recordCode,
        r.certificateType,
        r.propertyName,
        r.unitName,
        r.branch,
        r.relatedParty,
        formatUkDate(r.issueDate),
        formatUkDate(r.expiryDate),
        getComplianceStatusFromDate(r.expiryDate),
      ])
    );
    return rows.length;
  }

  if (slug === "maintenance-spend") {
    const rows = MAINTENANCE_SPEND_ROWS.filter((r) =>
      matchesDateAndBranch(r.reportedDate, r.branch, filter)
    );
    exportRowsToCsv(
      `maintenance_spend_${branchTag}.csv`,
      [
        "Ticket ID",
        "Issue Title",
        "Property",
        "Unit",
        "Branch",
        "Contractor",
        "Category",
        "Reported Date",
        "Status",
        "Cost (GBP)",
      ],
      rows.map((r) => [
        r.ticketId,
        r.issueTitle,
        r.propertyName,
        r.unitName,
        r.branch,
        r.contractorName,
        r.category,
        formatUkDate(r.reportedDate),
        r.status,
        r.cost.toFixed(2),
      ])
    );
    return rows.length;
  }

  // property-inspection
  const rows = PROPERTY_INSPECTION_ROWS.filter((r) =>
    matchesDateAndBranch(r.scheduledDate, r.branch, filter)
  );
  exportRowsToCsv(
    `property_inspections_${branchTag}.csv`,
    [
      "Inspection Code",
      "Property",
      "Unit",
      "Branch",
      "Inspector",
      "Type",
      "Scheduled Date",
      "Completed Date",
      "Status",
      "Actions Required",
    ],
    rows.map((r) => [
      r.inspectionCode,
      r.propertyName,
      r.unitName,
      r.branch,
      r.inspector,
      r.inspectionType,
      formatUkDate(r.scheduledDate),
      r.completedDate ? formatUkDate(r.completedDate) : "—",
      getInspectionStatusFromDate(r),
      r.actionsRequired,
    ])
  );
  void label;
  return rows.length;
}

export function exportExecutiveSummaryIndex(filter: ReportFilterState) {
  const { label } = getDateBounds(filter);
  const portfolio = computePortfolioKpis(filter);
  const rentRows = RENT_COLLECTION_ROWS.filter((r) =>
    matchesDateAndBranch(r.dueDate, r.branch, filter)
  );
  const rentDue = rentRows.reduce((s, r) => s + r.rentDue, 0);
  const rentCollected = rentRows.reduce((s, r) => s + r.rentCollected, 0);
  const profitRows = PROFITABILITY_ROWS.filter((r) =>
    matchesDateAndBranch(r.periodDate, r.branch, filter)
  );
  const netProfit = profitRows.reduce(
    (s, r) => s + (r.grossIncome - r.operatingExpenses - r.maintenanceExpenses),
    0
  );
  const compRows = COMPLIANCE_AUDIT_ROWS.filter((r) =>
    filter.branch === "All Branches" ? true : r.branch === filter.branch
  );
  const validComp = compRows.filter(
    (r) => getComplianceStatusFromDate(r.expiryDate) === "Valid"
  ).length;
  const maintRows = MAINTENANCE_SPEND_ROWS.filter((r) =>
    matchesDateAndBranch(r.reportedDate, r.branch, filter)
  );
  const maintSpend = maintRows.reduce((s, r) => s + r.cost, 0);
  const inspRows = PROPERTY_INSPECTION_ROWS.filter((r) =>
    matchesDateAndBranch(r.scheduledDate, r.branch, filter)
  );
  const completedInsp = inspRows.filter(
    (r) => getInspectionStatusFromDate(r) === "Completed"
  ).length;

  exportRowsToCsv(
    "premier_properties_reports_summary.csv",
    ["Report", "Period", "Branch", "Key Metric", "Value"],
    [
      [
        "Portfolio & Occupancy Report",
        label,
        filter.branch,
        `${portfolio.occupiedUnits}/${portfolio.totalUnits} units occupied`,
        `${portfolio.occupancyRate.toFixed(1)}%`,
      ],
      [
        "Rent Collection & Arrears Report",
        label,
        filter.branch,
        `Collected vs Due (${formatGbp(rentCollected)} / ${formatGbp(rentDue)})`,
        formatPct(rentCollected, rentDue),
      ],
      [
        "Property & Landlord Profitability (P&L)",
        label,
        filter.branch,
        "Net Profit",
        formatGbp(netProfit),
      ],
      [
        "Compliance & Expiry Audit Report",
        label,
        filter.branch,
        `${validComp}/${compRows.length} valid certificates`,
        formatPct(validComp, compRows.length),
      ],
      [
        "Maintenance & Contractor Spend Report",
        label,
        filter.branch,
        `${maintRows.length} jobs recorded`,
        formatGbp(maintSpend),
      ],
      [
        "Property Inspection Report",
        label,
        filter.branch,
        `${completedInsp}/${inspRows.length} completed`,
        formatPct(completedInsp, inspRows.length),
      ],
    ]
  );
}
