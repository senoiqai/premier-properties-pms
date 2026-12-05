export type CertificateStatus = "Valid" | "Expiring Soon" | "Expired";

export interface PropertyCertificateRecord {
  id: string;
  certificateType: string;
  issueDate: string; // ISO YYYY-MM-DD
  expiryDate: string; // ISO YYYY-MM-DD
  status: CertificateStatus;
  fileName: string;
  fileSize: string;
  notes?: string;
}

export const CERTIFICATE_TYPES = [
  "Gas Safety Certificate",
  "Electrical Safety Certificate",
  "Fire Safety Certificate",
  "Energy Performance Certificate",
  "HMO Licence",
  "Legionella Risk Assessment",
];

/**
 * Computes certificate compliance status from an expiry date relative to today.
 */
export function computeCertificateStatus(expiryDateIso: string): CertificateStatus {
  const expiry = new Date(expiryDateIso);
  if (Number.isNaN(expiry.getTime())) return "Valid";
  const now = new Date();
  const diffDays = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return "Expired";
  if (diffDays <= 90) return "Expiring Soon";
  return "Valid";
}

export function getInitialPropertyCertificates(propertyId: string): PropertyCertificateRecord[] {
  if (propertyId === "prop-001") {
    return [
      {
        id: "pcert-01",
        certificateType: "Gas Safety Certificate",
        issueDate: "2026-04-01",
        expiryDate: "2027-03-31",
        status: "Valid",
        fileName: "Gas Safety Certificate (CP12).pdf",
        fileSize: "1.1 MB",
        notes: "Annual CP12 boiler & flue safety inspection passed.",
      },
      {
        id: "pcert-02",
        certificateType: "Electrical Safety Certificate",
        issueDate: "2024-06-15",
        expiryDate: "2027-01-09",
        status: "Valid",
        fileName: "Electrical Safety Certificate (EICR).pdf",
        fileSize: "1.8 MB",
        notes: "EICR satisfactory — no C1/C2 observations.",
      },
      {
        id: "pcert-03",
        certificateType: "Fire Safety Certificate",
        issueDate: "2026-03-01",
        expiryDate: "2027-02-28",
        status: "Expiring Soon",
        fileName: "Fire Safety Certificate.pdf",
        fileSize: "940 KB",
        notes: "Schedule annual fire alarm & emergency lighting renewal.",
      },
      {
        id: "pcert-04",
        certificateType: "Energy Performance Certificate",
        issueDate: "2026-01-10",
        expiryDate: "2027-01-09",
        status: "Valid",
        fileName: "Energy Performance Certificate (EPC).pdf",
        fileSize: "620 KB",
        notes: "EPC Band C verified.",
      },
    ];
  }

  return [
    {
      id: `pcert-${propertyId}-1`,
      certificateType: "Gas Safety Certificate",
      issueDate: "2026-04-01",
      expiryDate: "2027-03-31",
      status: "Valid",
      fileName: "Gas Safety Certificate (CP12).pdf",
      fileSize: "1.1 MB",
    },
  ];
}
