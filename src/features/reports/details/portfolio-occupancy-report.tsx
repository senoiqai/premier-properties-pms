"use client";

import React, { useMemo } from "react";
import { SafePropertyLink } from "@/features/properties/shared/safe-property-link";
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
import { Building2 } from "lucide-react";
import { EmptyState } from "@/components/shared/state-views";
import { ReportKpiCard } from "@/features/reports/details/report-detail-shell";
import {
  formatPct,
  type ReportFilterState,
} from "@/features/reports/data/reports-module-data";
import { useLiveReportsData } from "@/features/reports/hooks/use-live-reports-data";

export function PortfolioOccupancyReport({
  filter,
}: {
  filter: ReportFilterState;
}) {
  const {
    portfolio: {
      rows,
      totalProperties,
      totalUnits,
      occupiedUnits,
      availableUnits,
      occupancyRate,
    },
  } = useLiveReportsData(filter);

  const branchChartData = useMemo(() => {
    const grouped = new Map<
      string,
      { branch: string; occupied: number; available: number }
    >();
    for (const row of rows) {
      const shortName = row.branch.replace("Premier Properties ", "");
      const current = grouped.get(shortName) ?? {
        branch: shortName,
        occupied: 0,
        available: 0,
      };
      current.occupied += row.occupiedUnits;
      current.available += Math.max(0, row.totalUnits - row.occupiedUnits);
      grouped.set(shortName, current);
    }
    return Array.from(grouped.values());
  }, [rows]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <ReportKpiCard label="Total Properties" value={String(totalProperties)} />
        <ReportKpiCard label="Total Units" value={String(totalUnits)} />
        <ReportKpiCard
          label="Occupied Units"
          value={String(occupiedUnits)}
          tone="success"
        />
        <ReportKpiCard
          label="Available Units"
          value={String(availableUnits)}
          tone={availableUnits > 0 ? "warning" : "default"}
        />
        <ReportKpiCard
          label="Occupancy Rate"
          value={`${occupancyRate.toFixed(1)}%`}
          sublabel={`${occupiedUnits} / ${totalUnits} units`}
        />
      </div>

      {/* Occupancy Chart */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xs">
        <h2 className="mb-4 text-base font-bold text-[#252B35]">
          Occupancy Breakdown by Branch
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={branchChartData} barGap={6}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis dataKey="branch" tick={{ fill: "#667085", fontSize: 12 }} />
              <YAxis tick={{ fill: "#667085", fontSize: 12 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="occupied"
                name="Occupied Units"
                fill="#102541"
                radius={[4, 4, 0, 0]}
                maxBarSize={42}
              />
              <Bar
                dataKey="available"
                name="Available Units"
                fill="#B8955C"
                radius={[4, 4, 0, 0]}
                maxBarSize={42}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Property Occupancy Table */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-2xs space-y-4">
        <h2 className="text-base font-bold text-[#252B35]">
          Property Occupancy Table
        </h2>
        {rows.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-6 w-6" />}
            title="No properties match the selected branch"
            description="Select All Branches or another branch to view occupancy data."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6] text-[#252B35]">
                  <th className="px-4 py-3 font-semibold">Property</th>
                  <th className="px-4 py-3 font-semibold">Branch</th>
                  <th className="px-4 py-3 font-semibold">Landlord</th>
                  <th className="px-4 py-3 text-center font-semibold">Total Units</th>
                  <th className="px-4 py-3 text-center font-semibold">Occupied</th>
                  <th className="px-4 py-3 text-center font-semibold">Available</th>
                  <th className="px-4 py-3 text-center font-semibold">Occupancy Rate</th>
                  <th className="px-4 py-3 text-center font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {rows.map((row) => {
                  const avail = Math.max(0, row.totalUnits - row.occupiedUnits);
                  return (
                    <tr key={row.id} className="hover:bg-[#FAF8F4]">
                      <td className="px-4 py-3.5">
                        <SafePropertyLink
                          reference={{
                            propertyName: row.propertyName,
                            postcode: row.postcode,
                          }}
                          showUnlinkedBadge
                          className="font-semibold text-[#102541] hover:underline"
                          unresolvedClassName="font-semibold text-[#252B35]"
                        >
                          {row.propertyName}
                        </SafePropertyLink>
                        <span className="block text-xs text-[#667085]">
                          {row.postcode}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-[#252B35]">{row.branch}</td>
                      <td className="px-4 py-3.5 text-[#667085]">{row.landlordName}</td>
                      <td className="px-4 py-3.5 text-center font-medium text-[#252B35]">
                        {row.totalUnits}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-[#16A34A]">
                        {row.occupiedUnits}
                      </td>
                      <td className="px-4 py-3.5 text-center font-medium text-[#D97706]">
                        {avail}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-[#252B35]">
                        {formatPct(row.occupiedUnits, row.totalUnits)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={
                            avail === 0
                              ? "rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-xs font-semibold text-[#16A34A]"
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
