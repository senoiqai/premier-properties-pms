"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Coins,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  HandCoins,
  PieChart,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { exportRowsToCsv } from "@/features/properties/shared/download-helper";
import {
  FINANCE_MAIN_TABS,
  FinanceNavTabs,
  FinanceStatusBadge,
  triggerLandlordStatementDownload,
  triggerPnLDownload,
} from "@/features/finance/components/finance-shared";
import { useFinanceStore } from "@/features/finance/context/finance-store-context";
import {
  DATE_RANGE_PRESET_BOUNDS,
  FINANCE_BRANCHES,
  FINANCE_PROPERTIES,
  calcPayoutTotals,
  formatGbp,
  formatUkDate,
  isWithinDateRange,
  roundCurrency,
  type DateRangePreset,
  type FinancialStatus,
} from "@/features/finance/data/finance-module-data";
import { cn } from "@/lib/utils";

// Preserved export for compatibility with /finance/contractors
export const FINANCE_TABS = FINANCE_MAIN_TABS.map(({ label, href }) => ({
  label,
  href,
}));

interface UnifiedTransactionRow {
  id: string;
  dateIso: string;
  category: string;
  propertyId: string;
  propertyUnit: string;
  payee: string;
  amount: number;
  direction: "inflow" | "outflow";
  status: FinancialStatus;
  reference: string;
  detailHref: string;
  notes?: string;
}

const MONTH_LABELS = [
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
];
const MONTH_KEYS = [
  "2026-04",
  "2026-05",
  "2026-06",
  "2026-07",
  "2026-08",
  "2026-09",
  "2026-10",
  "2026-11",
];

