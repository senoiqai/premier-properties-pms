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
import { TrendingUp } from "lucide-react";
import { EmptyState } from "@/components/shared/state-views";
import { ReportKpiCard } from "@/features/reports/details/report-detail-shell";
import {
  PROFITABILITY_ROWS,
  formatGbp,
  matchesDateAndBranch,
  type ReportFilterState,
} from "@/features/reports/data/reports-module-data";

export function ProfitabilityReport({ filter }: { filter: ReportFilterState }) {
  const rows = useMemo(
    () =>
      PROFITABILITY_ROWS.filter((r) =>
        matchesDateAndBranch(r.periodDate, r.branch, filter)
      ),
    [filter]
  );

  const totals = useMemo(() => {
    const grossIncome = rows.reduce((s, r) => s + r.grossIncome, 0);
    const operatingExpenses = rows.reduce((s, r) => s + r.operatingExpenses, 0);
    const maintenanceExpenses = rows.reduce((s, r) => s + r.maintenanceExpenses, 0);
    const netProfit = grossIncome - operatingExpenses - maintenanceExpenses;
    return { grossIncome, operatingExpenses, maintenanceExpenses, netProfit };
  }, [rows]);

  const byProperty = useMemo(() => {
    const map = new Map<
      string,
      {
        propertyName: string;
        branch: string;
        landlordName: string;
        grossIncome: number;
        operatingExpenses: number;
        maintenanceExpenses: number;
        netProfit: number;
      }
    >();
    for (const r of rows) {
      const cur = map.get(r.propertyName) ?? {
        propertyName: r.propertyName,
        branch: r.branch,
        landlordName: r.landlordName,
        grossIncome: 0,
        operatingExpenses: 0,
        maintenanceExpenses: 0,
        netProfit: 0,
      };
      cur.grossIncome += r.grossIncome;
      cur.operatingExpenses += r.operatingExpenses;
      cur.maintenanceExpenses += r.maintenanceExpenses;
      cur.netProfit = cur.grossIncome - cur.operatingExpenses - cur.maintenanceExpenses;
      map.set(r.propertyName, cur);
    }
    return Array.from(map.values());
  }, [rows]);

  const byLandlord = useMemo(() => {
    const map = new Map<
      string,
      {
        landlordName: string;
        grossIncome: number;
        operatingExpenses: number;
        maintenanceExpenses: number;
        netProfit: number;
      }
    >();
    for (const r of rows) {
      const cur = map.get(r.landlordName) ?? {
        landlordName: r.landlordName,
        grossIncome: 0,
        operatingExpenses: 0,
        maintenanceExpenses: 0,
        netProfit: 0,
      };
      cur.grossIncome += r.grossIncome;
      cur.operatingExpenses += r.operatingExpenses;
      cur.maintenanceExpenses += r.maintenanceExpenses;
      cur.netProfit = cur.grossIncome - cur.operatingExpenses - cur.maintenanceExpenses;
      map.set(r.landlordName, cur);
    }
    return Array.from(map.values());
  }, [rows]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ReportKpiCard label="Gross Income" value={formatGbp(totals.grossIncome)} />
        <ReportKpiCard
          label="Operating Expenses"
          value={formatGbp(totals.operatingExpenses)}
        />
        <ReportKpiCard
          label="Maintenance Expenses"
          value={formatGbp(totals.maintenanceExpenses)}
        />
        <ReportKpiCard
          label="Net Profit"
          value={formatGbp(totals.netProfit)}
          tone={totals.netProfit >= 0 ? "success" : "danger"}
        />
      </div>

      {/* Profitability Chart */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xs">
        <h2 className="mb-4 text-base font-bold text-[#252B35]">
          Income vs Net Profit by Property
        </h2>
        {byProperty.length === 0 ? (
          <EmptyState
            icon={<TrendingUp className="h-6 w-6" />}
            title="No profitability data in this period"
            description="Try selecting a broader date range or All Branches."
          />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byProperty} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="propertyName" tick={{ fill: "#667085", fontSize: 11 }} />
                <YAxis
                  tick={{ fill: "#667085", fontSize: 12 }}
                  tickFormatter={(v: number) => `£${v}`}
                />
                <Tooltip formatter={(val) => formatGbp(Number(val ?? 0), true)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="grossIncome"
                  name="Gross Income"
                  fill="#102541"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
                <Bar
                  dataKey="netProfit"
                  name="Net Profit"
                  fill="#16A34A"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Profitability by Property */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xs space-y-4">
        <h2 className="text-base font-bold text-[#252B35]">
          Profitability by Property
        </h2>
        {byProperty.length === 0 ? (
          <EmptyState
            icon={<TrendingUp className="h-6 w-6" />}
            title="No property P&L records found"
            description="Adjust filters to view property-level profitability."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6] text-[#252B35]">
                  <th className="px-4 py-3 font-semibold">Property</th>
                  <th className="px-4 py-3 font-semibold">Branch</th>
                  <th className="px-4 py-3 font-semibold">Landlord</th>
                  <th className="px-4 py-3 text-right font-semibold">Gross Income</th>
                  <th className="px-4 py-3 text-right font-semibold">Operating Exp.</th>
                  <th className="px-4 py-3 text-right font-semibold">Maintenance Exp.</th>
                  <th className="px-4 py-3 text-right font-semibold">Net Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {byProperty.map((row) => (
                  <tr key={row.propertyName} className="hover:bg-[#FAF8F4]">
                    <td className="px-4 py-3.5 font-semibold text-[#102541]">
                      {row.propertyName}
                    </td>
                    <td className="px-4 py-3.5 text-[#667085]">{row.branch}</td>
                    <td className="px-4 py-3.5 text-[#252B35]">{row.landlordName}</td>
                    <td className="px-4 py-3.5 text-right text-[#252B35]">
                      {formatGbp(row.grossIncome, true)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-[#667085]">
                      {formatGbp(row.operatingExpenses, true)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-[#667085]">
                      {formatGbp(row.maintenanceExpenses, true)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-[#16A34A]">
                      {formatGbp(row.netProfit, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Profitability by Landlord */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xs space-y-4">
        <h2 className="text-base font-bold text-[#252B35]">
          Profitability by Landlord
        </h2>
        {byLandlord.length === 0 ? (
          <EmptyState
            icon={<TrendingUp className="h-6 w-6" />}
            title="No landlord P&L records found"
            description="Adjust filters to view landlord-level profitability."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6] text-[#252B35]">
                  <th className="px-4 py-3 font-semibold">Landlord</th>
                  <th className="px-4 py-3 text-right font-semibold">Gross Income</th>
                  <th className="px-4 py-3 text-right font-semibold">Operating Exp.</th>
                  <th className="px-4 py-3 text-right font-semibold">Maintenance Exp.</th>
                  <th className="px-4 py-3 text-right font-semibold">Net Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {byLandlord.map((row) => (
                  <tr key={row.landlordName} className="hover:bg-[#FAF8F4]">
                    <td className="px-4 py-3.5 font-semibold text-[#102541]">
                      {row.landlordName}
                    </td>
                    <td className="px-4 py-3.5 text-right text-[#252B35]">
                      {formatGbp(row.grossIncome, true)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-[#667085]">
                      {formatGbp(row.operatingExpenses, true)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-[#667085]">
                      {formatGbp(row.maintenanceExpenses, true)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-[#16A34A]">
                      {formatGbp(row.netProfit, true)}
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
