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
import { Coins } from "lucide-react";
import { EmptyState } from "@/components/shared/state-views";
import { ReportKpiCard } from "@/features/reports/details/report-detail-shell";
import {
  RENT_COLLECTION_ROWS,
  formatGbp,
  formatPct,
  formatUkDate,
  matchesDateAndBranch,
  type ReportFilterState,
} from "@/features/reports/data/reports-module-data";

export function RentCollectionReport({ filter }: { filter: ReportFilterState }) {
  const rows = useMemo(
    () =>
      RENT_COLLECTION_ROWS.filter((r) =>
        matchesDateAndBranch(r.dueDate, r.branch, filter)
      ),
    [filter]
  );

  const metrics = useMemo(() => {
    const totalRentDue = rows.reduce((s, r) => s + r.rentDue, 0);
    const totalRentCollected = rows.reduce((s, r) => s + r.rentCollected, 0);
    const outstandingArrears = Math.max(0, totalRentDue - totalRentCollected);
    return { totalRentDue, totalRentCollected, outstandingArrears };
  }, [rows]);

  const breakdownChart = useMemo(() => {
    const map = new Map<
      string,
      { branch: string; collected: number; outstanding: number }
    >();
    for (const r of rows) {
      const label = r.branch.replace("Premier Properties ", "");
      const cur = map.get(label) ?? { branch: label, collected: 0, outstanding: 0 };
      cur.collected += r.rentCollected;
      cur.outstanding += Math.max(0, r.rentDue - r.rentCollected);
      map.set(label, cur);
    }
    return Array.from(map.values());
  }, [rows]);

  const overdueRows = useMemo(
    () => rows.filter((r) => r.rentDue - r.rentCollected > 0),
    [rows]
  );

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ReportKpiCard
          label="Total Rent Due"
          value={formatGbp(metrics.totalRentDue)}
        />
        <ReportKpiCard
          label="Total Rent Collected"
          value={formatGbp(metrics.totalRentCollected)}
          tone="success"
        />
        <ReportKpiCard
          label="Outstanding Arrears"
          value={formatGbp(metrics.outstandingArrears)}
          tone={metrics.outstandingArrears > 0 ? "danger" : "success"}
        />
        <ReportKpiCard
          label="Collection Rate"
          value={formatPct(metrics.totalRentCollected, metrics.totalRentDue)}
          sublabel={`${rows.length} invoices in period`}
        />
      </div>

      {/* Collection Breakdown Chart */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xs">
        <h2 className="mb-4 text-base font-bold text-[#252B35]">
          Rent Collection Breakdown
        </h2>
        {breakdownChart.length === 0 ? (
          <EmptyState
            icon={<Coins className="h-6 w-6" />}
            title="No rent collection records in this period"
            description="Try selecting a broader date range or All Branches."
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdownChart} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="branch" tick={{ fill: "#667085", fontSize: 12 }} />
                <YAxis
                  tick={{ fill: "#667085", fontSize: 12 }}
                  tickFormatter={(v: number) => `£${v}`}
                />
                <Tooltip formatter={(val) => formatGbp(Number(val ?? 0), true)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="collected"
                  name="Rent Collected"
                  fill="#16A34A"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={42}
                />
                <Bar
                  dataKey="outstanding"
                  name="Outstanding Arrears"
                  fill="#DC2626"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Overdue & Outstanding Rent Table */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xs space-y-4">
        <h2 className="text-base font-bold text-[#252B35]">
          Overdue &amp; Outstanding Rent Table ({overdueRows.length})
        </h2>
        {overdueRows.length === 0 ? (
          <EmptyState
            icon={<Coins className="h-6 w-6" />}
            title="No outstanding arrears in this period"
            description="All filtered rent invoices have been collected in full."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6] text-[#252B35]">
                  <th className="px-4 py-3 font-semibold">Invoice No</th>
                  <th className="px-4 py-3 font-semibold">Tenant / Council</th>
                  <th className="px-4 py-3 font-semibold">Property / Unit</th>
                  <th className="px-4 py-3 text-center font-semibold">Due Date</th>
                  <th className="px-4 py-3 text-right font-semibold">Rent Due</th>
                  <th className="px-4 py-3 text-right font-semibold">Collected</th>
                  <th className="px-4 py-3 text-right font-semibold">Outstanding</th>
                  <th className="px-4 py-3 text-center font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {overdueRows.map((row) => {
                  const arrears = Math.max(0, row.rentDue - row.rentCollected);
                  return (
                    <tr key={row.id} className="hover:bg-[#FAF8F4]">
                      <td className="px-4 py-3.5 font-semibold text-[#102541]">
                        {row.invoiceNumber}
                      </td>
                      <td className="px-4 py-3.5 text-[#252B35]">
                        {row.tenantOrCouncil}
                        <span className="block text-xs text-[#667085]">
                          {row.payerType}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-[#252B35]">
                        {row.propertyName} – {row.unitName}
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap text-[#667085]">
                        {formatUkDate(row.dueDate)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-[#252B35]">
                        {formatGbp(row.rentDue, true)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-[#16A34A]">
                        {formatGbp(row.rentCollected, true)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-[#DC2626]">
                        {formatGbp(arrears, true)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={
                            row.status === "Overdue"
                              ? "rounded-full bg-[#DC2626]/10 px-2.5 py-0.5 text-xs font-semibold text-[#DC2626]"
                              : "rounded-full bg-[#D97706]/10 px-2.5 py-0.5 text-xs font-semibold text-[#D97706]"
                          }
                        >
                          {row.status}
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
