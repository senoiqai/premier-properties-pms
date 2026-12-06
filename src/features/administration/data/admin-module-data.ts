export type AdminRoleKey =
  | "director"
  | "branch_manager"
  | "compliance_officer"
  | "property_officer"
  | "finance_accountant"
  | "maintenance_coordinator"
  | "hr";

export type EmployeeStatus = "Active" | "Invited" | "Suspended";
export type BranchStatus = "Active" | "Inactive";
export type BranchPropertyType = "Private" | "Council";
export type BranchPropertyStatus = "Active" | "Vacant" | "Maintenance";

export type PermissionAction = "view" | "create" | "edit" | "delete" | "export";

export type PermissionModuleKey =
  | "dashboard"
  | "properties"
  | "units"
  | "tenants"
  | "landlords"
  | "maintenance"
  | "compliance"
  | "finance"
  | "reports"
  | "files"
  | "administration";

export interface PermissionRowState {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  export: boolean;
}

export type RolePermissionMatrix = Record<
  AdminRoleKey,
  Record<PermissionModuleKey, PermissionRowState>
>;

export interface ManagedEmployee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jobTitle: string;
  role: AdminRoleKey;
  /** True for executive/company-wide staff like Directors */
  allBranches: boolean;
  /** Explicit branch IDs the employee is assigned to */
  branchIds: string[];
  status: EmployeeStatus;
  lastLogin: string | null;
  createdDate: string;
  notes?: string;
}

export interface ManagedBranch {
  id: string;
  name: string;
  shortName: string;
  code: string;
  address: string;
  phone: string;
  email: string;
  managerEmployeeId: string;
  status: BranchStatus;
  notes?: string;
  createdDate: string;
  /** Unlisted portfolio baseline so KPIs match branch scale while reacting to live property reassignments */
  baseline: {
    activeProperties: number;
    privateProperties: number;
    councilProperties: number;
    totalUnits: number;
    occupiedUnits: number;
    monthlyRentRoll: number;
  };
}

export interface BranchPropertyRecord {
  id: string;
  propertyCode: string; // e.g. P001
  propertyRouteId: string; // e.g. prop-001 (links to /properties/prop-001)
  address: string;
  postcode: string;
  type: BranchPropertyType;
  landlord: string;
  status: BranchPropertyStatus;
  branchId: string;
  totalUnits: number;
  occupiedUnits: number;
  monthlyRent: number;
}

export type AuditActionType =
  | "Created"
  | "Updated"
  | "Deleted"
  | "Uploaded"
  | "Permission Changed"
  | "Employee Activated"
  | "Employee Suspended"
  | "Branch Updated"
  | "Assigned"
  | "Reassigned"
  | "Removed"
  | "Password Reset";

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorEmployeeId?: string;
  actorRole: AdminRoleKey;
  action: AuditActionType;
  record: string;
  recordHref?: string;
  dateTimeLabel: string;
  isoDate: string; // YYYY-MM-DD for range filtering
  timestampMs: number;
  branchId: string | "all";
  branchLabel: string;
  details: string;
}

export interface RoleMeta {
  key: AdminRoleKey;
  label: string;
  shortDescription: string;
}

export const ADMIN_ROLES: readonly RoleMeta[] = [
  {
    key: "director",
    label: "Director",
    shortDescription:
      "Broad oversight across all modules, branches, financial controls, and audit logs.",
  },
  {
    key: "branch_manager",
    label: "Branch Manager",
    shortDescription:
      "Operational leadership across properties, tenancies, maintenance, and staff within assigned branches.",
  },
  {
    key: "compliance_officer",
    label: "Compliance Officer",
    shortDescription:
      "Statutory certificates, compliance renewals, inspections, and supporting property/tenant documentation.",
  },
  {
    key: "property_officer",
    label: "Property Officer",
    shortDescription:
      "Assigned properties, units, tenant onboarding, viewings, and maintenance coordination.",
  },
  {
    key: "finance_accountant",
    label: "Finance / Accountant",
    shortDescription:
      "Rent income, arrears, landlord payouts, expenses, invoices, and financial reporting.",
  },
  {
    key: "maintenance_coordinator",
    label: "Maintenance Coordinator",
    shortDescription:
      "Maintenance jobs, contractor dispatch, inspections, and property access records.",
  },
  {
    key: "hr",
    label: "HR",
    shortDescription:
      "Employee onboarding, branch staff assignments, role configuration visibility, and staff documentation.",
  },
] as const;

