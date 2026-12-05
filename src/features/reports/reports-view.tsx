"use client";

import React, { useState } from "react";
import { BarChart3, Download, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/layout/page-header";
import { RoleGuard } from "@/components/shared/role-guard";
import { PermissionGate } from "@/components/shared/permission-gate";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MONTHLY_FINANCE_SERIES, OCCUPANCY_BY_BRANCH_SERIES } from "@/services/mock/data";
import { formatCurrency } from "@/lib/utils";

const COMPLIANCE_BREAKDOWN = [
  { name: "Valid", value: 132, color: "#15803D" },
  { name: "Expiring Soon", value: 14, color: "#B08D57" },
  { name: "Expired", value: 5, color: "#C62828" },
  { name: "Missing", value: 3, color: "#8A8F98" },
];

const REPORT_TEMPLATES = [
  {
    id: "rep-rent",
    title: "Monthly Rent Collection & Arrears Pack",
    category: "Finance",
    description: "Tenant & council receivables, BACS settlement rate, and aged arrears breakdown.",
    lastGenerated: "04 Dec 2026",
  },
  {
    id: "rep-occ",
    title: "Portfolio Occupancy & Void Loss Report",
    category: "Operations",
    description: "Branch-level unit occupancy, average void days, and upcoming lease expiries.",
    lastGenerated: "03 Dec 2026",
  },
  {
    id: "rep-comp",
    title: "Statutory Compliance Audit Pack",
    category: "Compliance",
    description: "CP12 Gas Safety, EICR, EPC, Fire Risk, and HMO licence compliance percentages.",
    lastGenerated: "02 Dec 2026",
  },
  {
    id: "rep-mnt",
    title: "Maintenance Spend & Contractor SLA",
    category: "Maintenance",
    description: "Average repair turnaround time, job spend by trade, and contractor ratings.",
    lastGenerated: "01 Dec 2026",
  },
];

export function ReportsView() {
  const [dateRange, setDateRange] = useState("6m");

  const handleExport = (reportName: string, format: "CSV" | "PDF") => {
    toast.success(`Prepared ${reportName} (${format}) — mock export preview`);
  };

  return (
    <RoleGuard requiredPermission="reports:view">
      <div className="space-y-6">
        <PageHeader
          title="Reports & Analytics"
          subtitle="Portfolio KPIs, statutory compliance summaries, and downloadable management packs."
          icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
          actions={
            <div className="flex items-center gap-2">
              <select
                aria-label="Report period"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="h-10 rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
              >
                <option value="30d">Last 30 Days</option>
                <option value="3m">Last Quarter</option>
                <option value="6m">Last 6 Months</option>
                <option value="12m">Full Year</option>
              </select>
              <PermissionGate permission="reports:export">
                <Button variant="gold" onClick={() => handleExport("Executive Portfolio Pack", "PDF")}>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Export Summary PDF
                </Button>
              </PermissionGate>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Management Fee &amp; Expense Ratio</CardTitle>
              <CardDescription>Agency fee revenue compared against operational expenses</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={MONTHLY_FINANCE_SERIES}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDE8DF" />
                    <XAxis dataKey="month" tick={{ fill: "#6B7280", fontSize: 12 }} />
                    <YAxis tick={{ fill: "#6B7280", fontSize: 12 }} tickFormatter={(v) => `£${v}`} />
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="managementFees" name="Management Fees" fill="#B08D57" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" name="Maintenance & Costs" fill="#0B1F3B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Portfolio Compliance Health</CardTitle>
              <CardDescription>Distribution across all 154 properties</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={COMPLIANCE_BREAKDOWN}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={92}
                      paddingAngle={3}
                    >
                      {COMPLIANCE_BREAKDOWN.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Branch Occupancy Table Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Branch Performance Comparison</CardTitle>
            <CardDescription>Live occupancy snapshot across regional branches</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {OCCUPANCY_BY_BRANCH_SERIES.map((b) => {
                const total = b.occupied + b.vacant + b.maintenance;
                const rate = Math.round((b.occupied / total) * 100);
                return (
                  <div key={b.branch} className="rounded-xl border border-[#E5E0D8] bg-[#FAF8F4] p-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-[#0B1F3B]">{b.branch}</p>
                      <span className="rounded-md bg-[#0B1F3B] px-2 py-0.5 text-xs font-semibold text-white">
                        {rate}% occupied
                      </span>
                    </div>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E5E0D8]">
                      <div className="h-full rounded-full bg-[#B08D57]" style={{ width: `${rate}%` }} />
                    </div>
                    <p className="mt-2.5 text-xs text-[#6B7280]">
                      {b.occupied} occupied · {b.vacant} vacant · {b.maintenance} in maintenance
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Downloadable Management Packs */}
        <Card>
          <CardHeader>
            <CardTitle>Standard Report Packs</CardTitle>
            <CardDescription>Generate formatted CSV or PDF packs for leadership and audits</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {REPORT_TEMPLATES.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#E5E0D8] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <span className="rounded bg-[#F4EFE6] px-2 py-0.5 text-[11px] font-semibold text-[#8E6F3E]">
                    {rep.category}
                  </span>
                  <h3 className="mt-1.5 text-sm font-semibold text-[#0B1F3B]">{rep.title}</h3>
                  <p className="mt-0.5 text-xs text-[#8A8F98]">{rep.description}</p>
                  <p className="mt-1 text-[11px] text-[#6B7280]">Last run: {rep.lastGenerated}</p>
                </div>
                <PermissionGate permission="reports:export">
                  <div className="flex shrink-0 gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleExport(rep.title, "CSV")}>
                      <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                      CSV
                    </Button>
                    <Button size="sm" onClick={() => handleExport(rep.title, "PDF")}>
                      PDF
                    </Button>
                  </div>
                </PermissionGate>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </RoleGuard>
  );
}
