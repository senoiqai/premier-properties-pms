export type MaintenancePriority = "Emergency" | "Urgent" | "Routine";
export type MaintenanceJobStatus =
  | "New / Reported"
  | "Assigned"
  | "In Progress"
  | "Awaiting Invoice"
  | "Completed";
export type MaintenanceSource = "Tenant Portal" | "Inspection" | "Staff";

export function getMaintenanceSourceLabel(source: MaintenanceSource): string {
  return source === "Tenant Portal" ? "Tenant" : source;
}
export type MaintenanceAssigneeType = "Contractor" | "Internal Staff";
export type PaymentResponsibility = "Agency" | "Landlord Deduction" | "Tenant";
export type MaintenanceBranch = "London" | "Essex" | "Kent";

export interface MaintenancePropertyOption {
  propertyId: string;
  propertyName: string;
  postcode: string;
  propertyType: "Flat" | "House" | "HMO";
  branch: MaintenanceBranch;
  units: {
    unitName: string;
    floor: string;
    occupancy: "Occupied" | "Vacant";
  }[];
}

export interface ContractorDirectoryEntry {
  id: string;
  assigneeType: "Contractor";
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  contractorType: string;
}

export interface InternalStaffEntry {
  id: string;
  assigneeType: "Internal Staff";
  employeeName: string;
  assignedBranch: MaintenanceBranch;
  jobRole: string;
  phone: string;
  email: string;
}

export type MaintenanceAssignee = ContractorDirectoryEntry | InternalStaffEntry;

export interface MaintenancePhotoItem {
  id: string;
  name: string;
  url: string;
  uploadedAt: string;
  uploadedBy: string;
  category: "before" | "after";
}

export interface MaintenanceInvoiceRecord {
  invoiceNumber: string;
  invoiceDate: string;
  finalAmount: number;
  documentName: string;
  fileSize: string;
  notes?: string;
  submittedAt: string;
  submittedBy: string;
}

export interface MaintenanceActivityEvent {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  actor: string;
}

export interface MaintenanceJobRecord {
  id: string;
  ticketId: string;
  propertyId: string;
  propertyName: string;
  postcode: string;
  branch: MaintenanceBranch;
  unitName: string;
  issueTitle: string;
  issueDescription: string;
  priority: MaintenancePriority;
  source: MaintenanceSource;
  status: MaintenanceJobStatus;
  paymentResponsibility: PaymentResponsibility;
  estimatedCost: number | null;
  assignee: MaintenanceAssignee | null;
  assignmentNotes?: string;
  reportedDate: string;
  reportedAt: string;
  reportedBy: string;
  assignedAt?: string;
  assignedBy?: string;
  workStartedAt?: string;
  workStartedBy?: string;
  workCompleted: boolean;
  workCompletedAt?: string;
  workCompletedBy?: string;
  invoiceRequired: boolean;
  invoiceSubmitted: boolean;
  invoice: MaintenanceInvoiceRecord | null;
  finalCompletedAt?: string;
  finalCompletedBy?: string;
  beforePhotos: MaintenancePhotoItem[];
  afterPhotos: MaintenancePhotoItem[];
  activityHistory: MaintenanceActivityEvent[];
}

export const MAINTENANCE_BRANCHES: readonly MaintenanceBranch[] = [
  "London",
  "Essex",
  "Kent",
] as const;