export const ROLE_LABEL_MAP: Record<AdminRoleKey, string> = {
  director: "Director",
  branch_manager: "Branch Manager",
  compliance_officer: "Compliance Officer",
  property_officer: "Property Officer",
  finance_accountant: "Finance / Accountant",
  maintenance_coordinator: "Maintenance Coordinator",
  hr: "HR",
};

export interface PermissionModuleMeta {
  key: PermissionModuleKey;
  label: string;
}

export const PERMISSION_MODULES: readonly PermissionModuleMeta[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "properties", label: "Properties" },
  { key: "units", label: "Units & Occupancy" },
  { key: "tenants", label: "Tenants & Councils" },
  { key: "landlords", label: "Landlords" },
  { key: "maintenance", label: "Maintenance & Jobs" },
  { key: "compliance", label: "Compliance & Renewals" },
  { key: "finance", label: "Finance" },
  { key: "reports", label: "Reports" },
  { key: "files", label: "Files & Notifications" },
  { key: "administration", label: "Administration" },
] as const;

export const PERMISSION_ACTIONS: readonly { key: PermissionAction; label: string }[] = [
  { key: "view", label: "View" },
  { key: "create", label: "Create" },
  { key: "edit", label: "Edit" },
  { key: "delete", label: "Delete" },
  { key: "export", label: "Export" },
] as const;

function perm(
  view: boolean,
  create: boolean,
  edit: boolean,
  del: boolean,
  exp: boolean
): PermissionRowState {
  return { view, create, edit, delete: del, export: exp };
}

export const INITIAL_PERMISSION_MATRIX: RolePermissionMatrix = {
  director: {
    dashboard: perm(true, true, true, true, true),
    properties: perm(true, true, true, true, true),
    units: perm(true, true, true, true, true),
    tenants: perm(true, true, true, true, true),
    landlords: perm(true, true, true, true, true),
    maintenance: perm(true, true, true, true, true),
    compliance: perm(true, true, true, true, true),
    finance: perm(true, true, true, true, true),
    reports: perm(true, true, true, true, true),
    files: perm(true, true, true, true, true),
    administration: perm(true, true, true, true, true),
  },
  branch_manager: {
    dashboard: perm(true, false, false, false, true),
    properties: perm(true, true, true, false, true),
    units: perm(true, true, true, false, true),
    tenants: perm(true, true, true, false, true),
    landlords: perm(true, true, true, false, true),
    maintenance: perm(true, true, true, false, true),
    compliance: perm(true, true, true, false, true),
    finance: perm(true, false, false, false, true),
    reports: perm(true, false, false, false, true),
    files: perm(true, true, true, false, true),
    administration: perm(true, false, false, false, false),
  },
  compliance_officer: {
    dashboard: perm(true, false, false, false, false),
    properties: perm(true, false, false, false, true),
    units: perm(true, false, false, false, false),
    tenants: perm(true, false, false, false, false),
    landlords: perm(true, false, false, false, false),
    maintenance: perm(true, true, false, false, false),
    compliance: perm(true, true, true, false, true),
    finance: perm(false, false, false, false, false),
    reports: perm(true, false, false, false, true),
    files: perm(true, true, true, false, true),
    administration: perm(false, false, false, false, false),
  },
  property_officer: {
    dashboard: perm(true, false, false, false, false),
    properties: perm(true, true, true, false, false),
    units: perm(true, true, true, false, false),
    tenants: perm(true, true, true, false, false),
    landlords: perm(true, false, false, false, false),
    maintenance: perm(true, true, true, false, false),
    compliance: perm(true, false, false, false, false),
    finance: perm(false, false, false, false, false),
    reports: perm(true, false, false, false, false),
    files: perm(true, true, false, false, false),
    administration: perm(false, false, false, false, false),
  },
  finance_accountant: {
    dashboard: perm(true, false, false, false, true),
    properties: perm(true, false, false, false, false),
    units: perm(true, false, false, false, false),
    tenants: perm(true, false, false, false, true),
    landlords: perm(true, false, true, false, true),
    maintenance: perm(true, false, false, false, true),
    compliance: perm(false, false, false, false, false),
    finance: perm(true, true, true, false, true),
    reports: perm(true, true, false, false, true),
    files: perm(true, true, false, false, true),
    administration: perm(false, false, false, false, false),
  },
  maintenance_coordinator: {
    dashboard: perm(true, false, false, false, false),
    properties: perm(true, false, false, false, false),
    units: perm(true, false, false, false, false),
    tenants: perm(true, false, false, false, false),
    landlords: perm(true, false, false, false, false),
    maintenance: perm(true, true, true, false, true),
    compliance: perm(true, true, false, false, false),
    finance: perm(true, false, false, false, false),
    reports: perm(true, false, false, false, true),
    files: perm(true, true, false, false, false),
    administration: perm(false, false, false, false, false),
  },
  hr: {
    dashboard: perm(true, false, false, false, false),
    properties: perm(false, false, false, false, false),
    units: perm(false, false, false, false, false),
    tenants: perm(false, false, false, false, false),
    landlords: perm(false, false, false, false, false),
    maintenance: perm(false, false, false, false, false),
    compliance: perm(false, false, false, false, false),
    finance: perm(false, false, false, false, false),
    reports: perm(true, false, false, false, true),
    files: perm(true, true, true, false, true),
    administration: perm(true, true, true, false, true),
  },
};

