export type FilesBranch =
  | "Premier Properties Stratford"
  | "Premier Properties Woodford"
  | "Aymont Property";

export type ManagedFileType =
  | "Contract"
  | "Certificate"
  | "Invoice"
  | "Receipt"
  | "Inspection Report"
  | "Identification"
  | "Image"
  | "Template"
  | "Other";

export type LinkedRecordType =
  | "Property"
  | "Unit"
  | "Tenant"
  | "Landlord"
  | "Maintenance Job"
  | "Contractor"
  | "Unlinked";

export type TemplateCategory =
  | "Tenancy Agreement"
  | "Landlord Agreement"
  | "Maintenance Agreement"
  | "Inspection Template"
  | "Notice Template"
  | "Other";

export type NotificationFilterCategory =
  | "Expiring Certificates"
  | "Overdue Rent"
  | "Maintenance"
  | "Lease / Contract Expiries"
  | "Inspections"
  | "Other";

export interface FileRepositoryRecord {
  id: string;
  documentRef: string;
  fileName: string;
  extension: "PDF" | "JPG" | "PNG" | "DOCX" | "XLSX";
  fileSize: string;
  fileType: ManagedFileType;
  linkedType: LinkedRecordType;
  linkedLabel: string; // e.g. "Property: 18 Oak Street" or "—"
  linkedHref?: string;
  propertyId?: string;
  propertyName?: string;
  unitName?: string;
  tenantName?: string;
  landlordName?: string;
  maintenanceJobId?: string;
  branch: FilesBranch;
  uploadedOn: string; // e.g. "20 Nov 2026"
  uploadedBy: string;
  accessRoles: string[];
  notes?: string;
  previewUrl?: string;
  kpiBucket: "template" | "property" | "tenant" | "landlord" | "maintenance";
  templateCategory?: TemplateCategory;
  templateDescription?: string;
  templateStatus?: "Active" | "Draft" | "Archived";
}

export interface NotificationRecord {
  id: string;
  category: NotificationFilterCategory;
  badgeLabel: string;
  title: string;
  description: string;
  relatedLabel: string;
  relatedPropertyHref?: string;
  viewRecordHref: string | null;
  recipientDepartment: string;
  dateTimeLabel: string;
  read: boolean;
  severity: "warning" | "danger" | "info" | "purple" | "success";
  detailsSummary: string;
}

export const FILES_BRANCHES: readonly FilesBranch[] = [
  "Premier Properties Stratford",
  "Premier Properties Woodford",
  "Aymont Property",
] as const;

export const MANAGED_FILE_TYPES: readonly ManagedFileType[] = [
  "Contract",
  "Certificate",
  "Invoice",
  "Receipt",
  "Inspection Report",
  "Identification",
  "Image",
  "Template",
  "Other",
] as const;

export const LINKED_RECORD_TYPES: readonly LinkedRecordType[] = [
  "Property",
  "Unit",
  "Tenant",
  "Landlord",
  "Maintenance Job",
  "Contractor",
  "Unlinked",
] as const;

export const TEMPLATE_CATEGORIES: readonly TemplateCategory[] = [
  "Tenancy Agreement",
  "Landlord Agreement",
  "Maintenance Agreement",
  "Inspection Template",
  "Notice Template",
  "Other",
] as const;

export const ACCESS_PERMISSION_OPTIONS = [
  "Admin",
  "Branch Manager",
  "Authorised Users",
  "Maintenance",
  "Compliance",
  "Finance",
  "Property Officer",
] as const;

export const FILES_PROPERTY_CATALOG: {
  propertyId: string;
  propertyName: string;
  branch: FilesBranch;
  units: string[];
}[] = [
  {
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    branch: "Premier Properties Stratford",
    units: ["Unit 1", "Unit 2", "Unit 3"],
  },
  {
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    branch: "Premier Properties Stratford",
    units: ["Unit 1", "Unit 2", "Unit 3"],
  },
  {
    propertyId: "prop-003",
    propertyName: "12 Maple Avenue",
    branch: "Aymont Property",
    units: ["Unit 1", "Unit 2", "Unit 4"],
  },
  {
    propertyId: "prop-004",
    propertyName: "26 Langley Crescent",
    branch: "Premier Properties Woodford",
    units: ["Flat A", "Flat B"],
  },
  {
    propertyId: "prop-005",
    propertyName: "12 High Street",
    branch: "Premier Properties Stratford",
    units: ["Unit 1", "Unit 2", "Unit 3"],
  },
  {
    propertyId: "prop-006",
    propertyName: "78 Victoria Road",
    branch: "Premier Properties Woodford",
    units: ["Flat A", "Flat B"],
  },
];

