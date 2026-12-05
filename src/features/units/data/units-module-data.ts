export type UnitOccupancyStatus =
  | "Occupied"
  | "Available"
  | "Under Maintenance"
  | "On Hold";

export interface UnitListRecord {
  id: string;
  unitNumber: string;
  propertyId: string;
  propertyIdNumber: string;
  parentProperty: string;
  parentPropertyFull: string;
  branchName: string;
  floorRoomType: string;
  targetRent: number;
  currentRent: number | null;
  currentTenant: string | null;
  tenancyType: "Private Tenant" | "Council Placement" | null;
  voidDays: number | null;
  status: UnitOccupancyStatus;
  notes: string;
  heroImage: string;
}

export interface UnitTenancyDetails {
  tenantName: string;
  tenancyType: "Private Tenant" | "Council Placement";
  placementSource: string;
  startDate: string; // ISO YYYY-MM-DD
  endDate: string; // ISO YYYY-MM-DD
  rentAmount: number;
  deposit: number;
  paymentFrequency: "Monthly" | "Weekly" | "Quarterly";
  tenancyStatus: "Active" | "Notice Given" | "Ended";
  placementType: "Private" | "Council";
  contractRef: string;
  noticePeriod: string;
  responsibleParty: string;
}

export interface UnitTenancyHistoryRow {
  id: string;
  period: string;
  tenantName: string;
  tenancyType: "Private Tenant" | "Council Placement";
  rentAmount: number;
  status: "Active" | "Ended";
  deposit: number;
  notes: string;
}

export interface UnitTimelineItem {
  id: string;
  date: string;
  title: string;
  description: string;
}

export interface UnitRentInformation {
  targetRent: number;
  currentRent: number;
  paymentFrequency: "Monthly" | "Weekly" | "Quarterly";
  rentReviewDate: string;
  lastRentChange: string;
  rentIncreaseNext: string;
  totalDueTenancy: number;
  totalPaidTenancy: number;
  monthsPaid: number;
  totalMonths: number;
  nextPaymentDue: number;
  outstandingKpiDisplay: number;
}

export interface UnitPaymentRow {
  id: string;
  paymentDate: string; // ISO YYYY-MM-DD
  period: string;
  amount: number;
  type: "Rent" | "Deposit" | "Adjustment";
  status: "Paid" | "Pending" | "Overdue";
  reference: string;
}

export interface UnitUpcomingPaymentRow {
  id: string;
  dueDate: string; // ISO YYYY-MM-DD
  period: string;
  amount: number;
  status: "Due" | "Paid" | "Overdue";
}

export type UnitMaintenanceJobStatus =
  | "Open"
  | "In Progress"
  | "Awaiting Invoice"
  | "Completed";

export interface UnitMaintenancePhoto {
  id: string;
  url: string;
  caption: string;
}

export interface UnitMaintenanceJob {
  id: string;
  ticketId: string;
  issue: string;
  description: string;
  priority: "Urgent" | "Routine" | "Emergency" | "Low";
  assignedTo: string;
  status: UnitMaintenanceJobStatus;
  cost: number;
  reportedDate: string; // ISO YYYY-MM-DD
  photos: UnitMaintenancePhoto[];
}

export type UnitDocumentCategory =
  | "Tenancy"
  | "Property"
  | "Maintenance"
  | "Compliance";

export interface UnitDocumentRecord {
  id: string;
  documentName: string;
  category: UnitDocumentCategory;
  dateUploaded: string; // ISO YYYY-MM-DD
  expiryDate: string | null;
  uploadedBy: string;
  fileSize: string;
}