export const INITIAL_BRANCHES: ManagedBranch[] = [
  {
    id: "br-str",
    name: "Premier Properties Stratford",
    shortName: "Stratford",
    code: "STR",
    address: "Stratford, London",
    phone: "020 8123 4567",
    email: "stratford@premierproperties.co.uk",
    managerEmployeeId: "emp-002",
    status: "Active",
    notes: "Primary East London branch handling Stratford, Newham, and Olympic Park portfolios.",
    createdDate: "14 Jan 2022",
    baseline: {
      activeProperties: 38,
      privateProperties: 28,
      councilProperties: 10,
      totalUnits: 92,
      occupiedUnits: 84,
      monthlyRentRoll: 76500,
    },
  },
  {
    id: "br-wfd",
    name: "Premier Properties Woodford",
    shortName: "Woodford",
    code: "WFD",
    address: "Woodford, London",
    phone: "020 8504 2290",
    email: "woodford@premierproperties.co.uk",
    managerEmployeeId: "emp-003",
    status: "Active",
    notes: "Redbridge, Woodford Green, and Waltham Forest residential and council placements.",
    createdDate: "03 Jun 2023",
    baseline: {
      activeProperties: 33,
      privateProperties: 22,
      councilProperties: 11,
      totalUnits: 94,
      occupiedUnits: 83,
      monthlyRentRoll: 66500,
    },
  },
  {
    id: "br-aym",
    name: "Aymont Property",
    shortName: "Aymont Property",
    code: "AYM",
    address: "London",
    phone: "020 7946 0812",
    email: "office@aymontproperty.co.uk",
    managerEmployeeId: "emp-004",
    status: "Active",
    notes: "Dedicated portfolio partner office for Aymont Property Ltd managed assets.",
    createdDate: "19 Sep 2024",
    baseline: {
      activeProperties: 16,
      privateProperties: 10,
      councilProperties: 6,
      totalUnits: 96,
      occupiedUnits: 81,
      monthlyRentRoll: 35400,
    },
  },
];