export const MAINTENANCE_PROPERTIES: MaintenancePropertyOption[] = [
  {
    propertyId: "prop-002",
    propertyName: "18 Oak Street",
    postcode: "E7 8JD",
    propertyType: "Flat",
    branch: "London",
    units: [
      { unitName: "Unit 1", floor: "Ground Floor", occupancy: "Occupied" },
      { unitName: "Unit 2", floor: "1st Floor", occupancy: "Occupied" },
      { unitName: "Unit 3", floor: "2nd Floor", occupancy: "Occupied" },
    ],
  },
  {
    propertyId: "prop-001",
    propertyName: "44 Clemence Road",
    postcode: "RM10 9YN",
    propertyType: "Flat",
    branch: "London",
    units: [
      { unitName: "Unit 1", floor: "Ground Floor", occupancy: "Occupied" },
      { unitName: "Unit 2", floor: "1st Floor", occupancy: "Occupied" },
      { unitName: "Unit 3", floor: "2nd Floor", occupancy: "Vacant" },
    ],
  },
  {
    propertyId: "prop-003",
    propertyName: "72 Forest Lane",
    postcode: "E15 1EY",
    propertyType: "House",
    branch: "London",
    units: [
      { unitName: "Unit 1", floor: "Ground Floor", occupancy: "Occupied" },
      { unitName: "Unit 2", floor: "1st Floor", occupancy: "Occupied" },
    ],
  },
  {
    propertyId: "prop-004",
    propertyName: "10 Victoria Road",
    postcode: "CM1 1JR",
    propertyType: "HMO",
    branch: "Essex",
    units: [
      { unitName: "Unit 1", floor: "Ground Floor", occupancy: "Occupied" },
      { unitName: "Unit 2", floor: "1st Floor", occupancy: "Occupied" },
      { unitName: "Unit 3", floor: "1st Floor", occupancy: "Vacant" },
      { unitName: "Unit 4", floor: "2nd Floor", occupancy: "Occupied" },
    ],
  },
  {
    propertyId: "prop-005",
    propertyName: "28 Station View",
    postcode: "ME14 2TR",
    propertyType: "Flat",
    branch: "Kent",
    units: [
      { unitName: "Unit 1", floor: "Ground Floor", occupancy: "Occupied" },
      { unitName: "Unit 2", floor: "1st Floor", occupancy: "Occupied" },
    ],
  },
  {
    propertyId: "prop-006",
    propertyName: "12 High Street",
    postcode: "N1 3AB",
    propertyType: "Flat",
    branch: "London",
    units: [
      { unitName: "Unit 1", floor: "1st Floor", occupancy: "Occupied" },
      { unitName: "Unit 2", floor: "2nd Floor", occupancy: "Occupied" },
      { unitName: "Unit 3", floor: "3rd Floor", occupancy: "Vacant" },
    ],
  },
];

export const CONTRACTORS_DIRECTORY: ContractorDirectoryEntry[] = [
  {
    id: "con-abc-plumbing",
    assigneeType: "Contractor",
    companyName: "ABC Plumbing",
    contactPerson: "Martin Reid",
    phone: "+44 20 1234 5678",
    email: "contact@abcplumbing.co.uk",
    contractorType: "Plumbing & Heating",
  },
  {
    id: "con-city-glazing",
    assigneeType: "Contractor",
    companyName: "City Glazing",
    contactPerson: "Gareth Stone",
    phone: "+44 20 7946 2190",
    email: "jobs@cityglazing.co.uk",
    contractorType: "Glazing & Windows",
  },
  {
    id: "con-ek-electrical",
    assigneeType: "Contractor",
    companyName: "EK Electrical",
    contactPerson: "Elias Khan",
    phone: "+44 1245 612900",
    email: "dispatch@ekelectrical.co.uk",
    contractorType: "NICEIC Electrical",
  },
  {
    id: "con-apex-heating",
    assigneeType: "Contractor",
    companyName: "Apex Heating Solutions",
    contactPerson: "Laura Bennett",
    phone: "+44 1622 440192",
    email: "service@apexheating.co.uk",
    contractorType: "Gas Safe & Boilers",
  },
  {
    id: "con-shield-roofing",
    assigneeType: "Contractor",
    companyName: "Shield Roofing & Damp",
    contactPerson: "Callum Wright",
    phone: "+44 20 8432 9011",
    email: "repairs@shieldroofing.co.uk",
    contractorType: "Roofing & Damp Proofing",
  },
];

export const INTERNAL_STAFF_DIRECTORY: InternalStaffEntry[] = [
  {
    id: "staff-john-miller",
    assigneeType: "Internal Staff",
    employeeName: "John Miller",
    assignedBranch: "London",
    jobRole: "Senior Maintenance Technician",
    phone: "+44 7700 811234",
    email: "john.miller@premierproperties.co.uk",
  },
  {
    id: "staff-inhouse-team",
    assigneeType: "Internal Staff",
    employeeName: "In-house Team",
    assignedBranch: "Kent",
    jobRole: "Multi-Trade Maintenance Crew",
    phone: "+44 1622 800412",
    email: "maintenance@premierproperties.co.uk",
  },
  {
    id: "staff-samira-ali",
    assigneeType: "Internal Staff",
    employeeName: "Samira Ali",
    assignedBranch: "Essex",
    jobRole: "Property Maintenance Coordinator",
    phone: "+44 7700 844901",
    email: "samira.ali@premierproperties.co.uk",
  },
  {
    id: "staff-dan-cooper",
    assigneeType: "Internal Staff",
    employeeName: "Daniel Cooper",
    assignedBranch: "London",
    jobRole: "Handyman & Compliance Officer",
    phone: "+44 7700 899120",
    email: "daniel.cooper@premierproperties.co.uk",
  },
];

