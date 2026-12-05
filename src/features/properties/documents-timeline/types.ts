export type PropertyDocumentType =
  | "Tenancy Agreement"
  | "Landlord Contract"
  | "Compliance"
  | "Property Media";

export interface PropertyDocumentItem {
  id: string;
  name: string;
  documentType: PropertyDocumentType;
  uploadedBy: string;
  uploadedOn: string; // ISO YYYY-MM-DD
  fileSize: string;
}

export type TimelineIconKind =
  | "inspection"
  | "document"
  | "contract"
  | "compliance"
  | "media";

export interface PropertyTimelineEvent {
  id: string;
  timestamp: string; // e.g. "25 Nov 2026, 14:20"
  sortKey: number; // epoch ms for newest-first ordering
  title: string;
  description: string;
  icon: TimelineIconKind;
}

export const DOCUMENT_TYPE_OPTIONS: PropertyDocumentType[] = [
  "Tenancy Agreement",
  "Landlord Contract",
  "Compliance",
  "Property Media",
];

export const UPLOADED_BY_OPTIONS = ["John Smith", "Sarah Jones", "Mike Brown"];

export function getInitialDocumentsAndTimeline(propertyId: string): {
  documents: PropertyDocumentItem[];
  timeline: PropertyTimelineEvent[];
} {
  const documents: PropertyDocumentItem[] = [
    {
      id: `pdoc-${propertyId}-1`,
      name: "Tenancy Agreement – Unit 1.pdf",
      documentType: "Tenancy Agreement",
      uploadedBy: "John Smith",
      uploadedOn: "2026-11-15",
      fileSize: "1.4 MB",
    },
    {
      id: `pdoc-${propertyId}-2`,
      name: "Landlord Contract.pdf",
      documentType: "Landlord Contract",
      uploadedBy: "John Smith",
      uploadedOn: "2026-11-10",
      fileSize: "1.2 MB",
    },
    {
      id: `pdoc-${propertyId}-3`,
      name: "Gas Safety Certificate (CP12).pdf",
      documentType: "Compliance",
      uploadedBy: "Sarah Jones",
      uploadedOn: "2026-11-01",
      fileSize: "980 KB",
    },
    {
      id: `pdoc-${propertyId}-4`,
      name: "Electrical Safety Certificate (EICR).pdf",
      documentType: "Compliance",
      uploadedBy: "Sarah Jones",
      uploadedOn: "2026-11-01",
      fileSize: "1.8 MB",
    },
    {
      id: `pdoc-${propertyId}-5`,
      name: "Property Photos.jpg",
      documentType: "Property Media",
      uploadedBy: "Mike Brown",
      uploadedOn: "2026-10-28",
      fileSize: "3.2 MB",
    },
  ];

  const timeline: PropertyTimelineEvent[] = [
    {
      id: `ptl-${propertyId}-1`,
      timestamp: "25 Nov 2026, 14:20",
      sortKey: new Date("2026-11-25T14:20:00").getTime(),
      title: "Inspection Logged",
      description: "New property inspection added by Mike Brown.",
      icon: "inspection",
    },
    {
      id: `ptl-${propertyId}-2`,
      timestamp: "15 Nov 2026, 11:05",
      sortKey: new Date("2026-11-15T11:05:00").getTime(),
      title: "Tenancy Agreement Uploaded",
      description: "Tenancy Agreement – Unit 1.pdf uploaded by John Smith.",
      icon: "document",
    },
    {
      id: `ptl-${propertyId}-3`,
      timestamp: "10 Nov 2026, 16:30",
      sortKey: new Date("2026-11-10T16:30:01").getTime(),
      title: "Landlord Contract Added",
      description: "Landlord Contract.pdf uploaded by John Smith.",
      icon: "contract",
    },
    {
      id: `ptl-${propertyId}-4`,
      timestamp: "10 Nov 2026, 16:30",
      sortKey: new Date("2026-11-10T16:30:00").getTime(),
      title: "Compliance Certificate Uploaded",
      description: "Gas Safety Certificate (CP12).pdf uploaded by Sarah Jones.",
      icon: "compliance",
    },
    {
      id: `ptl-${propertyId}-5`,
      timestamp: "28 Oct 2026, 17:40",
      sortKey: new Date("2026-10-28T17:40:00").getTime(),
      title: "Property Photos Added",
      description: "Property photos uploaded by Mike Brown.",
      icon: "media",
    },
  ];

  return { documents, timeline };
}