export const INITIAL_EMPLOYEES: ManagedEmployee[] = [
  {
    id: "emp-001",
    firstName: "Alice",
    lastName: "Morgan",
    email: "alice.morgan@premierproperties.co.uk",
    phone: "+44 7700 900123",
    jobTitle: "Managing Director",
    role: "director",
    allBranches: true,
    branchIds: [],
    status: "Active",
    lastLogin: "30 Nov 2026, 10:24 AM",
    createdDate: "10 Jan 2022",
    notes: "Executive director with full oversight across all Premier Properties branches.",
  },
  {
    id: "emp-002",
    firstName: "James",
    lastName: "Wilson",
    email: "james.wilson@premierproperties.co.uk",
    phone: "+44 7700 900456",
    jobTitle: "Branch Manager",
    role: "branch_manager",
    allBranches: false,
    branchIds: ["br-str"],
    status: "Active",
    lastLogin: "29 Nov 2026, 04:18 PM",
    createdDate: "18 Feb 2022",
    notes: "Leads day-to-day operations and landlord relationships for Stratford branch.",
  },
  {
    id: "emp-003",
    firstName: "Sarah",
    lastName: "Thompson",
    email: "sarah.thompson@premierproperties.co.uk",
    phone: "+44 7700 900789",
    jobTitle: "Senior Compliance Officer",
    role: "compliance_officer",
    allBranches: false,
    branchIds: ["br-str", "br-wfd"],
    status: "Invited",
    lastLogin: null,
    createdDate: "04 Dec 2026",
    notes: "Oversees statutory certificates, CP12 renewals, and Woodford branch coordination.",
  },
  {
    id: "emp-004",
    firstName: "David",
    lastName: "Patel",
    email: "david.patel@premierproperties.co.uk",
    phone: "+44 7700 900321",
    jobTitle: "Client Accounts Manager",
    role: "finance_accountant",
    allBranches: false,
    branchIds: ["br-str", "br-wfd", "br-aym"],
    status: "Suspended",
    lastLogin: "18 Nov 2026, 11:02 AM",
    createdDate: "09 May 2023",
    notes: "Account temporarily suspended pending quarterly audit sign-off.",
  },
  {
    id: "emp-005",
    firstName: "Mark",
    lastName: "Evans",
    email: "mark.evans@premierproperties.co.uk",
    phone: "+44 7700 900654",
    jobTitle: "Property Officer",
    role: "property_officer",
    allBranches: false,
    branchIds: ["br-str"],
    status: "Active",
    lastLogin: "01 Dec 2026, 09:15 AM",
    createdDate: "12 Aug 2023",
    notes: "Manages tenant onboarding, inspections, and key sign-outs for Stratford.",
  },
  {
    id: "emp-006",
    firstName: "Chloe",
    lastName: "Bennett",
    email: "chloe.bennett@premierproperties.co.uk",
    phone: "+44 7700 900812",
    jobTitle: "Maintenance Coordinator",
    role: "maintenance_coordinator",
    allBranches: false,
    branchIds: ["br-wfd", "br-aym"],
    status: "Active",
    lastLogin: "02 Dec 2026, 02:45 PM",
    createdDate: "22 Jan 2024",
    notes: "Coordinates contractor dispatch and emergency SLA tracking across Woodford and Aymont.",
  },
  {
    id: "emp-007",
    firstName: "Hannah",
    lastName: "Reid",
    email: "hannah.reid@premierproperties.co.uk",
    phone: "+44 7700 900534",
    jobTitle: "People & HR Lead",
    role: "hr",
    allBranches: true,
    branchIds: [],
    status: "Active",
    lastLogin: "03 Dec 2026, 11:30 AM",
    createdDate: "04 Mar 2024",
    notes: "Handles staff onboarding, training records, and branch allocation requests.",
  },
  {
    id: "emp-008",
    firstName: "Daniel",
    lastName: "Okafor",
    email: "daniel.okafor@premierproperties.co.uk",
    phone: "+44 7700 900945",
    jobTitle: "Property Officer",
    role: "property_officer",
    allBranches: false,
    branchIds: ["br-wfd"],
    status: "Active",
    lastLogin: "03 Dec 2026, 04:50 PM",
    createdDate: "15 Jul 2024",
    notes: "Handles Woodford residential tenancies and council liaison.",
  },
  {
    id: "emp-009",
    firstName: "Priya",
    lastName: "Kapoor",
    email: "priya.kapoor@premierproperties.co.uk",
    phone: "+44 7700 900278",
    jobTitle: "Portfolio Operations Manager",
    role: "branch_manager",
    allBranches: false,
    branchIds: ["br-aym"],
    status: "Active",
    lastLogin: "04 Dec 2026, 08:55 AM",
    createdDate: "01 Oct 2024",
    notes: "Supports Aymont Property portfolio compliance and landlord reporting.",
  },
];

