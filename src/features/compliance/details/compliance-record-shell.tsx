"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { ComplianceStatusBadge } from "@/features/compliance/components/compliance-status-badge";
import { useComplianceStore } from "@/features/compliance/context/compliance-store-context";
import { computeExpiryStatus } from "@/features/compliance/data/compliance-module-data";
import { cn } from "@/lib/utils";

export function ComplianceRecordShell({ recordId }: { recordId: string }) {
  const pathname = usePathname();
  const { getRecordById } = useComplianceStore();
  const record = getRecordById(recordId);

  // Replace route renders its own dedicated Upload / Replace Certificate layout
  if (pathname.endsWith("/replace") || !record) {
    return null;
  }

  const baseHref = `/compliance/${record.id}`;
  const tabs = [
    { label: "Overview", href: baseHref, exact: true },
    { label: "Documents", href: `${baseHref}/documents`, exact: false },
    { label: "Renewals History", href: `${baseHref}/history`, exact: false },
    { label: "Reminders", href: `${baseHref}/reminders`, exact: false },
  ];

  const status = computeExpiryStatus(record.expiryDate);

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
        <Link
          href="/compliance"
          className="inline-flex items-center gap-1 text-[#666666] transition-colors hover:text-[#0D203B]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Compliance &amp; Renewals
        </Link>
        <span className="text-[#9CA3AF]">/</span>
        <span className="font-semibold text-[#222222]">Compliance Record Details</span>
      </nav>

      {/* Record Title & Status */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[#222222]">
            {record.certificateType}
          </h1>
          <p className="mt-0.5 text-sm text-[#666666]">
            {record.propertyName}, {record.unitName} · Branch: {record.branch} ·{" "}
            {record.recordCode}
          </p>
        </div>
        <ComplianceStatusBadge status={status} className="w-fit text-xs px-3 py-1" />
      </div>

      {/* 4 Detail Route Tabs */}
      <nav
        aria-label="Compliance record detail sections"
        className="flex flex-wrap items-center gap-2.5 pt-1"
      >
        {tabs.map((tab) => {
          const isActive = tab.exact
            ? pathname === tab.href || pathname === `/compliance/${recordId}`
            : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.label}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "rounded-md border px-4 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "border-[#0D203B] bg-[#0D203B] text-white shadow-xs"
                  : "border-[#94A3B8]/60 bg-white text-[#222222] hover:bg-[#FAF8F4]"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
