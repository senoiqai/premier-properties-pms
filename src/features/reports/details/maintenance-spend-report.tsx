"use client";

import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Wrench } from "lucide-react";
import { EmptyState } from "@/components/shared/state-views";
import { ReportKpiCard } from "@/features/reports/details/report-detail-shell";
import {
  MAINTENANCE_SPEND_ROWS,
  formatGbp,
  formatUkDate,
  matchesDateAndBranch,
  type ReportFilterState,
} from "@/features/reports/data/reports-module-data";

export function MaintenanceSpendReport({
  filter,
}: {
  filter: ReportFilterState;
}) {
  const rows = useMemo(
    () =>
      MAINTENANCE_SPEND_ROWS.filter((r) =>
        matchesDateAndBranch(r.reportedDate, r.branch, filter)
      ),
    [filter]
  );

  const metrics = useMemo(() => {
    const totalExpenditure = rows.reduce((s, r) => s + r.cost, 0);
    const openJobs = rows.filter((r) => r.status !== "Completed").length;
    const completedJobs = rows.filter((r) => r.status === "Completed").length;
    const averageJobCost = rows.length > 0 ? totalExpenditure / rows.length : 0;
    return { totalExpenditure, openJobs, completedJobs, averageJobCost };
  }, [rows]);

  const contractorBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { contractor: string; jobs: number; totalSpend: number }
    >();
    for (const r of rows) {
      const cur = map.get(r.contractorName) ?? {
        contractor: r.contractorName,
        jobs: 0,
        totalSpend: 0,
      };
      cur.jobs += 1;
      cur.totalSpend += r.cost;
      map.set(r.contractorName, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.totalSpend - a.totalSpend);
  }, [rows]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ReportKpiCard
          label="Total Maintenance Expenditure"
          value={formatGbp(metrics.totalExpenditure)}
        />
        <ReportKpiCard
          label="Open Jobs"
          value={String(metrics.openJobs)}
          tone={metrics.openJobs > 0 ? "warning" : "default"}
        />
        <ReportKpiCard
          label="Completed Jobs"
          value={String(metrics.completedJobs)}
          tone="success"
        />
        <ReportKpiCard
          label="Average Job Cost"
          value={formatGbp(metrics.averageJobCost, true)}
          sublabel={`Across ${rows.length} jobs`}
        />
      </div>

      {/* Contractor Spend Chart */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xs">
        <h2 className="mb-4 text-base font-bold text-[#252B35]">
          Contractor Expenditure Breakdown
        </h2>
        {contractorBreakdown.length === 0 ? (
          <EmptyState
            icon={<Wrench className="h-6 w-6" />}
            title="No maintenance spend recorded in this period"
            description="Try broadening the date range or selecting All Branches."
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={contractorBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="contractor" tick={{ fill: "#667085", fontSize: 11 }} />
                <YAxis
                  tick={{ fill: "#667085", fontSize: 12 }}
                  tickFormatter={(v: number) => `£${v}`}
                />
                <Tooltip formatter={(val) => formatGbp(Number(val ?? 0), true)} />
                <Bar
                  dataKey="totalSpend"
                  name="Total Expenditure"
                  fill="#B8955C"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={44}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Maintenance Jobs Table */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xs space-y-4">
        <h2 className="text-base font-bold text-[#252B35]">
          Maintenance Jobs Table ({rows.length})
        </h2>
        {rows.length === 0 ? (
          <EmptyState
            icon={<Wrench className="h-6 w-6" />}
            title="No maintenance jobs match your filters"
            description="Select another date range or branch to inspect jobs."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6] text-[#252B35]">
                  <th className="px-4 py-3 font-semibold">Ticket ID</th>
                  <th className="px-4 py-3 font-semibold">Issue Title</th>
                  <th className="px-4 py-3 font-semibold">Property / Unit</th>
                  <th className="px-4 py-3 font-semibold">Contractor</th>
                  <th className="px-4 py-3 text-center font-semibold">Reported Date</th>
                  <th className="px-4 py-3 text-center font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAF8F4]">
                    <td className="px-4 py-3.5 font-semibold text-[#102541]">
                      {row.ticketId}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[#252B35]">
                      {row.issueTitle}
                      <span className="block text-xs text-[#667085]">{row.category}</span>
                    </td>
                    <td className="px-4 py-3.5 text-[#252B35]">
                      {row.propertyName} – {row.unitName}
                    </td>
                    <td className="px-4 py-3.5 text-[#667085]">{row.contractorName}</td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap text-[#667085]">
                      {formatUkDate(row.reportedDate)}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={
                          row.status === "Completed"
                            ? "rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-xs font-semibold text-[#16A34A]"
                            : row.status === "In Progress"
                              ? "rounded-full bg-[#D97706]/10 px-2.5 py-0.5 text-xs font-semibold text-[#D97706]"
                              : "rounded-full bg-[#2563EB]/10 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]"
                        }
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-[#252B35]">
                      {formatGbp(row.cost, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