export const INITIAL_BRANCH_PROPERTIES: BranchPropertyRecord[] = [
  {
    id: "bp-001",
    propertyCode: "P001",
    propertyRouteId: "prop-001",
    address: "18 Oak Street, Stratford, London",
    postcode: "E15 4AB",
    type: "Private",
    landlord: "James Carter",
    status: "Active",
    branchId: "br-str",
    totalUnits: 2,
    occupiedUnits: 2,
    monthlyRent: 2100,
  },
  {
    id: "bp-002",
    propertyCode: "P002",
    propertyRouteId: "prop-002",
    address: "12 Maple Avenue, Stratford, London",
    postcode: "E15 2CD",
    type: "Council",
    landlord: "Aymont Property Ltd",
    status: "Active",
    branchId: "br-str",
    totalUnits: 2,
    occupiedUnits: 2,
    monthlyRent: 1950,
  },
  {
    id: "bp-003",
    propertyCode: "P003",
    propertyRouteId: "prop-003",
    address: "44 Clemence Road, Stratford, London",
    postcode: "E15 1EF",
    type: "Private",
    landlord: "Sarah Williams",
    status: "Active",
    branchId: "br-str",
    totalUnits: 2,
    occupiedUnits: 2,
    monthlyRent: 2050,
  },
  {
    id: "bp-004",
    propertyCode: "P004",
    propertyRouteId: "prop-004",
    address: "26 Langley Crescent, Stratford, London",
    postcode: "E15 3GH",
    type: "Council",
    landlord: "Redbridge Council",
    status: "Active",
    branchId: "br-str",
    totalUnits: 2,
    occupiedUnits: 2,
    monthlyRent: 1900,
  },
  {
    id: "bp-005",
    propertyCode: "P005",
    propertyRouteId: "prop-005",
    address: "74 High Road, Woodford, London",
    postcode: "IG8 0QA",
    type: "Private",
    landlord: "Claire Henderson",
    status: "Active",
    branchId: "br-wfd",
    totalUnits: 2,
    occupiedUnits: 2,
    monthlyRent: 2000,
  },
  {
    id: "bp-006",
    propertyCode: "P006",
    propertyRouteId: "prop-006",
    address: "9 Elm Grove, Woodford Green, London",
    postcode: "IG8 7DY",
    type: "Council",
    landlord: "Redbridge Council",
    status: "Active",
    branchId: "br-wfd",
    totalUnits: 2,
    occupiedUnits: 2,
    monthlyRent: 1950,
  },
  {
    id: "bp-007",
    propertyCode: "P007",
    propertyRouteId: "prop-001",
    address: "31 Snakes Lane West, Woodford, London",
    postcode: "IG8 0DY",
    type: "Private",
    landlord: "James Carter",
    status: "Active",
    branchId: "br-wfd",
    totalUnits: 2,
    occupiedUnits: 2,
    monthlyRent: 1850,
  },
  {
    id: "bp-008",
    propertyCode: "P008",
    propertyRouteId: "prop-002",
    address: "102 Bishopsgate Mews, London",
    postcode: "EC2N 4AG",
    type: "Private",
    landlord: "Aymont Property Ltd",
    status: "Active",
    branchId: "br-aym",
    totalUnits: 2,
    occupiedUnits: 2,
    monthlyRent: 2050,
  },
  {
    id: "bp-009",
    propertyCode: "P009",
    propertyRouteId: "prop-004",
    address: "15 Aldgate Court, London",
    postcode: "E1 8JJ",
    type: "Council",
    landlord: "Aymont Property Ltd",
    status: "Active",
    branchId: "br-aym",
    totalUnits: 2,
    occupiedUnits: 2,
    monthlyRent: 1750,
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "aud-001",
    actorName: "Alice Morgan",
    actorEmployeeId: "emp-001",
    actorRole: "director",
    action: "Created",
    record: "Employee: Sarah Thompson",
    recordHref: "/admin/employees/emp-003",
    dateTimeLabel: "04 Dec 2026, 09:42 AM",
    isoDate: "2026-12-04",
    timestampMs: Date.parse("2026-12-04T09:42:00Z"),
    branchId: "br-str",
    branchLabel: "Stratford",
    details:
      "Created Compliance Officer account for Sarah Thompson and assigned Stratford and Woodford branches.",
  },
  {
    id: "aud-002",
    actorName: "James Wilson",
    actorEmployeeId: "emp-002",
    actorRole: "branch_manager",
    action: "Updated",
    record: "Property: 18 Oak Street",
    recordHref: "/properties/prop-001",
    dateTimeLabel: "03 Dec 2026, 03:15 PM",
    isoDate: "2026-12-03",
    timestampMs: Date.parse("2026-12-03T15:15:00Z"),
    branchId: "br-str",
    branchLabel: "Stratford",
    details:
      "Updated landlord management agreement renewal reminder and property occupancy status.",
  },
  {
    id: "aud-003",
    actorName: "Sarah Thompson",
    actorEmployeeId: "emp-003",
    actorRole: "compliance_officer",
    action: "Uploaded",
    record: "Gas Safety Certificate (CP12)",
    recordHref: "/compliance/cmp-001",
    dateTimeLabel: "03 Dec 2026, 11:20 AM",
    isoDate: "2026-12-03",
    timestampMs: Date.parse("2026-12-03T11:20:00Z"),
    branchId: "br-wfd",
    branchLabel: "Woodford",
    details:
      "Uploaded renewed Gas Safety Certificate (CP12) valid through December 2027.",
  },
  {
    id: "aud-004",
    actorName: "David Patel",
    actorEmployeeId: "emp-004",
    actorRole: "finance_accountant",
    action: "Updated",
    record: "Rent Payment: PAY-00124",
    recordHref: "/finance/rent-income",
    dateTimeLabel: "02 Dec 2026, 04:05 PM",
    isoDate: "2026-12-02",
    timestampMs: Date.parse("2026-12-02T16:05:00Z"),
    branchId: "br-str",
    branchLabel: "Stratford",
    details:
      "Reconciled bank transfer reference and marked monthly rent payment PAY-00124 as paid.",
  },
  {
    id: "aud-005",
    actorName: "Alice Morgan",
    actorEmployeeId: "emp-001",
    actorRole: "director",
    action: "Permission Changed",
    record: "Role Matrix: Compliance Officer",
    recordHref: "/admin/roles",
    dateTimeLabel: "01 Dec 2026, 01:30 PM",
    isoDate: "2026-12-01",
    timestampMs: Date.parse("2026-12-01T13:30:00Z"),
    branchId: "all",
    branchLabel: "All Branches",
    details:
      "Enabled export access for Compliance & Renewals and Reports for Compliance Officer role.",
  },
  {
    id: "aud-006",
    actorName: "Mark Evans",
    actorEmployeeId: "emp-005",
    actorRole: "property_officer",
    action: "Updated",
    record: "Property: 44 Clemence Road",
    recordHref: "/properties/prop-003",
    dateTimeLabel: "28 Nov 2026, 02:10 PM",
    isoDate: "2026-11-28",
    timestampMs: Date.parse("2026-11-28T14:10:00Z"),
    branchId: "br-str",
    branchLabel: "Stratford",
    details:
      "Logged quarterly routine inspection checklist and signed back office master key set.",
  },
  {
    id: "aud-007",
    actorName: "Chloe Bennett",
    actorEmployeeId: "emp-006",
    actorRole: "maintenance_coordinator",
    action: "Assigned",
    record: "Maintenance Job: JOB-1024",
    recordHref: "/maintenance/mj-0128",
    dateTimeLabel: "25 Nov 2026, 10:38 AM",
    isoDate: "2026-11-25",
    timestampMs: Date.parse("2026-11-25T10:38:00Z"),
    branchId: "br-wfd",
    branchLabel: "Woodford",
    details:
      "Dispatched FixRight Maintenance Ltd for urgent boiler pressure loss at 74 High Road.",
  },
  {
    id: "aud-008",
    actorName: "Alice Morgan",
    actorEmployeeId: "emp-001",
    actorRole: "director",
    action: "Employee Suspended",
    record: "Employee: David Patel",
    recordHref: "/admin/employees/emp-004",
    dateTimeLabel: "18 Nov 2026, 05:12 PM",
    isoDate: "2026-11-18",
    timestampMs: Date.parse("2026-11-18T17:12:00Z"),
    branchId: "br-aym",
    branchLabel: "Aymont Property",
    details:
      "Suspended David Patel account pending quarterly client-account review sign-off.",
  },
  {
    id: "aud-009",
    actorName: "James Wilson",
    actorEmployeeId: "emp-002",
    actorRole: "branch_manager",
    action: "Branch Updated",
    record: "Branch: Premier Properties Stratford",
    recordHref: "/admin/branches/br-str",
    dateTimeLabel: "14 Nov 2026, 09:20 AM",
    isoDate: "2026-11-14",
    timestampMs: Date.parse("2026-11-14T09:20:00Z"),
    branchId: "br-str",
    branchLabel: "Stratford",
    details:
      "Updated Stratford branch office contact line and verified branch operating notes.",
  },
  {
    id: "aud-010",
    actorName: "Priya Kapoor",
    actorEmployeeId: "emp-009",
    actorRole: "branch_manager",
    action: "Uploaded",
    record: "Landlord Contract – Aymont Property.pdf",
    recordHref: "/files",
    dateTimeLabel: "10 Nov 2026, 01:45 PM",
    isoDate: "2026-11-10",
    timestampMs: Date.parse("2026-11-10T13:45:00Z"),
    branchId: "br-aym",
    branchLabel: "Aymont Property",
    details:
      "Filed signed 2026 portfolio management addendum in the central Files & Templates repository.",
  },
];

