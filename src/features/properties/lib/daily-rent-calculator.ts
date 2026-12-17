export type RentRateUnit = "day" | "night";

export interface RentCalculationResult {
  rate: number;
  rateUnit: RentRateUnit;
  startDateIso: string;
  billingYear: number;
  billingMonth: number; // 1..12
  billingPeriodLabel: string;
  totalDaysInMonth: number;
  isLeapFebruary: boolean;
  chargeableDays: number;
  isPartialPeriod: boolean;
  isBeforeStartDate: boolean;
  effectiveFromIso: string | null;
  effectiveToIso: string | null;
  rentDue: number;
}

export const CALENDAR_MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/**
 * Returns the exact number of calendar days in a given year and 1-indexed month (1..12).
 * Handles leap years accurately (e.g. Feb 2027 = 28, Feb 2028 = 29).
 */
export function getDaysInCalendarMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseIsoDateParts(iso: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return null;
  const maxDay = getDaysInCalendarMonth(year, month);
  if (day < 1 || day > maxDay) return null;
  return { year, month, day };
}

/**
 * Calculates Rent Due for a given billing month using actual calendar days:
 *   Rent Due = Daily / Nightly Rate × Number of Chargeable Days or Nights
 *
 * Rules:
 * - Never assumes a 30-day month.
 * - Counts the Start Date inclusively as a chargeable day.
 * - For a tenancy starting partway through the billing period, charges only from Start Date
 *   through the last day of that calendar month.
 * - Subsequent billing periods use their full actual calendar day count (no double counting).
 * - If the entire billing period ends before Start Date, chargeableDays = 0 and rentDue = 0.
 */
export function calculateCalendarRentDue(params: {
  rate: number;
  rateUnit: RentRateUnit;
  startDateIso: string;
  billingYear: number;
  billingMonth: number; // 1..12
}): RentCalculationResult | null {
  const { rate, rateUnit, startDateIso, billingYear, billingMonth } = params;
  if (!Number.isFinite(rate) || rate < 0) return null;
  if (billingMonth < 1 || billingMonth > 12) return null;

  const start = parseIsoDateParts(startDateIso);
  if (!start) return null;

  const totalDaysInMonth = getDaysInCalendarMonth(billingYear, billingMonth);
  const billingPeriodLabel = `${CALENDAR_MONTH_NAMES[billingMonth - 1]} ${billingYear}`;
  const isLeapFebruary = billingMonth === 2 && isLeapYear(billingYear);

  const startMonthKey = start.year * 12 + start.month;
  const billingMonthKey = billingYear * 12 + billingMonth;

  if (startMonthKey > billingMonthKey) {
    return {
      rate,
      rateUnit,
      startDateIso,
      billingYear,
      billingMonth,
      billingPeriodLabel,
      totalDaysInMonth,
      isLeapFebruary,
      chargeableDays: 0,
      isPartialPeriod: false,
      isBeforeStartDate: true,
      effectiveFromIso: null,
      effectiveToIso: null,
      rentDue: 0,
    };
  }

  if (startMonthKey === billingMonthKey) {
    const chargeableDays = totalDaysInMonth - start.day + 1;
    const rentDue = Math.round(rate * chargeableDays * 100) / 100;
    return {
      rate,
      rateUnit,
      startDateIso,
      billingYear,
      billingMonth,
      billingPeriodLabel,
      totalDaysInMonth,
      isLeapFebruary,
      chargeableDays,
      isPartialPeriod: start.day > 1,
      isBeforeStartDate: false,
      effectiveFromIso: `${billingYear}-${pad2(billingMonth)}-${pad2(start.day)}`,
      effectiveToIso: `${billingYear}-${pad2(billingMonth)}-${pad2(totalDaysInMonth)}`,
      rentDue,
    };
  }

  // Subsequent full billing period
  const chargeableDays = totalDaysInMonth;
  const rentDue = Math.round(rate * chargeableDays * 100) / 100;
  return {
    rate,
    rateUnit,
    startDateIso,
    billingYear,
    billingMonth,
    billingPeriodLabel,
    totalDaysInMonth,
    isLeapFebruary,
    chargeableDays,
    isPartialPeriod: false,
    isBeforeStartDate: false,
    effectiveFromIso: `${billingYear}-${pad2(billingMonth)}-01`,
    effectiveToIso: `${billingYear}-${pad2(billingMonth)}-${pad2(totalDaysInMonth)}`,
    rentDue,
  };
}

export function formatRentGbp(amount: number): string {
  const hasPence = Math.round(amount * 100) % 100 !== 0;
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: hasPence ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDailyRateWithUnit(
  rate: number | null | undefined,
  unit: RentRateUnit = "day"
): string {
  if (rate == null || !Number.isFinite(rate)) return "—";
  return `${formatRentGbp(rate)}/${unit}`;
}