export function FinanceSummaryView() {
  const { rentRecords, payoutRecords, expenseRecords } = useFinanceStore();

  // Filter draft & applied states
  const [datePresetDraft, setDatePresetDraft] =
    useState<DateRangePreset>("apr_nov_2026");
  const [customStartDraft, setCustomStartDraft] = useState("2026-04-01");
  const [customEndDraft, setCustomEndDraft] = useState("2026-11-30");
  const [branchDraft, setBranchDraft] = useState("All");
  const [propertyDraft, setPropertyDraft] = useState("All");

  const [appliedDatePreset, setAppliedDatePreset] =
    useState<DateRangePreset>("apr_nov_2026");
  const [appliedCustomStart, setAppliedCustomStart] = useState("2026-04-01");
  const [appliedCustomEnd, setAppliedCustomEnd] = useState("2026-11-30");
  const [appliedBranch, setAppliedBranch] = useState("All");
  const [appliedProperty, setAppliedProperty] = useState("All");

  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [selectedTx, setSelectedTx] = useState<UnifiedTransactionRow | null>(null);

  const handleApplyFilters = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (
      datePresetDraft === "custom" &&
      customStartDraft &&
      customEndDraft &&
      customEndDraft < customStartDraft
    ) {
      toast.error("Custom end date cannot be earlier than start date.");
      return;
    }
    setAppliedDatePreset(datePresetDraft);
    setAppliedCustomStart(customStartDraft);
    setAppliedCustomEnd(customEndDraft);
    setAppliedBranch(branchDraft);
    setAppliedProperty(propertyDraft);
  };

  const periodLabel =
    appliedDatePreset === "custom"
      ? `${formatUkDate(appliedCustomStart)} – ${formatUkDate(appliedCustomEnd)}`
      : DATE_RANGE_PRESET_BOUNDS[appliedDatePreset].label;

  // Filtered datasets (all P&L KPIs, breakdown, chart, and transactions derive from this exact dataset)
  const filteredRent = useMemo(
    () =>
      rentRecords.filter((r) => {
        if (appliedBranch !== "All" && r.branch !== appliedBranch) return false;
        if (appliedProperty !== "All" && r.propertyId !== appliedProperty) return false;
        return isWithinDateRange(
          r.dueDate,
          appliedDatePreset,
          appliedCustomStart,
          appliedCustomEnd
        );
      }),
    [
      rentRecords,
      appliedBranch,
      appliedProperty,
      appliedDatePreset,
      appliedCustomStart,
      appliedCustomEnd,
    ]
  );

  const filteredPayouts = useMemo(
    () =>
      payoutRecords.filter((p) => {
        if (appliedBranch !== "All" && p.branch !== appliedBranch) return false;
        if (appliedProperty !== "All" && p.propertyId !== appliedProperty) return false;
        return isWithinDateRange(
          p.periodDate,
          appliedDatePreset,
          appliedCustomStart,
          appliedCustomEnd
        );
      }),
    [
      payoutRecords,
      appliedBranch,
      appliedProperty,
      appliedDatePreset,
      appliedCustomStart,
      appliedCustomEnd,
    ]
  );

  const filteredExpenses = useMemo(
    () =>
      expenseRecords.filter((e) => {
        if (appliedBranch !== "All" && e.branch !== appliedBranch) return false;
        if (appliedProperty !== "All" && e.propertyId !== appliedProperty) return false;
        return isWithinDateRange(
          e.expenseDate,
          appliedDatePreset,
          appliedCustomStart,
          appliedCustomEnd
        );
      }),
    [
      expenseRecords,
      appliedBranch,
      appliedProperty,
      appliedDatePreset,
      appliedCustomStart,
      appliedCustomEnd,
    ]
  );

  // Strict Financial Breakdown & P&L Calculations
  const pnl = useMemo(() => {
    const grossRentCollected = roundCurrency(
      filteredRent.reduce((sum, r) => sum + r.amountPaid, 0)
    );
    const totalLandlordPayouts = roundCurrency(
      filteredPayouts.reduce((sum, p) => sum + calcPayoutTotals(p).netPayable, 0)
    );

    let maintenanceJobs = 0;
    let councilFees = 0;
    let utilities = 0;
    let complianceCerts = 0;
    let otherExpenses = 0;

    for (const exp of filteredExpenses) {
      if (exp.category === "Contractor Repair" || exp.category === "Maintenance") {
        maintenanceJobs += exp.grossAmount;
      } else if (exp.category === "Council / Service Fees") {
        councilFees += exp.grossAmount;
      } else if (exp.category === "Utilities") {
        utilities += exp.grossAmount;
      } else if (exp.category === "Compliance Certificates") {
        complianceCerts += exp.grossAmount;
      } else {
        otherExpenses += exp.grossAmount;
      }
    }

    maintenanceJobs = roundCurrency(maintenanceJobs);
    councilFees = roundCurrency(councilFees);
    utilities = roundCurrency(utilities);
    complianceCerts = roundCurrency(complianceCerts);
    otherExpenses = roundCurrency(otherExpenses);

    const totalExpensesAndMaintenance = roundCurrency(
      maintenanceJobs + councilFees + utilities + complianceCerts + otherExpenses
    );

    // Net Profit = Gross Rent Collected - Landlord Payouts - Maintenance & Expenses - Other Operating Expenses
    const netProfit = roundCurrency(
      grossRentCollected - totalLandlordPayouts - totalExpensesAndMaintenance
    );

    return {
      grossRentCollected,
      totalLandlordPayouts,
      maintenanceJobs,
      councilFees,
      utilities,
      complianceCerts,
      otherExpenses,
      totalExpensesAndMaintenance,
      netProfit,
    };
  }, [filteredRent, filteredPayouts, filteredExpenses]);

  // Monthly Income vs Payouts chart data derived from filtered datasets
  const chartData = useMemo(() => {
    return MONTH_KEYS.map((monthKey, idx) => {
      const rentTotal = roundCurrency(
        filteredRent
          .filter((r) => r.dueDate.startsWith(monthKey))
          .reduce((sum, r) => sum + r.amountPaid, 0)
      );
      const payoutTotal = roundCurrency(
        filteredPayouts
          .filter((p) => p.periodDate.startsWith(monthKey))
          .reduce((sum, p) => sum + calcPayoutTotals(p).netPayable, 0)
      );
      return {
        month: MONTH_LABELS[idx],
        rentIncome: rentTotal,
        landlordPayouts: payoutTotal,
      };
    });
  }, [filteredRent, filteredPayouts]);

  // Unified Recent Transactions derived from filtered ledgers
  const transactions = useMemo<UnifiedTransactionRow[]>(() => {
    const rentTx: UnifiedTransactionRow[] = filteredRent.map((r) => ({
      id: `tx-${r.id}`,
      dateIso: r.dueDate,
      category: r.payerType === "Council" ? "Council Rent" : "Rent Collected",
      propertyId: r.propertyId,
      propertyUnit: `${r.propertyName} – ${r.unitName}`,
      payee: `${r.tenantOrCouncilName} (${r.payerType})`,
      amount: r.amountPaid > 0 ? r.amountPaid : r.amountDue,
      direction: "inflow",
      status: r.status,
      reference: r.invoiceNumber,
      detailHref: "/finance/rent-income",
      notes: `Rent period ${r.rentPeriod} · Due ${formatGbp(r.amountDue, true)} · Paid ${formatGbp(r.amountPaid, true)}`,
    }));

    const payoutTx: UnifiedTransactionRow[] = filteredPayouts.map((p) => {
      const { netPayable, totalDeductions } = calcPayoutTotals(p);
      return {
        id: `tx-${p.id}`,
        dateIso: p.paymentDate ?? p.periodDate,
        category: "Landlord Payout",
        propertyId: p.propertyId,
        propertyUnit: p.propertyName,
        payee: p.landlordName,
        amount: netPayable,
        direction: "outflow",
        status: p.status,
        reference: p.payoutReference,
        detailHref: "/finance/payouts",
        notes: `Period ${p.payoutPeriod} · Gross rent ${formatGbp(p.rentCollected, true)} less deductions ${formatGbp(totalDeductions, true)}`,
      };
    });

    const expenseTx: UnifiedTransactionRow[] = filteredExpenses.map((e) => ({
      id: `tx-${e.id}`,
      dateIso: e.expenseDate,
      category: e.category,
      propertyId: e.propertyId,
      propertyUnit: e.unitName ? `${e.propertyName} – ${e.unitName}` : e.propertyName,
      payee: e.contractorOrPayee,
      amount: e.grossAmount,
      direction: "outflow",
      status: e.status,
      reference: e.paymentReference ?? e.id.toUpperCase(),
      detailHref: "/finance/expenses",
      notes: `${e.description} · Net ${formatGbp(e.netAmount, true)} + VAT ${formatGbp(e.vatAmount, true)}`,
    }));

    return [...rentTx, ...payoutTx, ...expenseTx].sort((a, b) =>
      b.dateIso.localeCompare(a.dateIso)
    );
  }, [filteredRent, filteredPayouts, filteredExpenses]);

  const visibleTransactions = showAllTransactions
    ? transactions
    : transactions.slice(0, 6);

  const handleExportCsv = () => {
    exportRowsToCsv(
      "premier_properties_financial_summary.csv",
      ["Date", "Reference", "Category", "Property / Unit", "Payee", "Amount (GBP)", "Status"],
      transactions.map((t) => [
        formatUkDate(t.dateIso),
        t.reference,
        t.category,
        t.propertyUnit,
        t.payee,
        t.amount.toFixed(2),
        t.status,
      ])
    );
    toast.success(`Exported ${transactions.length} transactions to CSV`);
  };

  const handleDownloadStatement = () => {
    triggerLandlordStatementDownload({
      landlordName:
        appliedProperty === "All"
          ? "Portfolio Summary"
          : FINANCE_PROPERTIES.find((p) => p.propertyId === appliedProperty)
              ?.landlordName ?? "Landlord",
      periodLabel,
      lines: [
        `Gross Rent Collected:   ${formatGbp(pnl.grossRentCollected, true)}`,
        `Total Landlord Payouts: ${formatGbp(pnl.totalLandlordPayouts, true)}`,
        `Total Expenses & Maint: ${formatGbp(pnl.totalExpensesAndMaintenance, true)}`,
        `Net Agency Position:    ${formatGbp(pnl.netProfit, true)}`,
      ],
    });
  };

  const handleDownloadPnL = () => {
    triggerPnLDownload({
      periodLabel,
      rentCollected: pnl.grossRentCollected,
      landlordPayouts: pnl.totalLandlordPayouts,
      maintenanceJobs: pnl.maintenanceJobs,
      councilFees: pnl.councilFees,
      utilities: pnl.utilities,
      complianceCerts: pnl.complianceCerts,
      otherExpenses: pnl.otherExpenses,
      netProfit: pnl.netProfit,
    });
  };

  const selectClass =
    "h-10 rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#4B5563] focus:border-[#0D203B] focus:outline-none focus:ring-2 focus:ring-[#0D203B]/15";

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center text-[#0D203B]">
            <Coins className="h-7 w-7 stroke-[1.75]" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#222222]">
              Financial Summary (P&amp;L)
            </h1>
            <p className="mt-0.5 text-sm text-[#666666]">
              Overview of income, payouts, expenses and net profit across your properties.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleExportCsv}
            className="h-9 rounded-lg border-[#DCD6CC] bg-white px-3.5 text-xs font-semibold text-[#222222] hover:bg-[#FAF8F4]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleDownloadStatement}
            className="h-9 rounded-lg border-[#DCD6CC] bg-white px-3.5 text-xs font-semibold text-[#222222] hover:bg-[#FAF8F4]"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Landlord Statement
          </Button>
          <Button
            type="button"
            onClick={handleDownloadPnL}
            className="h-9 rounded-lg bg-[#B89256] px-3.5 text-xs font-semibold text-white hover:bg-[#A47E44]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download P&amp;L
          </Button>
        </div>
      </div>

      {/* Main 4 Finance Module Tabs */}
      <FinanceNavTabs />

      {/* Filters Row */}
      <form
        onSubmit={handleApplyFilters}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-[#E5E0D8] bg-white px-4 py-3.5 shadow-xs"
      >
        <div className="space-y-1">
          <label htmlFor="pnl-date-range" className="block text-xs font-medium text-[#222222]">
            Date Range
          </label>
          <select
            id="pnl-date-range"
            value={datePresetDraft}
            onChange={(e) => setDatePresetDraft(e.target.value as DateRangePreset)}
            className={selectClass}
          >
            <option value="apr_nov_2026">01 Apr 2026 – 30 Nov 2026</option>
            <option value="q4_2026">01 Oct 2026 – 31 Dec 2026</option>
            <option value="nov_2026">01 Nov 2026 – 30 Nov 2026</option>
            <option value="all_2026">Full Year 2026</option>
            <option value="custom">Custom Date Range</option>
          </select>
        </div>

        {datePresetDraft === "custom" && (
          <>
            <div className="space-y-1">
              <label htmlFor="pnl-start" className="block text-xs font-medium text-[#222222]">
                Start Date
              </label>
              <input
                id="pnl-start"
                type="date"
                value={customStartDraft}
                onChange={(e) => setCustomStartDraft(e.target.value)}
                className={selectClass}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="pnl-end" className="block text-xs font-medium text-[#222222]">
                End Date
              </label>
              <input
                id="pnl-end"
                type="date"
                value={customEndDraft}
                onChange={(e) => setCustomEndDraft(e.target.value)}
                className={selectClass}
              />
            </div>
          </>
        )}

        <div className="space-y-1">
          <label htmlFor="pnl-branch" className="block text-xs font-medium text-[#222222]">
            Branch
          </label>
          <select
            id="pnl-branch"
            value={branchDraft}
            onChange={(e) => setBranchDraft(e.target.value)}
            className={selectClass}
          >
            <option value="All">All Branches</option>
            {FINANCE_BRANCHES.map((branch) => (
              <option key={branch} value={branch}>
                {branch}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="pnl-property" className="block text-xs font-medium text-[#222222]">
            Property
          </label>
          <select
            id="pnl-property"
            value={propertyDraft}
            onChange={(e) => setPropertyDraft(e.target.value)}
            className={selectClass}
          >
            <option value="All">All Properties</option>
            {FINANCE_PROPERTIES.map((prop) => (
              <option key={prop.propertyId} value={prop.propertyId}>
                {prop.propertyName}
              </option>
            ))}
          </select>
        </div>

        <Button
          type="submit"
          className="h-10 rounded-lg bg-[#0D203B] px-5 text-sm font-medium text-white hover:bg-[#17335C]"
        >
          Apply
        </Button>
      </form>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <PnLKpiCard
          icon={<Coins className="h-6 w-6 text-[#0D203B]" aria-hidden="true" />}
          label="Gross Rent Collected"
          value={formatGbp(pnl.grossRentCollected)}
          change="+4.8%"
          positive
          comparison="vs previous period"
        />
        <PnLKpiCard
          icon={<HandCoins className="h-6 w-6 text-[#0D203B]" aria-hidden="true" />}
          label="Landlord Payouts"
          value={formatGbp(pnl.totalLandlordPayouts)}
          change="+3.1%"
          positive
          comparison="vs previous period"
        />
        <PnLKpiCard
          icon={<Wrench className="h-6 w-6 text-[#0D203B]" aria-hidden="true" />}
          label="Maintenance & Expenses"
          value={formatGbp(pnl.totalExpensesAndMaintenance)}
          change="+13.1%"
          positive={false}
          comparison="vs previous period"
        />
        <PnLKpiCard
          icon={<BarChart3 className="h-6 w-6 text-[#0D203B]" aria-hidden="true" />}
          label="Net Profit"
          value={formatGbp(pnl.netProfit)}
          change={pnl.netProfit >= 0 ? "+6.1%" : "-4.2%"}
          positive={pnl.netProfit >= 0}
          comparison="vs previous period"
        />
      </div>

      {/* Mid 2-Column Section: Income vs Payouts Chart + Income & Expense Breakdown */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Income vs Payouts Chart */}
        <section className="flex flex-col rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#222222]">
              <BarChart3 className="h-5 w-5 text-[#0D203B]" aria-hidden="true" />
              <h2 className="text-base font-bold">Income vs Payouts</h2>
            </div>

            <div className="flex items-center gap-4 text-xs font-medium text-[#666666]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#3A516B]" aria-hidden="true" />
                Rent Income
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#C5A267]" aria-hidden="true" />
                Landlord Payouts
              </span>
            </div>
          </div>

          <div className="h-[270px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "#666666", fontSize: 12 }}
                  axisLine={{ stroke: "#E5E7EB" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#666666", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val: number) => `£${val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}`}
                />
                <Tooltip
                  formatter={(value) => formatGbp(Number(value ?? 0), true)}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #E5E7EB",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="rentIncome"
                  name="Rent Income"
                  fill="#3A516B"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                />
                <Bar
                  dataKey="landlordPayouts"
                  name="Landlord Payouts"
                  fill="#C5A267"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Income & Expense Breakdown */}
        <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs lg:col-span-5">
          <div className="mb-3 flex items-center gap-2 text-[#222222]">
            <PieChart className="h-5 w-5 text-[#0D203B]" aria-hidden="true" />
            <h2 className="text-base font-bold">Income &amp; Expense Breakdown</h2>
          </div>

          <dl className="divide-y divide-[#EEF0F4] text-sm">
            <BreakdownRow label="Rent Collected" value={formatGbp(pnl.grossRentCollected)} />
            <BreakdownRow label="Landlord Payouts" value={formatGbp(pnl.totalLandlordPayouts)} />
            <BreakdownRow label="Maintenance & Jobs" value={formatGbp(pnl.maintenanceJobs)} />
            <BreakdownRow label="Council / Service Fees" value={formatGbp(pnl.councilFees)} />
            <BreakdownRow
              label="Utilities (Gas, Electric, Water)"
              value={formatGbp(pnl.utilities)}
            />
            <BreakdownRow
              label="Compliance Certificates"
              value={formatGbp(pnl.complianceCerts)}
            />
            <BreakdownRow label="Other Expenses" value={formatGbp(pnl.otherExpenses)} />
            <div className="flex items-center justify-between gap-4 pt-3.5 text-sm font-bold">
              <dt className="text-[#222222]">Net Profit</dt>
              <dd
                className={cn(
                  pnl.netProfit >= 0 ? "text-[#16A34A]" : "text-[#DC2626]"
                )}
              >
                {formatGbp(pnl.netProfit)}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Recent Transactions Card */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#222222]">
            Recent Transactions ({transactions.length})
          </h2>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              className="h-8 border-[#DCD6CC] text-xs text-[#222222]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </Button>
            <button
              type="button"
              onClick={() => setShowAllTransactions((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D203B] hover:text-[#B89256] cursor-pointer"
            >
              {showAllTransactions ? "Show Recent" : "View All"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6] text-[#222222]">
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Property / Unit</th>
                <th className="px-4 py-3 font-semibold">Payee</th>
                <th className="px-4 py-3 text-right font-semibold">Amount</th>
                <th className="px-4 py-3 text-center font-semibold">Status</th>
                <th className="px-4 py-3 text-center font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0F4]">
              {visibleTransactions.map((tx) => (
                <tr key={tx.id} className="transition-colors hover:bg-[#FAF8F4]">
                  <td className="px-4 py-3.5 whitespace-nowrap text-[#222222]">
                    {formatUkDate(tx.dateIso)}
                  </td>
                  <td className="px-4 py-3.5 font-medium text-[#222222]">
                    {tx.category}
                  </td>
                  <td className="px-4 py-3.5 text-[#222222]">{tx.propertyUnit}</td>
                  <td className="px-4 py-3.5 text-[#666666]">{tx.payee}</td>
                  <td className="px-4 py-3.5 text-right font-semibold text-[#222222] whitespace-nowrap">
                    {formatGbp(tx.amount)}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <FinanceStatusBadge status={tx.status} />
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <button
                      type="button"
                      onClick={() => setSelectedTx(tx)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] hover:text-[#0D203B] cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Transaction Detail Modal */}
      <Dialog
        open={selectedTx !== null}
        onOpenChange={(open) => !open && setSelectedTx(null)}
      >
        <DialogContent className="max-w-md">
          {selectedTx && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedTx.category}</DialogTitle>
                <DialogDescription>
                  Reference: {selectedTx.reference} · {formatUkDate(selectedTx.dateIso)}
                </DialogDescription>
              </DialogHeader>
              <dl className="divide-y divide-[#EEF0F4] text-sm">
                <BreakdownRow label="Property / Unit" value={selectedTx.propertyUnit} />
                <BreakdownRow label="Payee / Payer" value={selectedTx.payee} />
                <BreakdownRow
                  label="Amount"
                  value={formatGbp(selectedTx.amount, true)}
                />
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-[#666666]">Status</dt>
                  <dd>
                    <FinanceStatusBadge status={selectedTx.status} />
                  </dd>
                </div>
                {selectedTx.notes && (
                  <div className="space-y-1 py-2.5">
                    <dt className="text-[#666666]">Summary</dt>
                    <dd className="text-xs text-[#222222]">{selectedTx.notes}</dd>
                  </div>
                )}
              </dl>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedTx(null)}>
                  Close
                </Button>
                <Button asChild className="bg-[#0D203B] text-white hover:bg-[#17335C]">
                  <Link href={selectedTx.detailHref}>Open Ledger</Link>
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PnLKpiCard({
  icon,
  label,
  value,
  change,
  positive,
  comparison,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  change: string;
  positive: boolean;
  comparison: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-[#E5E0D8] bg-white px-5 py-4 shadow-xs">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F4EFE6]">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold text-[#666666]">{label}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <span className="text-xl font-bold tracking-tight text-[#222222]">
            {value}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold",
              positive
                ? "bg-[#16A34A]/12 text-[#16A34A]"
                : "bg-[#DC2626]/12 text-[#DC2626]"
            )}
          >
            {positive ? (
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            ) : (
              <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
            )}
            {change}
          </span>
        </div>
        <p className="mt-0.5 text-[11px] text-[#8A8F98]">{comparison}</p>
      </div>
    </div>
  );
}

function BreakdownRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <dt className="text-[#222222]">{label}</dt>
      <dd className="font-medium text-[#222222]">{value}</dd>
    </div>
  );
}