export function getEmployeeFullName(employee: Pick<ManagedEmployee, "firstName" | "lastName">): string {
  return `${employee.firstName} ${employee.lastName}`.trim();
}

export function getEmployeeInitials(employee: Pick<ManagedEmployee, "firstName" | "lastName">): string {
  const f = employee.firstName.trim().charAt(0).toUpperCase();
  const l = employee.lastName.trim().charAt(0).toUpperCase();
  return `${f}${l}` || "PP";
}

export function formatAssignedBranchesLabel(
  employee: ManagedEmployee,
  branches: ManagedBranch[]
): string {
  if (employee.allBranches) return "All Branches";
  const activeBranches = branches.filter((b) => b.status === "Active");
  if (
    activeBranches.length > 0 &&
    activeBranches.every((b) => employee.branchIds.includes(b.id))
  ) {
    return "All Branches";
  }
  const names = employee.branchIds
    .map((id) => branches.find((b) => b.id === id)?.shortName)
    .filter((n): n is string => Boolean(n));
  return names.length > 0 ? names.join(", ") : "Unassigned";
}

export interface ComputedBranchMetrics {
  activeProperties: number;
  privateProperties: number;
  councilProperties: number;
  privatePercent: number;
  councilPercent: number;
  totalUnits: number;
  occupiedUnits: number;
  occupancyPercent: number;
  vacantPercent: number;
  monthlyRentRoll: number;
}