export function getAssigneeDisplayName(assignee: MaintenanceAssignee | null): string {
  if (!assignee) return "Not Assigned";
  return assignee.assigneeType === "Contractor"
    ? assignee.companyName
    : assignee.employeeName;
}

export function formatCurrencyGbp(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return "£ —";
  return `£${amount.toLocaleString("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCurrentTimestamp(): string {
  const now = new Date();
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
  const day = String(now.getDate()).padStart(2, "0");
  const month = months[now.getMonth()];
  const year = now.getFullYear();
  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${day} ${month} ${year}, ${String(hours).padStart(2, "0")}:${minutes} ${ampm}`;
}

export function formatShortUkDate(isoOrLabel: string): string {
  if (!isoOrLabel) return "—";
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrLabel)) {
    const [y, m, d] = isoOrLabel.split("-").map(Number);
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
  return isoOrLabel;
}

const byContractor = (id: string) =>
  CONTRACTORS_DIRECTORY.find((c) => c.id === id) ?? CONTRACTORS_DIRECTORY[0];
const byStaff = (id: string) =>
  INTERNAL_STAFF_DIRECTORY.find((s) => s.id === id) ?? INTERNAL_STAFF_DIRECTORY[0];

function buildJobSeed(seed: {
  ticketNum: number;
  propertyIdx: number;
  unitName: string;
  issueTitle: string;
  issueDescription: string;
  priority: MaintenancePriority;
  source: MaintenanceSource;
  status: MaintenanceJobStatus;
  paymentResponsibility: PaymentResponsibility;
  estimatedCost: number | null;
  assignee: MaintenanceAssignee | null;
  reportedDate: string;
  reportedTime?: string;
  invoiceRequired?: boolean;
  invoiceAmount?: number;
  invoiceNumber?: string;
  hasBeforePhotos?: boolean;
  hasAfterPhotos?: boolean;
}): MaintenanceJobRecord {
  const prop = MAINTENANCE_PROPERTIES[seed.propertyIdx % MAINTENANCE_PROPERTIES.length];
  const ticketId = `MJ-${String(seed.ticketNum).padStart(4, "0")}`;
  const id = ticketId.toLowerCase();
  const reportedAt = `${seed.reportedDate}, ${seed.reportedTime ?? "10:24 AM"}`;
  const isAssignedOrLater = seed.status !== "New / Reported";
  const isInProgressOrLater =
    seed.status === "In Progress" ||
    seed.status === "Awaiting Invoice" ||
    seed.status === "Completed";
  const workCompleted =
    seed.status === "Awaiting Invoice" || seed.status === "Completed";
  const invoiceRequired =
    seed.invoiceRequired ??
    (seed.assignee ? seed.assignee.assigneeType === "Contractor" : true);
  const invoiceSubmitted =
    seed.status === "Completed" && invoiceRequired && seed.invoiceAmount !== undefined;

  const activityHistory: MaintenanceActivityEvent[] = [
    {
      id: `${id}-act-1`,
      title: "Job Created",
      description: `Maintenance job ${ticketId} was logged via ${getMaintenanceSourceLabel(seed.source)}.`,
      timestamp: reportedAt,
      actor: "Sarah Jenkins",
    },
  ];

  if (isAssignedOrLater && seed.assignee) {
    activityHistory.push({
      id: `${id}-act-2`,
      title: "Job Assigned",
      description: `Assigned to ${getAssigneeDisplayName(seed.assignee)} (${seed.assignee.assigneeType}).`,
      timestamp: `${seed.reportedDate}, 11:15 AM`,
      actor: "Sarah Jenkins",
    });
  }

  if (isInProgressOrLater) {
    activityHistory.push({
      id: `${id}-act-3`,
      title: "Work Started",
      description: `${getAssigneeDisplayName(seed.assignee)} arrived on site and commenced repairs.`,
      timestamp: `${seed.reportedDate}, 02:00 PM`,
      actor: getAssigneeDisplayName(seed.assignee),
    });
  }

  if (workCompleted) {
    activityHistory.push({
      id: `${id}-act-4`,
      title: "Work Completed",
      description: "On-site repair work confirmed completed and tested.",
      timestamp: `${seed.reportedDate}, 04:30 PM`,
      actor: getAssigneeDisplayName(seed.assignee),
    });
  }

  let invoice: MaintenanceInvoiceRecord | null = null;
  if (invoiceSubmitted && seed.invoiceAmount !== undefined) {
    invoice = {
      invoiceNumber: seed.invoiceNumber ?? `INV-${seed.ticketNum}`,
      invoiceDate: seed.reportedDate,
      finalAmount: seed.invoiceAmount,
      documentName: `Invoice_${ticketId}.pdf`,
      fileSize: "480 KB",
      notes: "Labour, call-out, and replacement parts included.",
      submittedAt: `${seed.reportedDate}, 05:10 PM`,
      submittedBy: getAssigneeDisplayName(seed.assignee),
    };
    activityHistory.push({
      id: `${id}-act-5`,
      title: "Invoice Submitted",
      description: `Invoice ${invoice.invoiceNumber} attached for ${formatCurrencyGbp(invoice.finalAmount)}.`,
      timestamp: invoice.submittedAt,
      actor: invoice.submittedBy,
    });
  }

  if (seed.status === "Completed") {
    activityHistory.push({
      id: `${id}-act-6`,
      title: "Final Job Completion",
      description: invoiceRequired
        ? "Work completion and contractor invoice verified; job closed."
        : "Work completion verified (no contractor invoice required); job closed.",
      timestamp: `${seed.reportedDate}, 05:45 PM`,
      actor: "Sarah Jenkins",
    });
  }

  const beforePhotos: MaintenancePhotoItem[] =
    seed.hasBeforePhotos !== false
      ? [
          {
            id: `${id}-before-1`,
            name: `${ticketId}_before_1.svg`,
            url: "/images/maintenance-before-1.svg",
            uploadedAt: reportedAt,
            uploadedBy: seed.source === "Tenant Portal" ? "Tenant Upload" : "Sarah Jenkins",
            category: "before",
          },
          {
            id: `${id}-before-2`,
            name: `${ticketId}_before_2.svg`,
            url: "/images/maintenance-before-2.svg",
            uploadedAt: reportedAt,
            uploadedBy: seed.source === "Tenant Portal" ? "Tenant Upload" : "Sarah Jenkins",
            category: "before",
          },
        ]
      : [];

  const afterPhotos: MaintenancePhotoItem[] =
    seed.hasAfterPhotos ?? workCompleted
      ? [
          {
            id: `${id}-after-1`,
            name: `${ticketId}_after_fixed.svg`,
            url: "/images/maintenance-after-1.svg",
            uploadedAt: `${seed.reportedDate}, 04:25 PM`,
            uploadedBy: getAssigneeDisplayName(seed.assignee),
            category: "after",
          },
        ]
      : [];

  return {
    id,
    ticketId,
    propertyId: prop.propertyId,
    propertyName: prop.propertyName,
    postcode: prop.postcode,
    branch: prop.branch,
    unitName: seed.unitName,
    issueTitle: seed.issueTitle,
    issueDescription: seed.issueDescription,
    priority: seed.priority,
    source: seed.source,
    status: seed.status,
    paymentResponsibility: seed.paymentResponsibility,
    estimatedCost: seed.estimatedCost,
    assignee: seed.assignee,
    reportedDate: seed.reportedDate,
    reportedAt,
    reportedBy: "Sarah Jenkins",
    assignedAt: isAssignedOrLater ? `${seed.reportedDate}, 11:15 AM` : undefined,
    assignedBy: isAssignedOrLater ? "Sarah Jenkins" : undefined,
    workStartedAt: isInProgressOrLater ? `${seed.reportedDate}, 02:00 PM` : undefined,
    workStartedBy: isInProgressOrLater ? getAssigneeDisplayName(seed.assignee) : undefined,
    workCompleted,
    workCompletedAt: workCompleted ? `${seed.reportedDate}, 04:30 PM` : undefined,
    workCompletedBy: workCompleted ? getAssigneeDisplayName(seed.assignee) : undefined,
    invoiceRequired,
    invoiceSubmitted,
    invoice,
    finalCompletedAt:
      seed.status === "Completed" ? `${seed.reportedDate}, 05:45 PM` : undefined,
    finalCompletedBy: seed.status === "Completed" ? "Sarah Jenkins" : undefined,
    beforePhotos,
    afterPhotos,
    activityHistory,
  };
}

