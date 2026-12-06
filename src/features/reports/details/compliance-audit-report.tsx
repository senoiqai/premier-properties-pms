"use client";

import React, { useMemo } from "react";
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Shield } from "lucide-react";
import { EmptyState } from "@/components/shared/state-views";
import { ReportKpiCard } from "@/features/reports/details/report-detail-shell";
import {
  COMPLIANCE_AUDIT_ROWS,
  formatPct,
  formatUkDate,
  getComplianceStatusFromDate,
  type ReportFilterState,
} from "@/features/reports/data/reports-module-data";

export function ComplianceAuditReport({ filter }: { filter: ReportFilterState }) {
  const rows = useMemo(
    () =>
      COMPLIANCE_AUDIT_ROWS.filter((r) =>
        filter.branch === "All Branches" ? true : r.branch === filter.branch
      ),
    [filter.branch]
  );

  const summary = useMemo(() => {
    let valid = 0;
    let expiringSoon = 0;
    let expired = 0;
    for (const r of rows) {
      const status = getComplianceStatusFromDate(r.expiryDate);
      if (status === "Valid") valid += 1;
      else if (status === "Expiring Soon") expiringSoon += 1;
      else expired += 1;
    }
    return { valid, expiringSoon, expired, total: rows.length };
  }, [rows]);

  const pieData = [
    { name: "Valid", value: summary.valid, color: "#16A34A" },
    { name: "Expiring Soon", value: summary.expiringSoon, color: "#D97706" },
    { name: "Expired", value: summary.expired, color: "#DC2626" },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ReportKpiCard
          label="Valid Certificates"
          value={String(summary.valid)}
          tone="success"
        />
        <ReportKpiCard
          label="Expiring Soon"
          value={String(summary.expiringSoon)}
          tone="warning"
        />
        <ReportKpiCard
          label="Expired Certificates"
          value={String(summary.expired)}
          tone="danger"
        />
        <ReportKpiCard
          label="Compliance Rate"
          value={formatPct(summary.valid, summary.total)}
          sublabel={`${summary.valid} of ${summary.total} valid`}
        />
      </div>

      {/* Distribution Chart */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xs">
        <h2 className="mb-4 text-base font-bold text-[#252B35]">
          Compliance Status Distribution
        </h2>
        {pieData.length === 0 ? (
          <EmptyState
            icon={<Shield className="h-6 w-6" />}
            title="No compliance certificates found"
            description="Select another branch to inspect compliance records."
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Compliance Records Table */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xs space-y-4">
        <h2 className="text-base font-bold text-[#252B35]">
          Compliance Records Table ({rows.length})
        </h2>
        {rows.length === 0 ? (
          <EmptyState
            icon={<Shield className="h-6 w-6" />}
            title="No compliance records match your filters"
            description="Try switching to All Branches."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6] text-[#252B35]">
                  <th className="px-4 py-3 font-semibold">Record Code</th>
                  <th className="px-4 py-3 font-semibold">Certificate Type</th>
                  <th className="px-4 py-3 font-semibold">Property / Unit</th>
                  <th className="px-4 py-3 font-semibold">Branch</th>
                  <th className="px-4 py-3 font-semibold">Related Party</th>
                  <th className="px-4 py-3 text-center font-semibold">Issue Date</th>
                  <th className="px-4 py-3 text-center font-semibold">Expiry Date</th>
                  <th className="px-4 py-3 text-center font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {rows.map((row) => {
                  const status = getComplianceStatusFromDate(row.expiryDate);
                  return (
                    <tr key={row.id} className="hover:bg-[#FAF8F4]">
                      <td className="px-4 py-3.5 font-semibold text-[#102541]">
                        {row.recordCode}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#252B35]">
                        {row.certificateType}
                      </td>
                      <td className="px-4 py-3.5 text-[#252B35]">
                        {row.propertyName} – {row.unitName}
                      </td>
                      <td className="px-4 py-3.5 text-[#667085]">{row.branch}</td>
                      <td className="px-4 py-3.5 text-[#252B35]">{row.relatedParty}</td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap text-[#667085]">
                        {formatUkDate(row.issueDate)}
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap text-[#252B35]">
                        {formatUkDate(row.expiryDate)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={
                            status === "Valid"
                              ? "rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-xs font-semibold text-[#16A34A]"
                              : status === "Expiring Soon"
                                ? "rounded-full bg-[#D97706]/10 px-2.5 py-0.5 text-xs font-semibold text-[#D97706]"
                                : "rounded-full bg-[#DC2626]/10 px-2.5 py-0.5 text-xs font-semibold text-[#DC2626]"
                          }
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
