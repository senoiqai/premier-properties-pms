"use client";

import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ClipboardCheck } from "lucide-react";
import { EmptyState } from "@/components/shared/state-views";
import { ReportKpiCard } from "@/features/reports/details/report-detail-shell";
import {
  PROPERTY_INSPECTION_ROWS,
  formatPct,
  formatUkDate,
  getInspectionStatusFromDate,
  matchesDateAndBranch,
  type ReportFilterState,
} from "@/features/reports/data/reports-module-data";

export function PropertyInspectionReport({
  filter,
}: {
  filter: ReportFilterState;
}) {
  const rows = useMemo(
    () =>
      PROPERTY_INSPECTION_ROWS.filter((r) =>
        matchesDateAndBranch(r.scheduledDate, r.branch, filter)
      ),
    [filter]
  );

  const summary = useMemo(() => {
    let completed = 0;
    let upcoming = 0;
    let overdue = 0;
    for (const r of rows) {
      const status = getInspectionStatusFromDate(r);
      if (status === "Completed") completed += 1;
      else if (status === "Upcoming") upcoming += 1;
      else overdue += 1;
    }
    return { total: rows.length, completed, upcoming, overdue };
  }, [rows]);

  const branchChart = useMemo(() => {
    const map = new Map<
      string,
      { branch: string; completed: number; upcoming: number; overdue: number }
    >();
    for (const r of rows) {
      const label = r.branch.replace("Premier Properties ", "");
      const cur = map.get(label) ?? {
        branch: label,
        completed: 0,
        upcoming: 0,
        overdue: 0,
      };
      const status = getInspectionStatusFromDate(r);
      if (status === "Completed") cur.completed += 1;
      else if (status === "Upcoming") cur.upcoming += 1;
      else cur.overdue += 1;
      map.set(label, cur);
    }
    return Array.from(map.values());
  }, [rows]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <ReportKpiCard label="Total Inspections" value={String(summary.total)} />
        <ReportKpiCard
          label="Completed Inspections"
          value={String(summary.completed)}
          tone="success"
        />
        <ReportKpiCard
          label="Upcoming Inspections"
          value={String(summary.upcoming)}
        />
        <ReportKpiCard
          label="Overdue Inspections"
          value={String(summary.overdue)}
          tone={summary.overdue > 0 ? "danger" : "default"}
        />
        <ReportKpiCard
          label="Completion Rate"
          value={formatPct(summary.completed, summary.total)}
          sublabel={`${summary.completed} of ${summary.total} completed`}
        />
      </div>

      {/* Inspections Chart */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xs">
        <h2 className="mb-4 text-base font-bold text-[#252B35]">
          Inspection Status by Branch
        </h2>
        {branchChart.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="h-6 w-6" />}
            title="No inspections scheduled in this period"
            description="Try broadening the date range or selecting All Branches."
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchChart} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="branch" tick={{ fill: "#667085", fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: "#667085", fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="completed"
                  name="Completed"
                  fill="#16A34A"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
                <Bar
                  dataKey="upcoming"
                  name="Upcoming"
                  fill="#2563EB"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
                <Bar
                  dataKey="overdue"
                  name="Overdue"
                  fill="#DC2626"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Inspection Records Table */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xs space-y-4">
        <h2 className="text-base font-bold text-[#252B35]">
          Inspection Records Table ({rows.length})
        </h2>
        {rows.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="h-6 w-6" />}
            title="No inspection records match your filters"
            description="Adjust date range or branch filters to view inspection records."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6] text-[#252B35]">
                  <th className="px-4 py-3 font-semibold">Inspection Code</th>
                  <th className="px-4 py-3 font-semibold">Property / Unit</th>
                  <th className="px-4 py-3 font-semibold">Branch</th>
                  <th className="px-4 py-3 font-semibold">Inspector</th>
                  <th className="px-4 py-3 text-center font-semibold">Type</th>
                  <th className="px-4 py-3 text-center font-semibold">Scheduled Date</th>
                  <th className="px-4 py-3 text-center font-semibold">Completed Date</th>
                  <th className="px-4 py-3 text-center font-semibold">Actions Needed</th>
                  <th className="px-4 py-3 text-center font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {rows.map((row) => {
                  const status = getInspectionStatusFromDate(row);
                  return (
                    <tr key={row.id} className="hover:bg-[#FAF8F4]">
                      <td className="px-4 py-3.5 font-semibold text-[#102541]">
                        {row.inspectionCode}
                      </td>
                      <td className="px-4 py-3.5 text-[#252B35]">
                        {row.propertyName} – {row.unitName}
                      </td>
                      <td className="px-4 py-3.5 text-[#667085]">{row.branch}</td>
                      <td className="px-4 py-3.5 text-[#252B35]">{row.inspector}</td>
                      <td className="px-4 py-3.5 text-center text-[#252B35]">
                        {row.inspectionType}
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap text-[#252B35]">
                        {formatUkDate(row.scheduledDate)}
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap text-[#667085]">
                        {row.completedDate ? formatUkDate(row.completedDate) : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-[#252B35]">
                        {row.actionsRequired}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={
                            status === "Completed"
                              ? "rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-xs font-semibold text-[#16A34A]"
                              : status === "Upcoming"
                                ? "rounded-full bg-[#2563EB]/10 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]"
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