export const INITIAL_MAINTENANCE_JOBS: MaintenanceJobRecord[] = [
  buildJobSeed({
    ticketNum: 128,
    propertyIdx: 0,
    unitName: "Unit 3",
    issueTitle: "Leaking Bathroom Tap",
    issueDescription:
      "The bathroom tap is constantly dripping and needs inspection and repair.",
    priority: "Emergency",
    source: "Tenant Portal",
    status: "New / Reported",
    paymentResponsibility: "Landlord Deduction",
    estimatedCost: 150,
    assignee: null,
    reportedDate: "01 Dec 2026",
    reportedTime: "10:24 AM",
    invoiceRequired: true,
    hasBeforePhotos: true,
    hasAfterPhotos: false,
  }),
  buildJobSeed({
    ticketNum: 127,
    propertyIdx: 1,
    unitName: "Unit 2",
    issueTitle: "Heating Not Working",
    issueDescription:
      "Radiators in living room and bedroom remain cold despite boiler showing pressure.",
    priority: "Urgent",
    source: "Tenant Portal",
    status: "Assigned",
    paymentResponsibility: "Landlord Deduction",
    estimatedCost: 220,
    assignee: byStaff("staff-john-miller"),
    reportedDate: "01 Dec 2026",
    reportedTime: "09:10 AM",
    invoiceRequired: false,
    hasAfterPhotos: false,
  }),
  buildJobSeed({
    ticketNum: 126,
    propertyIdx: 2,
    unitName: "Unit 1",
    issueTitle: "Broken Window",
    issueDescription:
      "Cracked double-glazed pane in front bedroom window creating draft and security concern.",
    priority: "Urgent",
    source: "Inspection",
    status: "In Progress",
    paymentResponsibility: "Tenant",
    estimatedCost: 280,
    assignee: byContractor("con-city-glazing"),
    reportedDate: "30 Nov 2026",
    reportedTime: "02:45 PM",
    invoiceRequired: true,
    hasAfterPhotos: false,
  }),
  buildJobSeed({
    ticketNum: 125,
    propertyIdx: 3,
    unitName: "Unit 4",
    issueTitle: "Electrical Fault",
    issueDescription:
      "Kitchen socket ring trips RCD whenever kettle and toaster operate simultaneously.",
    priority: "Routine",
    source: "Staff",
    status: "Awaiting Invoice",
    paymentResponsibility: "Agency",
    estimatedCost: 195,
    assignee: byContractor("con-ek-electrical"),
    reportedDate: "29 Nov 2026",
    reportedTime: "11:30 AM",
    invoiceRequired: true,
    hasAfterPhotos: true,
  }),
  buildJobSeed({
    ticketNum: 124,
    propertyIdx: 4,
    unitName: "Unit 1",
    issueTitle: "General Maintenance",
    issueDescription:
      "Reseal shower tray perimeter and tighten loose hallway door handle.",
    priority: "Routine",
    source: "Inspection",
    status: "Completed",
    paymentResponsibility: "Agency",
    estimatedCost: 120,
    assignee: byStaff("staff-inhouse-team"),
    reportedDate: "28 Nov 2026",
    reportedTime: "09:00 AM",
    invoiceRequired: false,
    hasAfterPhotos: true,
  }),
  buildJobSeed({
    ticketNum: 123,
    propertyIdx: 5,
    unitName: "Unit 2",
    issueTitle: "Boiler Pressure Drop",
    issueDescription:
      "Combi boiler loses pressure every 48 hours and locks out with F1 error code.",
    priority: "Emergency",
    source: "Tenant Portal",
    status: "Completed",
    paymentResponsibility: "Landlord Deduction",
    estimatedCost: 240,
    assignee: byContractor("con-apex-heating"),
    reportedDate: "27 Nov 2026",
    invoiceRequired: true,
    invoiceAmount: 210,
    invoiceNumber: "APX-8821",
  }),
  buildJobSeed({
    ticketNum: 122,
    propertyIdx: 0,
    unitName: "Unit 1",
    issueTitle: "Kitchen Sink Blockage",
    issueDescription: "Slow drainage under kitchen sink trap causing odour.",
    priority: "Urgent",
    source: "Tenant Portal",
    status: "Awaiting Invoice",
    paymentResponsibility: "Tenant",
    estimatedCost: 110,
    assignee: byContractor("con-abc-plumbing"),
    reportedDate: "26 Nov 2026",
    invoiceRequired: true,
  }),
  buildJobSeed({
    ticketNum: 121,
    propertyIdx: 1,
    unitName: "Unit 1",
    issueTitle: "Damp Patch Ceiling",
    issueDescription: "Water stain appearing near bathroom extractor fan housing.",
    priority: "Urgent",
    source: "Inspection",
    status: "In Progress",
    paymentResponsibility: "Landlord Deduction",
    estimatedCost: 340,
    assignee: byContractor("con-shield-roofing"),
    reportedDate: "25 Nov 2026",
    invoiceRequired: true,
  }),
  buildJobSeed({
    ticketNum: 120,
    propertyIdx: 3,
    unitName: "Unit 2",
    issueTitle: "Extractor Fan Replacement",
    issueDescription: "Bathroom extractor fan motor noisy and failing to clear steam.",
    priority: "Routine",
    source: "Staff",
    status: "Completed",
    paymentResponsibility: "Landlord Deduction",
    estimatedCost: 160,
    assignee: byContractor("con-ek-electrical"),
    reportedDate: "24 Nov 2026",
    invoiceRequired: true,
    invoiceAmount: 185,
    invoiceNumber: "EKE-4410",
  }),
  buildJobSeed({
    ticketNum: 119,
    propertyIdx: 4,
    unitName: "Unit 2",
    issueTitle: "Front Door Lock Jamming",
    issueDescription: "Cylinder lock sticking when locking from outside.",
    priority: "Emergency",
    source: "Tenant Portal",
    status: "Assigned",
    paymentResponsibility: "Agency",
    estimatedCost: 140,
    assignee: byStaff("staff-dan-cooper"),
    reportedDate: "23 Nov 2026",
    invoiceRequired: false,
  }),
  buildJobSeed({
    ticketNum: 118,
    propertyIdx: 2,
    unitName: "Unit 2",
    issueTitle: "Gutter Cleaning & Repair",
    issueDescription: "Overflowing rear gutter bracket loose after heavy rain.",
    priority: "Routine",
    source: "Inspection",
    status: "New / Reported",
    paymentResponsibility: "Landlord Deduction",
    estimatedCost: 175,
    assignee: null,
    reportedDate: "22 Nov 2026",
  }),
  buildJobSeed({
    ticketNum: 117,
    propertyIdx: 5,
    unitName: "Unit 1",
    issueTitle: "Smoke Alarm Beeping",
    issueDescription: "Hallway mains-wired smoke alarm chirping intermittently.",
    priority: "Urgent",
    source: "Tenant Portal",
    status: "Completed",
    paymentResponsibility: "Agency",
    estimatedCost: 85,
    assignee: byContractor("con-ek-electrical"),
    reportedDate: "21 Nov 2026",
    invoiceRequired: true,
    invoiceAmount: 85,
    invoiceNumber: "EKE-4399",
  }),
  buildJobSeed({
    ticketNum: 116,
    propertyIdx: 3,
    unitName: "Unit 1",
    issueTitle: "Communal Light Bulb & Fitting",
    issueDescription: "Second-floor hallway bulkhead LED flickering.",
    priority: "Routine",
    source: "Staff",
    status: "Assigned",
    paymentResponsibility: "Agency",
    estimatedCost: 65,
    assignee: byStaff("staff-samira-ali"),
    reportedDate: "20 Nov 2026",
    invoiceRequired: false,
  }),
  buildJobSeed({
    ticketNum: 115,
    propertyIdx: 0,
    unitName: "Unit 2",
    issueTitle: "Toilet Cistern Overflow",
    issueDescription: "Float valve continuously running into WC pan.",
    priority: "Urgent",
    source: "Tenant Portal",
    status: "Awaiting Invoice",
    paymentResponsibility: "Landlord Deduction",
    estimatedCost: 130,
    assignee: byContractor("con-abc-plumbing"),
    reportedDate: "19 Nov 2026",
    invoiceRequired: true,
  }),
  buildJobSeed({
    ticketNum: 114,
    propertyIdx: 1,
    unitName: "Unit 3",
    issueTitle: "Window Seal Condensation",
    issueDescription: "Mist forming inside bedroom double-glazed unit.",
    priority: "Routine",
    source: "Inspection",
    status: "New / Reported",
    paymentResponsibility: "Landlord Deduction",
    estimatedCost: 260,
    assignee: null,
    reportedDate: "18 Nov 2026",
  }),
];
