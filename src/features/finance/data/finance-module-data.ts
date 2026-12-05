export type FinanceBranch = "London" | "Essex" | "Kent";

export type FinancialStatus =
  | "Paid / Receipted"
  | "Pending"
  | "Part-paid"
  | "Unpaid"
  | "Unreceipted"
  | "Overdue"
  | "Awaiting Council Payment"
  | "Failed";

export type ExpenseCategory =
  | "Contractor Repair"
  | "Maintenance"
  | "Utilities"
  | "Compliance Certificates"
  | "Council / Service Fees"
  | "Insurance"
  | "Property Management"
  | "Other Expenses";

export type PaymentMethod = "Bank Transfer (BACS)" | "Faster Payments" | "Direct Debit" | "Standing Order" | "Council BACS";

export type DateRangePreset =
  | "apr_nov_2026"
  | "q4_2026"
  | "nov_2026"
  | "all_2026"
  | "custom";

export interface FinanceAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  summary: string;
  previousSnapshot?: string;
}

export interface RentPaymentEntry {
  id: string;
  paymentDate: string; // YYYY-MM-DD
  amount: number;
  method: PaymentMethod;
  reference: string;
  recordedBy: string;
  notes?: string;
}

export interface RentIncomeRecord {
  id: string;
  invoiceNumber: string;
  tenantOrCouncilName: string;
  payerType: "Tenant" | "Council";
  tenantId?: string;
  propertyId: string;
  propertyName: string;
  unitName: string;
  branch: FinanceBranch;
  landlordName: string;
  rentPeriod: string; // e.g. "Nov 2026"
  dueDate: string; // YYYY-MM-DD
  amountDue: number;
  amountPaid: number;
  status:
    | "Unreceipted"
    | "Overdue"
    | "Part-paid"
    | "Paid / Receipted"
    | "Awaiting Council Payment";
  paymentHistory: RentPaymentEntry[];
  auditHistory: FinanceAuditEntry[];
}

export interface LandlordPayoutRecord {
  id: string;
  payoutReference: string;
  landlordId: string;
  landlordName: string;
  propertyId: string;
  propertyName: string;
  branch: FinanceBranch;
  payoutPeriod: string; // e.g. "Nov 2026"
  periodDate: string; // YYYY-MM-DD
  rentCollected: number;
  managementFees: number;
  maintenanceDeductions: number;
  otherDeductions: number;
  paymentDate?: string; // YYYY-MM-DD
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
  status: "Paid / Receipted" | "Pending" | "Unpaid" | "Failed";
  paymentHistory: {
    id: string;
    date: string;
    amount: number;
    method: PaymentMethod;
    reference: string;
    recordedBy: string;
  }[];
  auditHistory: FinanceAuditEntry[];
}

export interface ExpenseRecord {
  id: string;
  expenseDate: string; // YYYY-MM-DD
  category: ExpenseCategory;
  description: string;
  propertyId: string;
  propertyName: string;
  unitName?: string;
  branch: FinanceBranch;
  landlordName: string;
  contractorOrPayee: string;
  linkedMaintenanceJobId?: string;
  linkedComplianceRecordId?: string;
  netAmount: number;
  vatRate: number; // e.g. 0.2, 0.05, 0
  vatAmount: number;
  grossAmount: number;
  status: "Paid / Receipted" | "Pending" | "Unpaid" | "Overdue";
  paymentDate?: string;
  paymentReference?: string;
  notes?: string;
  attachmentName?: string;
  attachmentSize?: string;
  auditHistory: FinanceAuditEntry[];
}

export interface FinancePropertyOption {
  propertyId: string;
  propertyName: string;
  branch: FinanceBranch;
  landlordId: string;
  landlordName: string;
  units: string[];
}

export const FINANCE_BRANCHES: readonly FinanceBranch[] = [
  "London",
  "Essex",
  "Kent",
] as const;

export const EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  "Contractor Repair",
  "Maintenance",
  "Utilities",
  "Compliance Certificates",
  "Council / Service Fees",
  "Insurance",
  "Property Management",
  "Other Expenses",
] as const;

export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  "Bank Transfer (BACS)",
  "Faster Payments",
  "Direct Debit",
  "Standing Order",
  "Council BACS",
] as const;