export const INITIAL_UNITS_LIST: UnitListRecord[] = [
  {
    id: "unit-1",
    unitNumber: "Unit 1",
    propertyId: "prop-001",
    propertyIdNumber: "70653",
    parentProperty: "44 Clemence Road",
    parentPropertyFull: "44 Clemence Road, RM10 9YN",
    branchName: "East London",
    floorRoomType: "1st Floor / 1-Bed",
    targetRent: 1200,
    currentRent: 1150,
    currentTenant: "Sarah Jones",
    tenancyType: "Private Tenant",
    voidDays: null,
    status: "Occupied",
    notes: "–",
    heroImage: "/images/property-exterior.svg",
  },
  {
    id: "unit-2",
    unitNumber: "Unit 2",
    propertyId: "prop-001",
    propertyIdNumber: "70653",
    parentProperty: "44 Clemence Road",
    parentPropertyFull: "44 Clemence Road, RM10 9YN",
    branchName: "East London",
    floorRoomType: "Ground / Studio",
    targetRent: 900,
    currentRent: null,
    currentTenant: "Sarah Jones",
    tenancyType: "Private Tenant",
    voidDays: 24,
    status: "Available",
    notes: "Ready for new placement viewing.",
    heroImage: "/images/property-living.svg",
  },
  {
    id: "unit-3",
    unitNumber: "Unit 3",
    propertyId: "prop-003",
    propertyIdNumber: "70655",
    parentProperty: "18 Oak Street",
    parentPropertyFull: "18 Oak Street, E7 8JD",
    branchName: "East London",
    floorRoomType: "2nd Floor / En-suite",
    targetRent: 750,
    currentRent: 720,
    currentTenant: "Council Placement",
    tenancyType: "Council Placement",
    voidDays: null,
    status: "Occupied",
    notes: "Active council housing nomination.",
    heroImage: "/images/property-kitchen.svg",
  },
  {
    id: "unit-4",
    unitNumber: "Unit 4",
    propertyId: "prop-004",
    propertyIdNumber: "70656",
    parentProperty: "12 Maple Avenue",
    parentPropertyFull: "12 Maple Avenue, N1 2QP",
    branchName: "North London",
    floorRoomType: "Ground / 2-Bed",
    targetRent: 1300,
    currentRent: null,
    currentTenant: null,
    tenancyType: null,
    voidDays: 12,
    status: "Under Maintenance",
    notes: "Bathroom tiling and boiler servicing underway.",
    heroImage: "/images/property-exterior.svg",
  },
  {
    id: "unit-5",
    unitNumber: "Unit 5",
    propertyId: "prop-003",
    propertyIdNumber: "70655",
    parentProperty: "18 Oak Street",
    parentPropertyFull: "18 Oak Street, E7 8JD",
    branchName: "East London",
    floorRoomType: "1st Floor / 1-Bed",
    targetRent: 850,
    currentRent: null,
    currentTenant: null,
    tenancyType: null,
    voidDays: 8,
    status: "Available",
    notes: "Freshly painted and deep cleaned.",
    heroImage: "/images/property-living.svg",
  },
  // Additional mock units (6–25) to support full 25-unit pagination and filtering
  ...Array.from({ length: 20 }, (_, i): UnitListRecord => {
    const num = i + 6;
    const props = [
      { id: "prop-001", pid: "70653", name: "44 Clemence Road", full: "44 Clemence Road, RM10 9YN", branch: "East London" },
      { id: "prop-003", pid: "70655", name: "18 Oak Street", full: "18 Oak Street, E7 8JD", branch: "East London" },
      { id: "prop-004", pid: "70656", name: "12 Maple Avenue", full: "12 Maple Avenue, N1 2QP", branch: "North London" },
      { id: "prop-005", pid: "70657", name: "26 Langley Crescent", full: "26 Langley Crescent, RM9 4RX", branch: "Barking & Dagenham" },
    ];
    const p = props[i % props.length];
    const layouts = ["Ground / Studio", "1st Floor / 1-Bed", "2nd Floor / En-suite", "Ground / 2-Bed"];
    const statuses: UnitOccupancyStatus[] = ["Occupied", "Occupied", "Available", "Occupied", "Under Maintenance"];
    const status = statuses[i % statuses.length];
    const targetRent = 800 + (i % 6) * 100;
    const isOccupied = status === "Occupied";
    const tenants = ["Daniel Evans", "Council Placement", "Priya Sharma", "Hannah Brooks", "Council Placement"];

    return {
      id: `unit-${num}`,
      unitNumber: `Unit ${num}`,
      propertyId: p.id,
      propertyIdNumber: p.pid,
      parentProperty: p.name,
      parentPropertyFull: p.full,
      branchName: p.branch,
      floorRoomType: layouts[i % layouts.length],
      targetRent,
      currentRent: isOccupied ? targetRent - 25 : null,
      currentTenant: isOccupied ? tenants[i % tenants.length] : null,
      tenancyType: isOccupied
        ? tenants[i % tenants.length] === "Council Placement"
          ? "Council Placement"
          : "Private Tenant"
        : null,
      voidDays: isOccupied ? null : 5 + ((i * 7) % 32),
      status,
      notes: "–",
      heroImage: i % 2 === 0 ? "/images/property-exterior.svg" : "/images/property-living.svg",
    };
  }),
];