export function computeBranchMetrics(
  branch: ManagedBranch,
  allProperties: BranchPropertyRecord[]
): ComputedBranchMetrics {
  const assigned = allProperties.filter((p) => p.branchId === branch.id);
  const activeAssigned = assigned.filter((p) => p.status !== "Vacant");
  const privateAssigned = assigned.filter((p) => p.type === "Private").length;
  const councilAssigned = assigned.filter((p) => p.type === "Council").length;
  const assignedUnits = assigned.reduce((sum, p) => sum + p.totalUnits, 0);
  const assignedOccupied = assigned.reduce((sum, p) => sum + p.occupiedUnits, 0);
  const assignedRent = assigned.reduce((sum, p) => sum + p.monthlyRent, 0);

  const activeProperties = branch.baseline.activeProperties + activeAssigned.length;
  const privateProperties = branch.baseline.privateProperties + privateAssigned;
  const councilProperties = branch.baseline.councilProperties + councilAssigned;
  const totalPortfolio = privateProperties + councilProperties;
  const privatePercent =
    totalPortfolio > 0 ? Math.round((privateProperties / totalPortfolio) * 100) : 0;
  const councilPercent = totalPortfolio > 0 ? 100 - privatePercent : 0;

  const totalUnits = branch.baseline.totalUnits + assignedUnits;
  const occupiedUnits = branch.baseline.occupiedUnits + assignedOccupied;
  const occupancyPercent =
    totalUnits > 0 ? Math.min(100, Math.round((occupiedUnits / totalUnits) * 100)) : 0;
  const vacantPercent = totalUnits > 0 ? 100 - occupancyPercent : 0;
  const monthlyRentRoll = branch.baseline.monthlyRentRoll + assignedRent;

  return {
    activeProperties,
    privateProperties,
    councilProperties,
    privatePercent,
    councilPercent,
    totalUnits,
    occupiedUnits,
    occupancyPercent,
    vacantPercent,
    monthlyRentRoll,
  };
}

export function formatCurrentAuditTimestamp(): { dateTimeLabel: string; isoDate: string } {
  const now = new Date();
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = String(now.getDate()).padStart(2, "0");
  const month = months[now.getMonth()];
  const year = now.getFullYear();
  let hours = now.getHours();
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  const mins = String(now.getMinutes()).padStart(2, "0");
  const isoMonth = String(now.getMonth() + 1).padStart(2, "0");
  return {
    dateTimeLabel: `${day} ${month} ${year}, ${String(hours).padStart(2, "0")}:${mins} ${ampm}`,
    isoDate: `${year}-${isoMonth}-${day}`,
  };
}

export function formatGBPWhole(amount: number): string {
  return `£${Math.round(amount).toLocaleString("en-GB")}`;
}