export const DATE_RANGE_PRESET_BOUNDS: Record<
  Exclude<DateRangePreset, "custom">,
  { label: string; start: string; end: string }
> = {
  apr_nov_2026: {
    label: "01 Apr 2026 – 30 Nov 2026",
    start: "2026-04-01",
    end: "2026-11-30",
  },
  q4_2026: {
    label: "01 Oct 2026 – 31 Dec 2026",
    start: "2026-10-01",
    end: "2026-12-31",
  },
  nov_2026: {
    label: "01 Nov 2026 – 30 Nov 2026",
    start: "2026-11-01",
    end: "2026-11-30",
  },
  all_2026: {
    label: "01 Jan 2026 – 31 Dec 2026",
    start: "2026-01-01",
    end: "2026-12-31",
  },
};

export const FINANCE_PROPERTIES: FinancePropertyOption[] = [
  {
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    branch: "London",
    landlordId: "l-000124",
    landlordName: "James Carter",
    units: ["Unit 1", "Unit 2", "Unit 3"],
  },
  {
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    branch: "London",
    landlordId: "l-000125",
    landlordName: "Sarah Williams",
    units: ["Unit 1", "Unit 2", "Unit 3"],
  },
  {
    propertyId: "prop-003",
    propertyName: "12 Maple Avenue",
    branch: "Kent",
    landlordId: "l-000128",
    landlordName: "Aymont Property Ltd",
    units: ["Unit 1", "Unit 2", "Unit 4"],
  },
  {
    propertyId: "prop-004",
    propertyName: "26 Langley Crescent",
    branch: "Essex",
    landlordId: "l-000124",
    landlordName: "James Carter",
    units: ["Flat A", "Flat B"],
  },
  {
    propertyId: "prop-005",
    propertyName: "12 High Street",
    branch: "London",
    landlordId: "l-000125",
    landlordName: "Sarah Wilson",
    units: ["Unit 1", "Unit 2", "Unit 3"],
  },
  {
    propertyId: "prop-006",
    propertyName: "78 Victoria Road",
    branch: "Essex",
    landlordId: "l-000126",
    landlordName: "David Brown",
    units: ["Flat A", "Flat B"],
  },
];

