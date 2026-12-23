"use client";

import React, { useMemo, useState } from "react";
import { Calculator, Calendar, Check, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CALENDAR_MONTH_NAMES,
  calculateCalendarRentDue,
  formatDailyRateWithUnit,
  formatRentGbp,
  type RentRateUnit,
} from "@/features/properties/lib/daily-rent-calculator";
import { cn, formatDate } from "@/lib/utils";
import type { RentableProperty } from "@/types/property-architecture";

interface RentCalculatorCardProps {
  property: RentableProperty;
  canEdit: boolean;
  onSaveRateAndStartDate: (patch: {
    targetRent: number;
    rentRateUnit: RentRateUnit;
    rentStartDate: string;
  }) => Promise<void>;
}

const BILLING_YEARS = [2025, 2026, 2027, 2028, 2029, 2030] as const;

function getInitialBillingMonthYear(startDateIso?: string | null): {
  year: number;
  month: number;
} {
  if (startDateIso) {
    const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(startDateIso);
    if (m) {
      return { year: Number(m[1]), month: Number(m[2]) };
    }
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export function RentCalculatorCard({
  property,
  canEdit,
  onSaveRateAndStartDate,
}: RentCalculatorCardProps) {
  const savedRate = property.targetRent != null ? String(property.targetRent) : "";
  const savedUnit: RentRateUnit = property.rentRateUnit ?? "day";
  const savedStartDate = property.rentStartDate ?? "";

  // Draft overrides keyed by property.id so reopening/switching properties always shows saved values
  const [draftKey, setDraftKey] = useState(
    `${property.id}|${savedRate}|${savedUnit}|${savedStartDate}`
  );
  const currentKey = `${property.id}|${savedRate}|${savedUnit}|${savedStartDate}`;

  const initialPeriod = getInitialBillingMonthYear(savedStartDate);
  const [rateInput, setRateInput] = useState(savedRate);
  const [rateUnit, setRateUnit] = useState<RentRateUnit>(savedUnit);
  const [startDate, setStartDate] = useState(savedStartDate);
  const [billingMonth, setBillingMonth] = useState(initialPeriod.month);
  const [billingYear, setBillingYear] = useState(initialPeriod.year);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Sync draft state when saved property values change externally (e.g. via Edit Property modal)
  if (draftKey !== currentKey) {
    setDraftKey(currentKey);
    setRateInput(savedRate);
    setRateUnit(savedUnit);
    setStartDate(savedStartDate);
    const syncedPeriod = getInitialBillingMonthYear(savedStartDate);
    setBillingMonth(syncedPeriod.month);
    setBillingYear(syncedPeriod.year);
    setError(null);
  }

  const parsedRate = useMemo(() => {
    if (!rateInput.trim()) return null;
    const n = Number(rateInput);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }, [rateInput]);

  const calculation = useMemo(() => {
    if (parsedRate === null || !startDate.trim()) return null;
    return calculateCalendarRentDue({
      rate: parsedRate,
      rateUnit,
      startDateIso: startDate,
      billingYear,
      billingMonth,
    });
  }, [parsedRate, rateUnit, startDate, billingYear, billingMonth]);

  const hasUnsavedChanges =
    rateInput !== savedRate || rateUnit !== savedUnit || startDate !== savedStartDate;

  const handleStartDateChange = (nextDate: string) => {
    setStartDate(nextDate);
    if (error) setError(null);
    const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(nextDate);
    if (m) {
      const y = Number(m[1]);
      const mo = Number(m[2]);
      if (y >= 2025 && y <= 2030) {
        setBillingYear(y);
        setBillingMonth(mo);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || isSaving) return;
    setError(null);

    if (parsedRate === null || parsedRate <= 0) {
      setError("Enter a valid positive Daily / Nightly Rate.");
      return;
    }
    if (!startDate.trim()) {
      setError("Start Date is required to calculate and save rent.");
      return;
    }

    setIsSaving(true);
    try {
      await onSaveRateAndStartDate({
        targetRent: parsedRate,
        rentRateUnit: rateUnit,
        rentStartDate: startDate,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const unitPlural = rateUnit === "night" ? "Nights" : "Days";
  const unitPluralLower = rateUnit === "night" ? "nights" : "days";

  return (
    <Card
      aria-labelledby="rent-calculator-heading"
      className="border-[#E5E7EB] bg-white p-5 shadow-xs"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F5F1E9] px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#102541]">
          <Calculator className="h-4 w-4 text-[#B8955C]" aria-hidden="true" />
          <h3 id="rent-calculator-heading">Rent Calculator</h3>
        </div>
        <span className="text-[11px] font-medium text-[#5C5346]">
          Actual calendar days (28 / 29 / 30 / 31) · Inclusive of Start Date
        </span>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
          {/* Daily / Nightly Rate + Unit */}
          <div className="space-y-1.5 md:col-span-4">
            <Label htmlFor="rc-rate" className="text-xs font-semibold text-[#252B35]">
              Daily / Nightly Rate (£) <span className="text-red-600">*</span>
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="rc-rate"
                type="number"
                step="0.01"
                min={0}
                placeholder="e.g. 1250 or 85"
                value={rateInput}
                onChange={(e) => {
                  setRateInput(e.target.value);
                  if (error) setError(null);
                }}
                className="h-10"
              />
              <div
                role="group"
                aria-label="Rate unit"
                className="inline-flex h-10 shrink-0 items-center rounded-lg border border-[#DCD6CC] bg-[#FAF8F4] p-0.5"
              >
                {(["day", "night"] as const).map((u) => {
                  const active = rateUnit === u;
                  return (
                    <button
                      key={u}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRateUnit(u)}
                      className={cn(
                        "h-full rounded-md px-2.5 text-xs font-semibold transition-colors cursor-pointer",
                        active
                          ? "bg-[#102541] text-white"
                          : "text-[#4B5563] hover:text-[#102541]"
                      )}
                    >
                      /{u}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Start Date */}
          <div className="space-y-1.5 md:col-span-3">
            <Label htmlFor="rc-start-date" className="text-xs font-semibold text-[#252B35]">
              Start Date <span className="text-red-600">*</span>
            </Label>
            <Input
              id="rc-start-date"
              type="date"
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="h-10"
            />
          </div>

          {/* Billing Period (Month + Year) */}
          <div className="space-y-1.5 md:col-span-3">
            <Label htmlFor="rc-billing-month" className="text-xs font-semibold text-[#252B35]">
              Billing Period
            </Label>
            <div className="grid grid-cols-5 gap-2">
              <select
                id="rc-billing-month"
                aria-label="Billing period month"
                value={billingMonth}
                onChange={(e) => setBillingMonth(Number(e.target.value))}
                className="col-span-3 flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-2.5 text-sm text-[#252B35]"
              >
                {CALENDAR_MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
              <select
                id="rc-billing-year"
                aria-label="Billing period year"
                value={billingYear}
                onChange={(e) => setBillingYear(Number(e.target.value))}
                className="col-span-2 flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-2 text-sm text-[#252B35]"
              >
                {BILLING_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Save Rate & Start Date */}
          <div className="md:col-span-2">
            {canEdit && (
              <Button
                type="submit"
                disabled={isSaving}
                className="h-10 w-full bg-[#102541] text-xs font-semibold text-white hover:bg-[#19355B]"
              >
                {hasUnsavedChanges ? (
                  <Save className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
                ) : (
                  <Check className="h-3.5 w-3.5 text-[#BBF7D0]" aria-hidden="true" />
                )}
                {isSaving ? "Saving..." : hasUnsavedChanges ? "Save Rate" : "Saved"}
              </Button>
            )}
          </div>
        </div>

        {/* Live Calculated Rent Due Breakdown (kept separate from Daily/Nightly Rate) */}
        {calculation ? (
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E0D8] bg-[#FAF8F4] p-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <p className="text-[11px] font-medium text-[#6B7280]">Daily / Nightly Rate</p>
              <p className="mt-1 text-sm font-bold text-[#102541] tabular-nums">
                {formatDailyRateWithUnit(calculation.rate, calculation.rateUnit)}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium text-[#6B7280]">Start Date</p>
              <p className="mt-1 text-sm font-semibold text-[#252B35]">
                {formatDate(calculation.startDateIso)}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium text-[#6B7280]">Billing Period</p>
              <p className="mt-1 text-sm font-semibold text-[#252B35]">
                {calculation.billingPeriodLabel}
              </p>
              <p className="text-[11px] text-[#6B7280]">
                {calculation.totalDaysInMonth} calendar days
                {calculation.isLeapFebruary ? " (Leap Year)" : ""}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium text-[#6B7280]">
                Chargeable {unitPlural}
              </p>
              <p className="mt-1 text-sm font-bold text-[#102541] tabular-nums">
                {calculation.chargeableDays}
                {calculation.isPartialPeriod && (
                  <span className="ml-1.5 inline-flex items-center rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309]">
                    Part-period
                  </span>
                )}
              </p>
              {calculation.effectiveFromIso && calculation.effectiveToIso ? (
                <p className="text-[11px] text-[#6B7280]">
                  {formatDate(calculation.effectiveFromIso)} –{" "}
                  {formatDate(calculation.effectiveToIso)}
                </p>
              ) : (
                <p className="text-[11px] text-[#B45309]">Before Start Date</p>
              )}
            </div>

            <div className="rounded-lg border border-[#B8955C]/45 bg-white px-3.5 py-2.5 sm:col-span-2 lg:col-span-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8E6F3E]">
                Rent Due
              </p>
              <p
                data-testid="rent-calculator-rent-due"
                className="mt-0.5 text-lg font-extrabold text-[#102541] tabular-nums"
              >
                {formatRentGbp(calculation.rentDue)}
              </p>
              <p className="text-[10px] text-[#6B7280]">
                {formatDailyRateWithUnit(calculation.rate, calculation.rateUnit)} ×{" "}
                {calculation.chargeableDays} {unitPluralLower}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-lg border border-dashed border-[#DCD6CC] bg-[#FAF8F4] px-4 py-3 text-xs text-[#6B7280]">
            <Calendar className="h-4 w-4 text-[#B8955C]" aria-hidden="true" />
            <span>
              Enter a <strong>Daily / Nightly Rate</strong> and select a{" "}
              <strong>Start Date</strong> to calculate calendar-accurate Rent Due.
            </span>
          </div>
        )}
      </form>
    </Card>
  );
}