export function getUnitByIdFromInitial(unitId: string): UnitListRecord {
  return (
    INITIAL_UNITS_LIST.find((u) => u.id === unitId) ?? {
      ...INITIAL_UNITS_LIST[0],
      id: unitId,
    }
  );
}

export function getInitialTenancyForUnit(unit: UnitListRecord): {
  details: UnitTenancyDetails;
  history: UnitTenancyHistoryRow[];
  timeline: UnitTimelineItem[];
} {
  const isUnit1 = unit.id === "unit-1";
  const rent = unit.currentRent ?? unit.targetRent;
  const tenant = unit.currentTenant ?? "Sarah Jones";
  const type = unit.tenancyType ?? "Private Tenant";

  return {
    details: {
      tenantName: isUnit1 ? "Sarah Jones" : tenant,
      tenancyType: isUnit1 ? "Private Tenant" : type,
      placementSource: type === "Council Placement" ? "Local Housing Authority" : "–",
      startDate: "2026-04-01",
      endDate: "2027-03-31",
      rentAmount: isUnit1 ? 1150 : rent,
      deposit: isUnit1 ? 1150 : rent,
      paymentFrequency: "Monthly",
      tenancyStatus: unit.status === "Occupied" ? "Active" : "Ended",
      placementType: type === "Council Placement" ? "Council" : "Private",
      contractRef: `PJ-2026-00${unit.id === "unit-1" ? "17" : unit.id.replace(/\D/g, "").padStart(2, "0")}`,
      noticePeriod: "2 Months",
      responsibleParty: type === "Council Placement" ? "Council Authority" : "Tenant",
    },
    history: [
      {
        id: `th-${unit.id}-1`,
        period: "01 Apr 2026 – 31 Mar 2027",
        tenantName: isUnit1 ? "Sarah Jones" : tenant,
        tenancyType: isUnit1 ? "Private Tenant" : type,
        rentAmount: isUnit1 ? 1150 : rent,
        status: "Active",
        deposit: isUnit1 ? 1150 : rent,
        notes: "Current active AST agreement. Deposit protected in DPS.",
      },
      {
        id: `th-${unit.id}-2`,
        period: "01 Apr 2025 – 31 Mar 2026",
        tenantName: "James Miller",
        tenancyType: "Private Tenant",
        rentAmount: 1100,
        status: "Ended",
        deposit: 1100,
        notes: "Completed 12-month fixed term with full deposit returned.",
      },
    ],
    timeline: [
      {
        id: `utl-${unit.id}-1`,
        date: "01 Apr 2026",
        title: "Tenancy Started",
        description: `Tenancy started for ${isUnit1 ? "Sarah Jones" : tenant}.`,
      },
      {
        id: `utl-${unit.id}-2`,
        date: "15 Mar 2026",
        title: "Tenancy Agreement Uploaded",
        description: "Tenancy agreement signed and added to documents.",
      },
      {
        id: `utl-${unit.id}-3`,
        date: "10 Mar 2026",
        title: "Deposit Received",
        description: `Deposit of £${(isUnit1 ? 1150 : rent).toLocaleString("en-GB")} received.`,
      },
    ],
  };
}

