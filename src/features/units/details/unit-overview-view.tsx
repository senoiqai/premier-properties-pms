"use client";

import React from "react";
import { Calendar, CheckCheck, Coins, Layers } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useUnitDetails } from "@/features/units/context/unit-details-context";
import { formatCurrency, formatDate } from "@/lib/utils";

export function UnitOverviewView() {
  const { unit, tenancy } = useUnitDetails();

  const summaryCards = [
    {
      label: "Target Rent",
      value: formatCurrency(unit.targetRent),
      icon: <Layers className="h-7 w-7 text-[#111111]" strokeWidth={1.7} aria-hidden="true" />,
    },
    {
      label: "Current Rent Achieved",
      value: unit.currentRent !== null ? formatCurrency(unit.currentRent) : "–",
      icon: <Coins className="h-7 w-7 text-[#111111]" strokeWidth={1.7} aria-hidden="true" />,
    },
    {
      label: "Void Days",
      value: unit.voidDays !== null ? `${unit.voidDays} days` : "–",
      icon: <Calendar className="h-7 w-7 text-[#111111]" strokeWidth={1.7} aria-hidden="true" />,
    },
    {
      label: "Occupancy Status",
      value: unit.status,
      icon: <CheckCheck className="h-7 w-7 text-[#111111]" strokeWidth={1.7} aria-hidden="true" />,
    },
  ];

  return (
    <div className="space-y-5">
      {/* 4 KPI Summary Cards matching Unit Details Overview screenshot */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => (
          <Card
            key={card.label}
            className="flex items-center justify-center gap-4 px-5 py-5"
          >
            <span className="shrink-0">{card.icon}</span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#2F2F2F]">{card.label}</p>
              <p className="mt-0.5 text-base font-bold text-[#111111]">{card.value}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Two side-by-side white cards: Unit Information | Current Tenancy */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <h2 className="mb-3 text-lg font-bold text-[#111111]">Unit Information</h2>
          <dl className="divide-y divide-[#EFECE6] text-sm">
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Unit / Room Number</dt>
              <dd className="text-right text-[#4B5563]">{unit.unitNumber}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Parent Property</dt>
              <dd className="text-right text-[#4B5563]">{unit.parentPropertyFull}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Floor / Room Type</dt>
              <dd className="text-right text-[#4B5563]">{unit.floorRoomType}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Target Rent</dt>
              <dd className="text-right text-[#4B5563]">{formatCurrency(unit.targetRent)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Current Rent Achieved</dt>
              <dd className="text-right text-[#4B5563]">
                {unit.currentRent !== null ? formatCurrency(unit.currentRent) : "–"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Status</dt>
              <dd className="text-right text-[#4B5563]">{unit.status}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Notes</dt>
              <dd className="text-right text-[#4B5563]">{unit.notes || "–"}</dd>
            </div>
          </dl>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="mb-3 text-lg font-bold text-[#111111]">Current Tenancy</h2>
          <dl className="divide-y divide-[#EFECE6] text-sm">
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Tenant / Placement</dt>
              <dd className="text-right text-[#4B5563]">{tenancy.tenantName}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Tenancy Type</dt>
              <dd className="text-right text-[#4B5563]">{tenancy.tenancyType}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Tenancy Start Date</dt>
              <dd className="text-right text-[#4B5563]">{formatDate(tenancy.startDate)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Tenancy End Date</dt>
              <dd className="text-right text-[#4B5563]">{formatDate(tenancy.endDate)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Rent Amount</dt>
              <dd className="text-right text-[#4B5563]">
                {formatCurrency(tenancy.rentAmount)} / month
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Payment Frequency</dt>
              <dd className="text-right text-[#4B5563]">{tenancy.paymentFrequency}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="font-medium text-[#111111]">Deposit</dt>
              <dd className="text-right text-[#4B5563]">{formatCurrency(tenancy.deposit)}</dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