export const FINANCE_LANDLORDS = [
  "James Carter",
  "Aymont Property Ltd",
  "Sarah Williams",
  "Sarah Wilson",
  "David Brown",
] as const;

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatGbp(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `£${safe.toLocaleString("en-GB", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 2,
  })}`;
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

export function isWithinDateRange(
  isoDate: string,
  preset: DateRangePreset,
  customStart: string,
  customEnd: string
): boolean {
  if (!isoDate) return true;
  const start =
    preset === "custom" ? customStart : DATE_RANGE_PRESET_BOUNDS[preset].start;
  const end =
    preset === "custom" ? customEnd : DATE_RANGE_PRESET_BOUNDS[preset].end;
  if (start && isoDate < start) return false;
  if (end && isoDate > end) return false;
  return true;
}

export function calcRentBalance(record: Pick<RentIncomeRecord, "amountDue" | "amountPaid">): number {
  return roundCurrency(Math.max(0, record.amountDue - record.amountPaid));
}

export function calcPayoutTotals(
  payout: Pick<
    LandlordPayoutRecord,
    "rentCollected" | "managementFees" | "maintenanceDeductions" | "otherDeductions"
  >
) {
  const totalDeductions = roundCurrency(
    payout.managementFees + payout.maintenanceDeductions + payout.otherDeductions
  );
  const netPayable = roundCurrency(Math.max(0, payout.rentCollected - totalDeductions));
  return { totalDeductions, netPayable };
}

export function calcExpenseVat(netAmount: number, vatRate: number) {
  const vatAmount = roundCurrency(netAmount * vatRate);
  const grossAmount = roundCurrency(netAmount + vatAmount);
  return { vatAmount, grossAmount };
}

export const INITIAL_RENT_INCOME_RECORDS: RentIncomeRecord[] = [
  {
    id: "rent-1045",
    invoiceNumber: "INV-1045",
    tenantOrCouncilName: "Sarah Jones",
    payerType: "Tenant",
    tenantId: "t-000123",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    unitName: "Unit 3",
    branch: "London",
    landlordName: "James Carter",
    rentPeriod: "Nov 2026",
    dueDate: "2026-11-10",
    amountDue: 1250,
    amountPaid: 1250,
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "rp-1045-1",
        paymentDate: "2026-11-10",
        amount: 1250,
        method: "Standing Order",
        reference: "SO-SJ-202611",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [
      {
        id: "ra-1045-1",
        timestamp: "10 Nov 2026",
        actor: "Finance Team",
        summary: "Full payment £1,250.00 receipted via Standing Order.",
      },
    ],
  },
  {
    id: "rent-1044",
    invoiceNumber: "INV-1044",
    tenantOrCouncilName: "London Borough Council",
    payerType: "Council",
    tenantId: "t-000126",
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    unitName: "Unit 1",
    branch: "London",
    landlordName: "Sarah Williams",
    rentPeriod: "Nov 2026",
    dueDate: "2026-11-15",
    amountDue: 2600,
    amountPaid: 0,
    status: "Awaiting Council Payment",
    paymentHistory: [],
    auditHistory: [
      {
        id: "ra-1044-1",
        timestamp: "01 Nov 2026",
        actor: "Accounts Desk",
        summary: "Monthly council placement invoice issued for £2,600.00.",
      },
    ],
  },
  {
    id: "rent-1043",
    invoiceNumber: "INV-1043",
    tenantOrCouncilName: "Mark Evans",
    payerType: "Tenant",
    tenantId: "t-000125",
    propertyId: "prop-003",
    propertyName: "12 Maple Avenue",
    unitName: "Unit 2",
    branch: "Kent",
    landlordName: "Aymont Property Ltd",
    rentPeriod: "Nov 2026",
    dueDate: "2026-11-05",
    amountDue: 1400,
    amountPaid: 700,
    status: "Part-paid",
    paymentHistory: [
      {
        id: "rp-1043-1",
        paymentDate: "2026-11-05",
        amount: 700,
        method: "Faster Payments",
        reference: "FP-ME-1105",
        recordedBy: "Sarah Jenkins",
        notes: "First instalment received; balance promised by month-end.",
      },
    ],
    auditHistory: [
      {
        id: "ra-1043-1",
        timestamp: "05 Nov 2026",
        actor: "Sarah Jenkins",
        summary: "Partial payment £700.00 recorded. Remaining balance £700.00.",
      },
    ],
  },
  {
    id: "rent-1042",
    invoiceNumber: "INV-1042",
    tenantOrCouncilName: "Aymont Council",
    payerType: "Council",
    tenantId: "t-000124",
    propertyId: "prop-004",
    propertyName: "26 Langley Crescent",
    unitName: "Flat A",
    branch: "Essex",
    landlordName: "James Carter",
    rentPeriod: "Oct 2026",
    dueDate: "2026-10-28",
    amountDue: 2600,
    amountPaid: 2600,
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "rp-1042-1",
        paymentDate: "2026-10-28",
        amount: 2600,
        method: "Council BACS",
        reference: "CBACS-AYM-1028",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [
      {
        id: "ra-1042-1",
        timestamp: "28 Oct 2026",
        actor: "Finance Team",
        summary: "Council remittance £2,600.00 reconciled.",
      },
    ],
  },
  {
    id: "rent-1041",
    invoiceNumber: "INV-1041",
    tenantOrCouncilName: "Daniel Hughes",
    payerType: "Tenant",
    tenantId: "t-000131",
    propertyId: "prop-003",
    propertyName: "12 Maple Avenue",
    unitName: "Unit 4",
    branch: "Kent",
    landlordName: "Aymont Property Ltd",
    rentPeriod: "Nov 2026",
    dueDate: "2026-11-01",
    amountDue: 1180,
    amountPaid: 0,
    status: "Overdue",
    paymentHistory: [],
    auditHistory: [
      {
        id: "ra-1041-1",
        timestamp: "08 Nov 2026",
        actor: "Credit Control",
        summary: "Marked Overdue after 7-day grace period elapsed.",
      },
    ],
  },
  {
    id: "rent-1040",
    invoiceNumber: "INV-1040",
    tenantOrCouncilName: "John Smith",
    payerType: "Tenant",
    tenantId: "t-000123",
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    unitName: "Unit 2",
    branch: "London",
    landlordName: "Sarah Williams",
    rentPeriod: "Nov 2026",
    dueDate: "2026-11-25",
    amountDue: 1150,
    amountPaid: 0,
    status: "Unreceipted",
    paymentHistory: [],
    auditHistory: [
      {
        id: "ra-1040-1",
        timestamp: "01 Nov 2026",
        actor: "Accounts Desk",
        summary: "Monthly rent schedule generated.",
      },
    ],
  },
  {
    id: "rent-1039",
    invoiceNumber: "INV-1039",
    tenantOrCouncilName: "Essex County Council",
    payerType: "Council",
    tenantId: "t-000124",
    propertyId: "prop-006",
    propertyName: "78 Victoria Road",
    unitName: "Flat B",
    branch: "Essex",
    landlordName: "David Brown",
    rentPeriod: "Nov 2026",
    dueDate: "2026-11-18",
    amountDue: 2450,
    amountPaid: 0,
    status: "Awaiting Council Payment",
    paymentHistory: [],
    auditHistory: [
      {
        id: "ra-1039-1",
        timestamp: "02 Nov 2026",
        actor: "Accounts Desk",
        summary: "Council housing placement invoice submitted.",
      },
    ],
  },
  {
    id: "rent-1038",
    invoiceNumber: "INV-1038",
    tenantOrCouncilName: "Oliver Bennett",
    payerType: "Tenant",
    tenantId: "t-000127",
    propertyId: "prop-005",
    propertyName: "12 High Street",
    unitName: "Unit 1",
    branch: "London",
    landlordName: "Sarah Wilson",
    rentPeriod: "Oct 2026",
    dueDate: "2026-10-05",
    amountDue: 2250,
    amountPaid: 2250,
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "rp-1038-1",
        paymentDate: "2026-10-05",
        amount: 2250,
        method: "Direct Debit",
        reference: "DD-OB-202610",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [],
  },
  {
    id: "rent-1037",
    invoiceNumber: "INV-1037",
    tenantOrCouncilName: "London Borough of Newham",
    payerType: "Council",
    tenantId: "t-000133",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    unitName: "Unit 1",
    branch: "London",
    landlordName: "James Carter",
    rentPeriod: "Sep 2026",
    dueDate: "2026-09-20",
    amountDue: 2800,
    amountPaid: 2800,
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "rp-1037-1",
        paymentDate: "2026-09-20",
        amount: 2800,
        method: "Council BACS",
        reference: "CBACS-LBN-0920",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [],
  },
  {
    id: "rent-1036",
    invoiceNumber: "INV-1036",
    tenantOrCouncilName: "Priya Sharma",
    payerType: "Tenant",
    tenantId: "t-000128",
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    unitName: "Unit 3",
    branch: "London",
    landlordName: "Sarah Williams",
    rentPeriod: "Aug 2026",
    dueDate: "2026-08-12",
    amountDue: 2400,
    amountPaid: 2400,
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "rp-1036-1",
        paymentDate: "2026-08-12",
        amount: 2400,
        method: "Standing Order",
        reference: "SO-PS-202608",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [],
  },
  {
    id: "rent-1035",
    invoiceNumber: "INV-1035",
    tenantOrCouncilName: "Liam O'Connor",
    payerType: "Tenant",
    tenantId: "t-000129",
    propertyId: "prop-006",
    propertyName: "78 Victoria Road",
    unitName: "Flat A",
    branch: "Essex",
    landlordName: "David Brown",
    rentPeriod: "Jul 2026",
    dueDate: "2026-07-10",
    amountDue: 2350,
    amountPaid: 2350,
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "rp-1035-1",
        paymentDate: "2026-07-10",
        amount: 2350,
        method: "Bank Transfer (BACS)",
        reference: "BACS-LO-202607",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [],
  },
  {
    id: "rent-1034",
    invoiceNumber: "INV-1034",
    tenantOrCouncilName: "Fatima Hassan",
    payerType: "Council",
    tenantId: "t-000130",
    propertyId: "prop-005",
    propertyName: "12 High Street",
    unitName: "Unit 2",
    branch: "London",
    landlordName: "Sarah Wilson",
    rentPeriod: "Jun 2026",
    dueDate: "2026-06-14",
    amountDue: 2950,
    amountPaid: 2950,
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "rp-1034-1",
        paymentDate: "2026-06-14",
        amount: 2950,
        method: "Council BACS",
        reference: "CBACS-LBH-0614",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [],
  },
  {
    id: "rent-1033",
    invoiceNumber: "INV-1033",
    tenantOrCouncilName: "Chloe Davies",
    payerType: "Tenant",
    tenantId: "t-000132",
    propertyId: "prop-004",
    propertyName: "26 Langley Crescent",
    unitName: "Flat B",
    branch: "Essex",
    landlordName: "James Carter",
    rentPeriod: "May 2026",
    dueDate: "2026-05-08",
    amountDue: 2150,
    amountPaid: 2150,
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "rp-1033-1",
        paymentDate: "2026-05-08",
        amount: 2150,
        method: "Direct Debit",
        reference: "DD-CD-202605",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [],
  },
  {
    id: "rent-1032",
    invoiceNumber: "INV-1032",
    tenantOrCouncilName: "Lucas Kowalski",
    payerType: "Tenant",
    tenantId: "t-000137",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    unitName: "Unit 2",
    branch: "London",
    landlordName: "James Carter",
    rentPeriod: "Apr 2026",
    dueDate: "2026-04-06",
    amountDue: 2650,
    amountPaid: 2650,
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "rp-1032-1",
        paymentDate: "2026-04-06",
        amount: 2650,
        method: "Standing Order",
        reference: "SO-LK-202604",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [],
  },
];

export const INITIAL_LANDLORD_PAYOUTS: LandlordPayoutRecord[] = [
  {
    id: "pay-00124",
    payoutReference: "PAY-00124",
    landlordId: "l-000124",
    landlordName: "James Carter",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    branch: "London",
    payoutPeriod: "Nov 2026",
    periodDate: "2026-11-05",
    rentCollected: 1650,
    managementFees: 165,
    maintenanceDeductions: 285,
    otherDeductions: 50,
    paymentDate: "2026-11-05",
    paymentMethod: "Bank Transfer (BACS)",
    paymentReference: "BACS-JC-202611",
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "ph-124-1",
        date: "2026-11-05",
        amount: 1150,
        method: "Bank Transfer (BACS)",
        reference: "BACS-JC-202611",
        recordedBy: "Finance Director",
      },
    ],
    auditHistory: [
      {
        id: "pa-124-1",
        timestamp: "05 Nov 2026",
        actor: "Finance Director",
        summary: "Payout £1,150.00 disbursed via Bank Transfer (BACS).",
      },
    ],
  },
  {
    id: "pay-00125",
    payoutReference: "PAY-00125",
    landlordId: "l-000128",
    landlordName: "Aymont Property Ltd",
    propertyId: "prop-003",
    propertyName: "12 Maple Avenue",
    branch: "Kent",
    payoutPeriod: "Nov 2026",
    periodDate: "2026-11-18",
    rentCollected: 1600,
    managementFees: 160,
    maintenanceDeductions: 140,
    otherDeductions: 0,
    status: "Unpaid",
    paymentHistory: [],
    auditHistory: [
      {
        id: "pa-125-1",
        timestamp: "18 Nov 2026",
        actor: "Accounts Desk",
        summary: "Monthly payout statement prepared for £1,300.00.",
      },
    ],
  },
  {
    id: "pay-00126",
    payoutReference: "PAY-00126",
    landlordId: "l-000125",
    landlordName: "Sarah Williams",
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    branch: "London",
    payoutPeriod: "Nov 2026",
    periodDate: "2026-11-08",
    rentCollected: 1200,
    managementFees: 120,
    maintenanceDeductions: 130,
    otherDeductions: 0,
    paymentDate: "2026-11-08",
    paymentMethod: "Faster Payments",
    paymentReference: "FP-SW-202611",
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "ph-126-1",
        date: "2026-11-08",
        amount: 950,
        method: "Faster Payments",
        reference: "FP-SW-202611",
        recordedBy: "Finance Director",
      },
    ],
    auditHistory: [],
  },
  {
    id: "pay-00127",
    payoutReference: "PAY-00127",
    landlordId: "l-000125",
    landlordName: "Sarah Wilson",
    propertyId: "prop-005",
    propertyName: "12 High Street",
    branch: "London",
    payoutPeriod: "Oct 2026",
    periodDate: "2026-10-25",
    rentCollected: 2250,
    managementFees: 225,
    maintenanceDeductions: 125,
    otherDeductions: 0,
    paymentDate: "2026-10-25",
    paymentMethod: "Bank Transfer (BACS)",
    paymentReference: "BACS-SW-202610",
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "ph-127-1",
        date: "2026-10-25",
        amount: 1900,
        method: "Bank Transfer (BACS)",
        reference: "BACS-SW-202610",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [],
  },
  {
    id: "pay-00128",
    payoutReference: "PAY-00128",
    landlordId: "l-000124",
    landlordName: "James Carter",
    propertyId: "prop-004",
    propertyName: "26 Langley Crescent",
    branch: "Essex",
    payoutPeriod: "Oct 2026",
    periodDate: "2026-10-29",
    rentCollected: 2600,
    managementFees: 260,
    maintenanceDeductions: 190,
    otherDeductions: 50,
    status: "Pending",
    paymentHistory: [],
    auditHistory: [],
  },
  {
    id: "pay-00129",
    payoutReference: "PAY-00129",
    landlordId: "l-000126",
    landlordName: "David Brown",
    propertyId: "prop-006",
    propertyName: "78 Victoria Road",
    branch: "Essex",
    payoutPeriod: "Sep 2026",
    periodDate: "2026-09-26",
    rentCollected: 2350,
    managementFees: 235,
    maintenanceDeductions: 115,
    otherDeductions: 0,
    paymentDate: "2026-09-26",
    paymentMethod: "Bank Transfer (BACS)",
    paymentReference: "BACS-DB-202609",
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "ph-129-1",
        date: "2026-09-26",
        amount: 2000,
        method: "Bank Transfer (BACS)",
        reference: "BACS-DB-202609",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [],
  },
  {
    id: "pay-00130",
    payoutReference: "PAY-00130",
    landlordId: "l-000124",
    landlordName: "James Carter",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    branch: "London",
    payoutPeriod: "Aug 2026",
    periodDate: "2026-08-22",
    rentCollected: 2400,
    managementFees: 240,
    maintenanceDeductions: 160,
    otherDeductions: 0,
    paymentDate: "2026-08-22",
    paymentMethod: "Bank Transfer (BACS)",
    paymentReference: "BACS-JC-202608",
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "ph-130-1",
        date: "2026-08-22",
        amount: 2000,
        method: "Bank Transfer (BACS)",
        reference: "BACS-JC-202608",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [],
  },
  {
    id: "pay-00131",
    payoutReference: "PAY-00131",
    landlordId: "l-000125",
    landlordName: "Sarah Wilson",
    propertyId: "prop-005",
    propertyName: "12 High Street",
    branch: "London",
    payoutPeriod: "Jun 2026",
    periodDate: "2026-06-20",
    rentCollected: 2950,
    managementFees: 295,
    maintenanceDeductions: 255,
    otherDeductions: 0,
    paymentDate: "2026-06-20",
    paymentMethod: "Bank Transfer (BACS)",
    paymentReference: "BACS-SW-202606",
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "ph-131-1",
        date: "2026-06-20",
        amount: 2400,
        method: "Bank Transfer (BACS)",
        reference: "BACS-SW-202606",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [],
  },
  {
    id: "pay-00132",
    payoutReference: "PAY-00132",
    landlordId: "l-000124",
    landlordName: "James Carter",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    branch: "London",
    payoutPeriod: "Apr 2026",
    periodDate: "2026-04-24",
    rentCollected: 2650,
    managementFees: 265,
    maintenanceDeductions: 185,
    otherDeductions: 0,
    paymentDate: "2026-04-24",
    paymentMethod: "Bank Transfer (BACS)",
    paymentReference: "BACS-JC-202604",
    status: "Paid / Receipted",
    paymentHistory: [
      {
        id: "ph-132-1",
        date: "2026-04-24",
        amount: 2200,
        method: "Bank Transfer (BACS)",
        reference: "BACS-JC-202604",
        recordedBy: "Finance Team",
      },
    ],
    auditHistory: [],
  },
];