export function getInitialRentForUnit(unit: UnitListRecord): {
  info: UnitRentInformation;
  payments: UnitPaymentRow[];
  upcoming: UnitUpcomingPaymentRow[];
} {
  const currentRent = unit.id === "unit-1" ? 1150 : (unit.currentRent ?? unit.targetRent);
  const targetRent = unit.id === "unit-1" ? 1200 : unit.targetRent;
  const annual = currentRent * 12;

  return {
    info: {
      targetRent,
      currentRent,
      paymentFrequency: "Monthly",
      rentReviewDate: "2027-04-01",
      lastRentChange: "2026-04-01",
      rentIncreaseNext: "–",
      totalDueTenancy: annual,
      totalPaidTenancy: annual,
      monthsPaid: 12,
      totalMonths: 12,
      nextPaymentDue: currentRent,
      outstandingKpiDisplay: currentRent,
    },
    payments: [
      {
        id: `pay-${unit.id}-1`,
        paymentDate: "2026-11-01",
        period: "Nov 2026",
        amount: currentRent,
        type: "Rent",
        status: "Paid",
        reference: "RP-0287",
      },
      {
        id: `pay-${unit.id}-2`,
        paymentDate: "2026-10-01",
        period: "Oct 2026",
        amount: currentRent,
        type: "Rent",
        status: "Paid",
        reference: "RP-0286",
      },
      {
        id: `pay-${unit.id}-3`,
        paymentDate: "2026-09-01",
        period: "Sep 2026",
        amount: currentRent,
        type: "Rent",
        status: "Paid",
        reference: "RP-0285",
      },
      {
        id: `pay-${unit.id}-4`,
        paymentDate: "2026-08-01",
        period: "Aug 2026",
        amount: currentRent,
        type: "Rent",
        status: "Paid",
        reference: "RP-0284",
      },
    ],
    upcoming: [
      {
        id: `up-${unit.id}-1`,
        dueDate: "2026-12-01",
        period: "Dec 2026",
        amount: currentRent,
        status: "Due",
      },
    ],
  };
}

export function getInitialMaintenanceForUnit(unitId: string): UnitMaintenanceJob[] {
  return [
    {
      id: `umj-${unitId}-1`,
      ticketId: "MJ-1042",
      issue: "Plumbing leak",
      description: "Leak under the kitchen sink",
      priority: "Urgent",
      assignedTo: "Mike Brown",
      status: "In Progress",
      cost: 180,
      reportedDate: "2026-11-24",
      photos: [],
    },
    {
      id: `umj-${unitId}-2`,
      ticketId: "MJ-1042",
      issue: "Boiler inspection",
      description: "Annual pressure and safety inspection for unit combi boiler",
      priority: "Routine",
      assignedTo: "ABC Heating",
      status: "Awaiting Invoice",
      cost: 120,
      reportedDate: "2026-11-20",
      photos: [],
    },
    {
      id: `umj-${unitId}-3`,
      ticketId: "MJ-1042",
      issue: "Kitchen tap repair",
      description: "Replaced dripping mixer cartridge and tested hot/cold feed",
      priority: "Routine",
      assignedTo: "Mike Brown",
      status: "Completed",
      cost: 85,
      reportedDate: "2026-11-18",
      photos: [],
    },
  ];
}

export function getInitialDocumentsForUnit(unitId: string): UnitDocumentRecord[] {
  return [
    {
      id: `udoc-${unitId}-1`,
      documentName: "Tenancy Agreement.pdf",
      category: "Tenancy",
      dateUploaded: "2026-04-01",
      expiryDate: "2027-03-31",
      uploadedBy: "John Doe",
      fileSize: "1.4 MB",
    },
    {
      id: `udoc-${unitId}-2`,
      documentName: "Gas Safety Certificate.pdf",
      category: "Compliance",
      dateUploaded: "2026-10-12",
      expiryDate: "2037-03-14",
      uploadedBy: "John Doe",
      fileSize: "920 KB",
    },
    {
      id: `udoc-${unitId}-3`,
      documentName: "Boiler Repair Invoice.pdf",
      category: "Maintenance",
      dateUploaded: "2026-11-24",
      expiryDate: null,
      uploadedBy: "John Doe",
      fileSize: "410 KB",
    },
  ];
}