export const FILES_TENANT_OPTIONS = [
  { id: "t-000123", name: "John Smith" },
  { id: "t-000124", name: "Emily Carter" },
  { id: "t-000125", name: "David Brown" },
  { id: "t-000126", name: "Amina Patel" },
];

export const FILES_LANDLORD_OPTIONS = [
  { id: "l-000124", name: "James Carter" },
  { id: "l-000128", name: "Aymont Property Ltd" },
  { id: "l-000125", name: "Sarah Wilson" },
  { id: "l-000126", name: "David Brown" },
];

export const FILES_MAINTENANCE_OPTIONS = [
  { id: "mj-0128", label: "JOB-1024 / MJ-0128 — Leaking Bathroom Tap" },
  { id: "mj-0127", label: "MJ-0127 — Heating Not Working" },
  { id: "mj-0126", label: "MJ-0126 — Broken Window" },
  { id: "mj-0125", label: "MJ-0125 — Electrical Fault" },
];

export const INITIAL_KPI_BASELINE = {
  allFiles: 248,
  templates: 12,
  propertyFiles: 104,
  tenantFiles: 68,
  landlordFiles: 46,
  maintenanceFiles: 30,
};

export const INITIAL_FILES_RECORDS: FileRepositoryRecord[] = [
  // First 5 records matching Screenshot 1 verbatim
  {
    id: "file-001",
    documentRef: "DOC-2026-001",
    fileName: "AST Tenancy Agreement (Template).pdf",
    extension: "PDF",
    fileSize: "1.4 MB",
    fileType: "Template",
    linkedType: "Unlinked",
    linkedLabel: "—",
    branch: "Premier Properties Stratford",
    uploadedOn: "20 Nov 2026",
    uploadedBy: "Sarah Jenkins",
    accessRoles: ["Admin", "Branch Manager"],
    notes: "Master Assured Shorthold Tenancy (AST) agreement template approved for England & Wales.",
    kpiBucket: "template",
    templateCategory: "Tenancy Agreement",
    templateDescription: "Standard 12-month Assured Shorthold Tenancy master contract.",
    templateStatus: "Active",
  },
  {
    id: "file-002",
    documentRef: "DOC-2026-002",
    fileName: "18 Oak Street – Lease Agreement.pdf",
    extension: "PDF",
    fileSize: "1.8 MB",
    fileType: "Contract",
    linkedType: "Property",
    linkedLabel: "Property: 18 Oak Street",
    linkedHref: "/properties/prop-002",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    branch: "Premier Properties Stratford",
    uploadedOn: "18 Nov 2026",
    uploadedBy: "John Miller",
    accessRoles: ["Authorised Users"],
    notes: "Signed lease agreement for 18 Oak Street.",
    kpiBucket: "property",
  },
  {
    id: "file-003",
    documentRef: "DOC-2026-003",
    fileName: "Gas Safety Certificate (CP12).pdf",
    extension: "PDF",
    fileSize: "1.2 MB",
    fileType: "Certificate",
    linkedType: "Property",
    linkedLabel: "Property: 44 Clemence Road",
    linkedHref: "/properties/prop-001",
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    branch: "Premier Properties Stratford",
    uploadedOn: "15 Nov 2026",
    uploadedBy: "John Miller",
    accessRoles: ["Maintenance", "Compliance"],
    notes: "Annual Gas Safe inspection certificate (CP12).",
    kpiBucket: "property",
  },
  {
    id: "file-004",
    documentRef: "JOB-1024",
    fileName: "Boiler Repair Invoice.jpg",
    extension: "JPG",
    fileSize: "640 KB",
    fileType: "Invoice",
    linkedType: "Maintenance Job",
    linkedLabel: "Maintenance: JOB-1024",
    linkedHref: "/maintenance/mj-0128",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    maintenanceJobId: "mj-0128",
    branch: "Premier Properties Stratford",
    uploadedOn: "11 Nov 2026",
    uploadedBy: "FixRight Maintenance Ltd",
    accessRoles: ["Maintenance", "Finance"],
    notes: "Contractor invoice for boiler pressure valve repair.",
    previewUrl: "/images/maintenance-after-1.svg",
    kpiBucket: "maintenance",
  },
  {
    id: "file-005",
    documentRef: "DOC-2026-005",
    fileName: "Landlord Contract – Aymont Property.pdf",
    extension: "PDF",
    fileSize: "2.1 MB",
    fileType: "Contract",
    linkedType: "Landlord",
    linkedLabel: "Landlord: Aymont Property Ltd",
    linkedHref: "/landlords/l-000128",
    landlordName: "Aymont Property Ltd",
    branch: "Aymont Property",
    uploadedOn: "10 Nov 2026",
    uploadedBy: "Sarah Jenkins",
    accessRoles: ["Admin", "Finance"],
    notes: "Guaranteed rent landlord management agreement.",
    kpiBucket: "landlord",
  },
  // Additional 21 realistic mock records -> 26 records total
  {
    id: "file-006",
    documentRef: "DOC-2026-006",
    fileName: "Guaranteed Rent Master Agreement.pdf",
    extension: "PDF",
    fileSize: "1.6 MB",
    fileType: "Template",
    linkedType: "Unlinked",
    linkedLabel: "—",
    branch: "Premier Properties Woodford",
    uploadedOn: "09 Nov 2026",
    uploadedBy: "Sarah Jenkins",
    accessRoles: ["Admin", "Branch Manager"],
    kpiBucket: "template",
    templateCategory: "Landlord Agreement",
    templateDescription: "Guaranteed rent fixed-payout contract template for private landlords.",
    templateStatus: "Active",
  },
  {
    id: "file-007",
    documentRef: "DOC-2026-007",
    fileName: "John Smith – Passport & Right to Rent.pdf",
    extension: "PDF",
    fileSize: "920 KB",
    fileType: "Identification",
    linkedType: "Tenant",
    linkedLabel: "Tenant: John Smith",
    linkedHref: "/tenants/t-000123",
    tenantName: "John Smith",
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    branch: "Premier Properties Stratford",
    uploadedOn: "08 Nov 2026",
    uploadedBy: "Samira Ali",
    accessRoles: ["Admin", "Branch Manager"],
    kpiBucket: "tenant",
  },
  {
    id: "file-008",
    documentRef: "DOC-2026-008",
    fileName: "EICR Report – 12 Maple Avenue.pdf",
    extension: "PDF",
    fileSize: "2.4 MB",
    fileType: "Certificate",
    linkedType: "Property",
    linkedLabel: "Property: 12 Maple Avenue",
    linkedHref: "/properties/prop-003",
    propertyId: "prop-003",
    propertyName: "12 Maple Avenue",
    branch: "Aymont Property",
    uploadedOn: "07 Nov 2026",
    uploadedBy: "EK Electrical",
    accessRoles: ["Compliance", "Maintenance"],
    kpiBucket: "property",
  },
  {
    id: "file-009",
    documentRef: "DOC-2026-009",
    fileName: "Quarterly HMO Inspection Checklist.pdf",
    extension: "PDF",
    fileSize: "510 KB",
    fileType: "Template",
    linkedType: "Unlinked",
    linkedLabel: "—",
    branch: "Premier Properties Stratford",
    uploadedOn: "06 Nov 2026",
    uploadedBy: "Daniel Cooper",
    accessRoles: ["Authorised Users"],
    kpiBucket: "template",
    templateCategory: "Inspection Template",
    templateDescription: "Standard room-by-room HMO fire & safety inspection checklist.",
    templateStatus: "Active",
  },
  {
    id: "file-010",
    documentRef: "DOC-2026-010",
    fileName: "Move-In Inspection – 78 Victoria Road Flat A.pdf",
    extension: "PDF",
    fileSize: "3.2 MB",
    fileType: "Inspection Report",
    linkedType: "Unit",
    linkedLabel: "Unit: 78 Victoria Road / Flat A",
    linkedHref: "/properties/prop-006",
    propertyId: "prop-006",
    propertyName: "78 Victoria Road",
    unitName: "Flat A",
    branch: "Premier Properties Woodford",
    uploadedOn: "05 Nov 2026",
    uploadedBy: "Samira Ali",
    accessRoles: ["Authorised Users"],
    kpiBucket: "property",
  },
  {
    id: "file-011",
    documentRef: "DOC-2026-011",
    fileName: "Rent Payment Receipt – INV-1045.pdf",
    extension: "PDF",
    fileSize: "240 KB",
    fileType: "Receipt",
    linkedType: "Tenant",
    linkedLabel: "Tenant: Sarah Jones",
    linkedHref: "/finance/rent-income",
    tenantName: "Sarah Jones",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    branch: "Premier Properties Stratford",
    uploadedOn: "04 Nov 2026",
    uploadedBy: "Finance Team",
    accessRoles: ["Finance", "Branch Manager"],
    kpiBucket: "tenant",
  },
  {
    id: "file-012",
    documentRef: "DOC-2026-012",
    fileName: "Section 21 Notice Template.pdf",
    extension: "PDF",
    fileSize: "380 KB",
    fileType: "Template",
    linkedType: "Unlinked",
    linkedLabel: "—",
    branch: "Premier Properties Stratford",
    uploadedOn: "03 Nov 2026",
    uploadedBy: "Sarah Jenkins",
    accessRoles: ["Admin", "Branch Manager"],
    kpiBucket: "template",
    templateCategory: "Notice Template",
    templateDescription: "Statutory Form 6A notice seeking possession template.",
    templateStatus: "Active",
  },
  {
    id: "file-013",
    documentRef: "DOC-2026-013",
    fileName: "James Carter – Bank Mandate & KYC.pdf",
    extension: "PDF",
    fileSize: "780 KB",
    fileType: "Identification",
    linkedType: "Landlord",
    linkedLabel: "Landlord: James Carter",
    linkedHref: "/landlords/l-000124",
    landlordName: "James Carter",
    branch: "Premier Properties Stratford",
    uploadedOn: "02 Nov 2026",
    uploadedBy: "Sarah Jenkins",
    accessRoles: ["Admin", "Finance"],
    kpiBucket: "landlord",
  },
  {
    id: "file-014",
    documentRef: "MJ-0126",
    fileName: "Window Glazing Quote – 72 Forest Lane.pdf",
    extension: "PDF",
    fileSize: "490 KB",
    fileType: "Invoice",
    linkedType: "Contractor",
    linkedLabel: "Contractor: City Glazing",
    linkedHref: "/maintenance/mj-0126",
    maintenanceJobId: "mj-0126",
    branch: "Premier Properties Stratford",
    uploadedOn: "01 Nov 2026",
    uploadedBy: "City Glazing",
    accessRoles: ["Maintenance", "Finance"],
    kpiBucket: "maintenance",
  },
  {
    id: "file-015",
    documentRef: "DOC-2026-015",
    fileName: "Bathroom Tap Leak Photo (Before).png",
    extension: "PNG",
    fileSize: "1.1 MB",
    fileType: "Image",
    linkedType: "Maintenance Job",
    linkedLabel: "Maintenance: MJ-0128",
    linkedHref: "/maintenance/mj-0128",
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    maintenanceJobId: "mj-0128",
    branch: "Premier Properties Stratford",
    uploadedOn: "31 Oct 2026",
    uploadedBy: "Tenant Portal",
    accessRoles: ["Maintenance"],
    previewUrl: "/images/maintenance-before-1.svg",
    kpiBucket: "maintenance",
  },
  {
    id: "file-016",
    documentRef: "DOC-2026-016",
    fileName: "EPC Certificate – 26 Langley Crescent.pdf",
    extension: "PDF",
    fileSize: "860 KB",
    fileType: "Certificate",
    linkedType: "Property",
    linkedLabel: "Property: 26 Langley Crescent",
    linkedHref: "/properties/prop-004",
    propertyId: "prop-004",
    propertyName: "26 Langley Crescent",
    branch: "Premier Properties Woodford",
    uploadedOn: "30 Oct 2026",
    uploadedBy: "Samira Ali",
    accessRoles: ["Compliance", "Authorised Users"],
    kpiBucket: "property",
  },
  {
    id: "file-017",
    documentRef: "DOC-2026-017",
    fileName: "Emily Carter – Council Placement Offer.pdf",
    extension: "PDF",
    fileSize: "1.3 MB",
    fileType: "Contract",
    linkedType: "Tenant",
    linkedLabel: "Tenant: Emily Carter",
    linkedHref: "/tenants/t-000124",
    tenantName: "Emily Carter",
    branch: "Premier Properties Woodford",
    uploadedOn: "29 Oct 2026",
    uploadedBy: "Sarah Jenkins",
    accessRoles: ["Branch Manager", "Property Officer"],
    kpiBucket: "tenant",
  },
  {
    id: "file-018",
    documentRef: "DOC-2026-018",
    fileName: "Contractor SLA & Works Agreement.pdf",
    extension: "PDF",
    fileSize: "940 KB",
    fileType: "Template",
    linkedType: "Unlinked",
    linkedLabel: "—",
    branch: "Aymont Property",
    uploadedOn: "28 Oct 2026",
    uploadedBy: "John Miller",
    accessRoles: ["Admin", "Maintenance"],
    kpiBucket: "template",
    templateCategory: "Maintenance Agreement",
    templateDescription: "Approved contractor response SLA and invoicing terms agreement.",
    templateStatus: "Active",
  },
  {
    id: "file-019",
    documentRef: "DOC-2026-019",
    fileName: "Sarah Wilson – Landlord Payout Statement Oct.pdf",
    extension: "PDF",
    fileSize: "310 KB",
    fileType: "Receipt",
    linkedType: "Landlord",
    linkedLabel: "Landlord: Sarah Wilson",
    linkedHref: "/landlords/l-000125",
    landlordName: "Sarah Wilson",
    branch: "Premier Properties Woodford",
    uploadedOn: "27 Oct 2026",
    uploadedBy: "Finance Team",
    accessRoles: ["Admin", "Finance"],
    kpiBucket: "landlord",
  },
  {
    id: "file-020",
    documentRef: "DOC-2026-020",
    fileName: "Fire Risk Assessment – 12 High Street.pdf",
    extension: "PDF",
    fileSize: "3.0 MB",
    fileType: "Inspection Report",
    linkedType: "Property",
    linkedLabel: "Property: 12 High Street",
    linkedHref: "/properties/prop-005",
    propertyId: "prop-005",
    propertyName: "12 High Street",
    branch: "Premier Properties Stratford",
    uploadedOn: "26 Oct 2026",
    uploadedBy: "Daniel Cooper",
    accessRoles: ["Compliance", "Branch Manager"],
    kpiBucket: "property",
  },
  {
    id: "file-021",
    documentRef: "DOC-2026-021",
    fileName: "David Brown – Deposit Protection Certificate.pdf",
    extension: "PDF",
    fileSize: "410 KB",
    fileType: "Certificate",
    linkedType: "Tenant",
    linkedLabel: "Tenant: David Brown",
    linkedHref: "/tenants/t-000125",
    tenantName: "David Brown",
    branch: "Aymont Property",
    uploadedOn: "25 Oct 2026",
    uploadedBy: "Sarah Jenkins",
    accessRoles: ["Authorised Users"],
    kpiBucket: "tenant",
  },
  {
    id: "file-022",
    documentRef: "MJ-0125",
    fileName: "EK Electrical – RCD Repair Receipt.pdf",
    extension: "PDF",
    fileSize: "460 KB",
    fileType: "Receipt",
    linkedType: "Maintenance Job",
    linkedLabel: "Maintenance: MJ-0125",
    linkedHref: "/maintenance/mj-0125",
    maintenanceJobId: "mj-0125",
    branch: "Premier Properties Woodford",
    uploadedOn: "24 Oct 2026",
    uploadedBy: "EK Electrical",
    accessRoles: ["Maintenance", "Finance"],
    kpiBucket: "maintenance",
  },
  {
    id: "file-023",
    documentRef: "DOC-2026-023",
    fileName: "Property Exterior Photo – 12 High Street.png",
    extension: "PNG",
    fileSize: "1.9 MB",
    fileType: "Image",
    linkedType: "Property",
    linkedLabel: "Property: 12 High Street",
    linkedHref: "/properties/prop-005",
    propertyId: "prop-005",
    propertyName: "12 High Street",
    branch: "Premier Properties Stratford",
    uploadedOn: "23 Oct 2026",
    uploadedBy: "John Miller",
    accessRoles: ["Authorised Users"],
    previewUrl: "/images/property-exterior.svg",
    kpiBucket: "property",
  },
  {
    id: "file-024",
    documentRef: "DOC-2026-024",
    fileName: "Amina Patel – Tenancy Renewal Addendum.pdf",
    extension: "PDF",
    fileSize: "520 KB",
    fileType: "Contract",
    linkedType: "Tenant",
    linkedLabel: "Tenant: Amina Patel",
    linkedHref: "/tenants/t-000126",
    tenantName: "Amina Patel",
    branch: "Premier Properties Stratford",
    uploadedOn: "22 Oct 2026",
    uploadedBy: "Sarah Jenkins",
    accessRoles: ["Branch Manager", "Property Officer"],
    kpiBucket: "tenant",
  },
  {
    id: "file-025",
    documentRef: "DOC-2026-025",
    fileName: "Landlord Insurance Schedule – 18 Oak Street.pdf",
    extension: "PDF",
    fileSize: "780 KB",
    fileType: "Other",
    linkedType: "Landlord",
    linkedLabel: "Landlord: James Carter",
    linkedHref: "/landlords/l-000124",
    landlordName: "James Carter",
    branch: "Premier Properties Stratford",
    uploadedOn: "21 Oct 2026",
    uploadedBy: "James Carter",
    accessRoles: ["Admin", "Compliance"],
    kpiBucket: "landlord",
  },
  {
    id: "file-026",
    documentRef: "DOC-2026-026",
    fileName: "Annual Rent Review Letter Template.pdf",
    extension: "PDF",
    fileSize: "290 KB",
    fileType: "Template",
    linkedType: "Unlinked",
    linkedLabel: "—",
    branch: "Aymont Property",
    uploadedOn: "20 Oct 2026",
    uploadedBy: "Sarah Jenkins",
    accessRoles: ["Admin", "Branch Manager"],
    kpiBucket: "template",
    templateCategory: "Notice Template",
    templateDescription: "Section 13 rent review notification letter template.",
    templateStatus: "Active",
  },
];

