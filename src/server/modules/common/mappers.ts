import { Decimal } from "@prisma/client/runtime/library";

export function toNumber(val: Decimal | number | string | null | undefined): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === "number") return val;
  if (typeof val === "string") return Number(val) || 0;
  return Number(val.toString());
}

export function toNullableNumber(
  val: Decimal | number | string | null | undefined
): number | null {
  if (val === null || val === undefined) return null;
  return toNumber(val);
}

export function formatDateOnly(val: Date | string | null | undefined): string {
  if (!val) return "";
  if (typeof val === "string") return val.slice(0, 10);
  return val.toISOString().slice(0, 10);
}

export function formatNullableDateOnly(
  val: Date | string | null | undefined
): string | null {
  if (!val) return null;
  return formatDateOnly(val);
}

export function computeInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
