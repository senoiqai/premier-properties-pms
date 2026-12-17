export type TenantInspectionPhotoCategory =
  | "rooms"
  | "alarms"
  | "fire_safety"
  | "fridge_date";

export interface TenantInspectionPhotoCategoryMeta {
  id: TenantInspectionPhotoCategory;
  label: string;
  shortLabel: string;
  instruction: string;
}

export const TENANT_INSPECTION_PHOTO_CATEGORIES: readonly TenantInspectionPhotoCategoryMeta[] = [
  {
    id: "rooms",
    label: "Each Room (at least one photo per room)",
    shortLabel: "Room Photos",
    instruction: "Upload clear photos of each room, with at least one photo per room.",
  },
  {
    id: "alarms",
    label: "Smoke & Carbon Monoxide Alarms",
    shortLabel: "Smoke & CO Alarms",
    instruction: "Upload clear photos of smoke alarms and carbon monoxide alarms on the ceiling.",
  },
  {
    id: "fire_safety",
    label: "Kitchen Fire Door & Red Fire Blanket",
    shortLabel: "Fire Door & Blanket",
    instruction: "Upload clear photos of the kitchen fire door and red fire blanket.",
  },
  {
    id: "fridge_date",
    label: "Expiry Date on Milk Bottle / Drink in Fridge",
    shortLabel: "Fridge Date Verification",
    instruction:
      "Upload a clear photo of the expiry date on a milk bottle or another drink in the fridge to verify the inspection date.",
  },
] as const;

export const PHONE_COUNTRY_CODES: readonly { code: string; label: string }[] = [
  { code: "+44", label: "+44 (UK)" },
  { code: "+353", label: "+353 (IE)" },
  { code: "+1", label: "+1 (US/CA)" },
  { code: "+33", label: "+33 (FR)" },
  { code: "+49", label: "+49 (DE)" },
  { code: "+34", label: "+34 (ES)" },
  { code: "+39", label: "+39 (IT)" },
  { code: "+91", label: "+91 (IN)" },
] as const;

export interface TenantInspectionPhoto {
  id: string;
  category: TenantInspectionPhotoCategory;
  fileName: string;
  fileSize: string;
  dataUrl: string;
  mimeType: string;
}

export type TenantInspectionStatus = "Pending" | "Completed";

export interface TenantInspectionRecord {
  id: string;
  reference: string;
  tenantId: string;
  tenantCode: string;
  tenantName: string;
  tenantEmail: string;
  tenantPhoneCountryCode: string;
  tenantPhone: string;
  propertyId: string;
  propertyAddress: string;
  branchId: string;
  branchName: string;
  inspectionDateTime: string; // YYYY-MM-DDTHH:mm or "" when pending
  submittedAt: string | null; // ISO timestamp or null when pending
  status: TenantInspectionStatus;
  photos: TenantInspectionPhoto[];
  maintenanceNotes: string;
  signatureName: string;
  signatureDataUrl: string | null;
  persistenceMode: "api" | "session_preview";
}

export function getPhotoCategoryMeta(
  category: TenantInspectionPhotoCategory
): TenantInspectionPhotoCategoryMeta {
  return (
    TENANT_INSPECTION_PHOTO_CATEGORIES.find((c) => c.id === category) ??
    TENANT_INSPECTION_PHOTO_CATEGORIES[0]
  );
}

export function formatInspectionDateTimeUk(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const datePart = d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timePart = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
}

export function formatInspectionPhone(countryCode: string, phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return "Not provided";
  if (trimmed.startsWith("+")) return trimmed;
  return `${countryCode} ${trimmed}`.trim();
}

export function formatTenantBranchId(branchName: string): string {
  const lower = branchName.trim().toLowerCase();
  if (lower.includes("woodford") || lower.includes("north")) return "br-north";
  if (lower.includes("aymont") || lower.includes("essex") || lower.includes("barking")) {
    return "br-essex";
  }
  return "br-east";
}

/**
 * Strict physical-address matcher used to link inspections to a property/job
 * without relying on colliding legacy property IDs across modules.
 */
export function matchesPropertyAddressQuery(
  candidateAddress: string,
  propertyName: string,
  postcode?: string | null
): boolean {
  const normCandidate = candidateAddress
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const normStreet = propertyName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!normStreet) return true;
  if (!normCandidate.includes(normStreet)) return false;
  const normPostcode = (postcode ?? "").toLowerCase().replace(/\s+/g, "").trim();
  if (normPostcode) {
    const candidateCompact = normCandidate.replace(/\s+/g, "");
    if (!candidateCompact.includes(normPostcode)) return false;
  }
  return true;
}