export const INITIAL_NOTIFICATIONS_DATA: NotificationRecord[] = [
  // First 5 Unread notifications matching Screenshot 2 verbatim
  {
    id: "notif-001",
    category: "Expiring Certificates",
    badgeLabel: "Expiring Certificates",
    title: "Gas Safety Certificate expires soon.",
    description: "The Gas Safety Certificate is due to expire in 30 days.",
    relatedLabel: "44 Clemence Road",
    relatedPropertyHref: "/properties/prop-001",
    viewRecordHref: "/compliance/cmp-001",
    recipientDepartment: "Assigned Property Officer",
    dateTimeLabel: "12 Dec 2026, 10:24 AM",
    read: false,
    severity: "warning",
    detailsSummary:
      "Annual Gas Safety (CP12) certificate for 44 Clemence Road requires renewal inspection and upload before expiry.",
  },
  {
    id: "notif-002",
    category: "Overdue Rent",
    badgeLabel: "Overdue Rent",
    title: "Rent payment overdue.",
    description: "Tenant rent is now 21 days overdue.",
    relatedLabel: "18 Oak Street",
    relatedPropertyHref: "/properties/prop-002",
    viewRecordHref: "/finance/rent-income",
    recipientDepartment: "Finance / Branch Manager",
    dateTimeLabel: "11 Dec 2026, 04:18 PM",
    read: false,
    severity: "danger",
    detailsSummary:
      "Outstanding rent balance of £1,180.00 remains unpaid beyond the 7-day grace period. Review Rent Income ledger to issue arrears reminder.",
  },
  {
    id: "notif-003",
    category: "Maintenance",
    badgeLabel: "New Tenant Repair Request",
    title: "New tenant repair request received.",
    description: "A repair request has been submitted via the tenant portal.",
    relatedLabel: "12 Maple Avenue",
    relatedPropertyHref: "/properties/prop-003",
    viewRecordHref: "/maintenance/mj-0128",
    recipientDepartment: "Maintenance",
    dateTimeLabel: "11 Dec 2026, 02:07 PM",
    read: false,
    severity: "info",
    detailsSummary:
      "Tenant submitted repair ticket MJ-0128 with before photos attached. Requires contractor or in-house technician assignment.",
  },
  {
    id: "notif-004",
    category: "Maintenance",
    badgeLabel: "Emergency Maintenance SLA Breach",
    title: "Emergency maintenance SLA breached.",
    description: "The emergency job has exceeded the 4-hour SLA.",
    relatedLabel: "26 Langley Crescent",
    relatedPropertyHref: "/properties/prop-004",
    viewRecordHref: "/maintenance/mj-0126",
    recipientDepartment: "Maintenance",
    dateTimeLabel: "11 Dec 2026, 11:32 AM",
    read: false,
    severity: "danger",
    detailsSummary:
      "Emergency ticket MJ-0126 has exceeded the 4-hour attendance target. Escalate immediately with assigned contractor.",
  },
  {
    id: "notif-005",
    category: "Lease / Contract Expiries",
    badgeLabel: "Lease / Contract Expiries",
    title: "Lease expires soon.",
    description: "The lease is due to expire in 60 days.",
    relatedLabel: "18 Oak Street",
    relatedPropertyHref: "/properties/prop-002",
    viewRecordHref: "/tenants/t-000123/lease",
    recipientDepartment: "Assigned Property Officer",
    dateTimeLabel: "10 Dec 2026, 05:45 PM",
    read: false,
    severity: "purple",
    detailsSummary:
      "Fixed-term AST agreement L-000789 expires in 60 days. Contact tenant and landlord to initiate renewal or notice process.",
  },
  // 5 Additional realistic Read notifications
  {
    id: "notif-006",
    category: "Inspections",
    badgeLabel: "Inspections",
    title: "Routine quarterly inspection completed.",
    description: "Inspection checklist signed off with 1 minor maintenance follow-up.",
    relatedLabel: "18 Oak Street",
    relatedPropertyHref: "/properties/prop-002",
    viewRecordHref: "/reports/property-inspection",
    recipientDepartment: "Assigned Property Officer",
    dateTimeLabel: "09 Dec 2026, 03:15 PM",
    read: true,
    severity: "success",
    detailsSummary:
      "Inspector John Miller completed routine inspection INS-401. Report uploaded to Files & Templates.",
  },
  {
    id: "notif-007",
    category: "Expiring Certificates",
    badgeLabel: "Expiring Certificates",
    title: "EICR certificate renewal uploaded.",
    description: "New 5-year electrical installation report verified and archived.",
    relatedLabel: "44 Clemence Road",
    relatedPropertyHref: "/properties/prop-001",
    viewRecordHref: "/compliance/cmp-002",
    recipientDepartment: "Compliance",
    dateTimeLabel: "08 Dec 2026, 01:40 PM",
    read: true,
    severity: "success",
    detailsSummary:
      "Previous EICR version preserved in Renewals History. New expiry set to 5 years from inspection date.",
  },
  {
    id: "notif-008",
    category: "Overdue Rent",
    badgeLabel: "Overdue Rent",
    title: "Council BACS remittance reconciled.",
    description: "Monthly council payment of £2,600.00 matched to INV-1042.",
    relatedLabel: "26 Langley Crescent",
    relatedPropertyHref: "/properties/prop-004",
    viewRecordHref: "/finance/rent-income",
    recipientDepartment: "Finance / Branch Manager",
    dateTimeLabel: "07 Dec 2026, 11:05 AM",
    read: true,
    severity: "success",
    detailsSummary:
      "Remittance CBACS-AYM-1028 reconciled in full. Receipt PDF ready for download.",
  },
  {
    id: "notif-009",
    category: "Inspections",
    badgeLabel: "Inspections",
    title: "HMO safety inspection scheduled.",
    description: "Fire door and emergency lighting check scheduled for next week.",
    relatedLabel: "12 Maple Avenue",
    relatedPropertyHref: "/properties/prop-003",
    viewRecordHref: "/reports/property-inspection",
    recipientDepartment: "Maintenance",
    dateTimeLabel: "06 Dec 2026, 09:30 AM",
    read: true,
    severity: "info",
    detailsSummary:
      "Scheduled HMO safety inspection INS-406 assigned to Daniel Cooper.",
  },
  {
    id: "notif-010",
    category: "Other",
    badgeLabel: "System Notice",
    title: "Master AST template updated to v2026.4.",
    description: "Updated Renters' Rights clauses applied across all branches.",
    relatedLabel: "All Branches",
    viewRecordHref: null, // Unsupported direct route -> opens NotificationDetailDialog cleanly
    recipientDepartment: "Admin / Branch Managers",
    dateTimeLabel: "05 Dec 2026, 08:50 AM",
    read: true,
    severity: "info",
    detailsSummary:
      "The master AST Tenancy Agreement template has been updated in Files & Templates. All new tenancies should use v2026.4.",
  },
];