export const INITIAL_EXPENSE_RECORDS: ExpenseRecord[] = [
  {
    id: "exp-001",
    expenseDate: "2026-11-20",
    category: "Contractor Repair",
    description: "Boiler repair and service",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    unitName: "Unit 3",
    branch: "London",
    landlordName: "James Carter",
    contractorOrPayee: "FixRight Maintenance Ltd",
    linkedMaintenanceJobId: "mj-0128",
    netAmount: 350,
    vatRate: 0.2,
    vatAmount: 70,
    grossAmount: 420,
    status: "Paid / Receipted",
    paymentDate: "2026-11-20",
    paymentReference: "EXP-FR-1120",
    notes: "Emergency call-out, pressure valve replaced and tested.",
    attachmentName: "receipt.pdf",
    attachmentSize: "410 KB",
    auditHistory: [
      {
        id: "ea-001-1",
        timestamp: "20 Nov 2026",
        actor: "Sarah Jenkins",
        summary: "Expense logged (£350.00 net + £70.00 VAT = £420.00 gross).",
      },
    ],
  },
  {
    id: "exp-002",
    expenseDate: "2026-11-18",
    category: "Utilities",
    description: "Electricity bill (communal supply)",
    propertyId: "prop-003",
    propertyName: "12 Maple Avenue",
    branch: "Kent",
    landlordName: "Aymont Property Ltd",
    contractorOrPayee: "Octopus Energy Business",
    netAmount: 180,
    vatRate: 0.2,
    vatAmount: 36,
    grossAmount: 216,
    status: "Unpaid",
    notes: "Quarterly communal corridor electricity invoice.",
    attachmentName: "bill.pdf",
    attachmentSize: "290 KB",
    auditHistory: [],
  },
  {
    id: "exp-003",
    expenseDate: "2026-11-15",
    category: "Compliance Certificates",
    description: "Gas Safety Certificate (CP12)",
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    unitName: "Unit 1",
    branch: "London",
    landlordName: "Sarah Williams",
    contractorOrPayee: "SafeGas Compliance Ltd",
    linkedComplianceRecordId: "cmp-001",
    netAmount: 120,
    vatRate: 0.2,
    vatAmount: 24,
    grossAmount: 144,
    status: "Unpaid",
    notes: "Annual landlord gas safety inspection certificate.",
    attachmentName: "quote.pdf",
    attachmentSize: "320 KB",
    auditHistory: [],
  },
  {
    id: "exp-004",
    expenseDate: "2026-11-08",
    category: "Contractor Repair",
    description: "Double-glazing sealed unit replacement",
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    unitName: "Unit 1",
    branch: "London",
    landlordName: "Sarah Williams",
    contractorOrPayee: "City Glazing",
    linkedMaintenanceJobId: "mj-0126",
    netAmount: 400,
    vatRate: 0.2,
    vatAmount: 80,
    grossAmount: 480,
    status: "Paid / Receipted",
    paymentDate: "2026-11-08",
    paymentReference: "EXP-CG-1108",
    attachmentName: "city_glazing_inv.pdf",
    attachmentSize: "520 KB",
    auditHistory: [],
  },
  {
    id: "exp-005",
    expenseDate: "2026-10-22",
    category: "Council / Service Fees",
    description: "HMO selective licensing & council admin fee",
    propertyId: "prop-004",
    propertyName: "26 Langley Crescent",
    branch: "Essex",
    landlordName: "James Carter",
    contractorOrPayee: "Essex County Council",
    netAmount: 650,
    vatRate: 0,
    vatAmount: 0,
    grossAmount: 650,
    status: "Paid / Receipted",
    paymentDate: "2026-10-22",
    paymentReference: "EXP-ECC-1022",
    attachmentName: "council_fee_receipt.pdf",
    attachmentSize: "215 KB",
    auditHistory: [],
  },
  {
    id: "exp-006",
    expenseDate: "2026-10-14",
    category: "Maintenance",
    description: "Kitchen RCD consumer unit diagnostic & replacement",
    propertyId: "prop-005",
    propertyName: "12 High Street",
    unitName: "Unit 2",
    branch: "London",
    landlordName: "Sarah Wilson",
    contractorOrPayee: "EK Electrical",
    linkedMaintenanceJobId: "mj-0125",
    netAmount: 290,
    vatRate: 0.2,
    vatAmount: 58,
    grossAmount: 348,
    status: "Paid / Receipted",
    paymentDate: "2026-10-16",
    paymentReference: "EXP-EK-1016",
    attachmentName: "ek_electrical_inv.pdf",
    attachmentSize: "460 KB",
    auditHistory: [],
  },
  {
    id: "exp-007",
    expenseDate: "2026-09-19",
    category: "Utilities",
    description: "Water & sewerage communal charge",
    propertyId: "prop-006",
    propertyName: "78 Victoria Road",
    branch: "Essex",
    landlordName: "David Brown",
    contractorOrPayee: "Thames Water Business",
    netAmount: 240,
    vatRate: 0,
    vatAmount: 0,
    grossAmount: 240,
    status: "Paid / Receipted",
    paymentDate: "2026-09-21",
    paymentReference: "EXP-TW-0921",
    attachmentName: "water_statement.pdf",
    attachmentSize: "198 KB",
    auditHistory: [],
  },
  {
    id: "exp-008",
    expenseDate: "2026-08-15",
    category: "Insurance",
    description: "Landlord buildings & public liability policy renewal",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    branch: "London",
    landlordName: "James Carter",
    contractorOrPayee: "Direct Line for Business",
    netAmount: 420,
    vatRate: 0,
    vatAmount: 0,
    grossAmount: 420,
    status: "Paid / Receipted",
    paymentDate: "2026-08-15",
    paymentReference: "EXP-DL-0815",
    attachmentName: "insurance_schedule.pdf",
    attachmentSize: "780 KB",
    auditHistory: [],
  },
  {
    id: "exp-009",
    expenseDate: "2026-07-11",
    category: "Compliance Certificates",
    description: "5-Year Electrical Installation Condition Report (EICR)",
    propertyId: "prop-003",
    propertyName: "12 Maple Avenue",
    branch: "Kent",
    landlordName: "Aymont Property Ltd",
    contractorOrPayee: "EK Electrical",
    linkedComplianceRecordId: "cmp-002",
    netAmount: 225,
    vatRate: 0.2,
    vatAmount: 45,
    grossAmount: 270,
    status: "Paid / Receipted",
    paymentDate: "2026-07-12",
    paymentReference: "EXP-EICR-0712",
    attachmentName: "eicr_invoice.pdf",
    attachmentSize: "390 KB",
    auditHistory: [],
  },
  {
    id: "exp-010",
    expenseDate: "2026-06-18",
    category: "Property Management",
    description: "Inventory check-in and tenant referencing pack",
    propertyId: "prop-005",
    propertyName: "12 High Street",
    unitName: "Unit 1",
    branch: "London",
    landlordName: "Sarah Wilson",
    contractorOrPayee: "VerifyLet Inventories",
    netAmount: 160,
    vatRate: 0.2,
    vatAmount: 32,
    grossAmount: 192,
    status: "Pending",
    attachmentName: "inventory_inv.pdf",
    attachmentSize: "275 KB",
    auditHistory: [],
  },
  {
    id: "exp-011",
    expenseDate: "2026-05-12",
    category: "Other Expenses",
    description: "Key cutting & communal access fob replacements",
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    branch: "London",
    landlordName: "Sarah Williams",
    contractorOrPayee: "East London Locksmiths",
    netAmount: 95,
    vatRate: 0.2,
    vatAmount: 19,
    grossAmount: 114,
    status: "Overdue",
    attachmentName: "locksmith_bill.pdf",
    attachmentSize: "140 KB",
    auditHistory: [],
  },
];
