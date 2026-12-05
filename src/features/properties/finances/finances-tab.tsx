"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  BarChart3,
  Coins,
  CreditCard,
  Download,
  FileText,
  MoreVertical,
  Paperclip,
  Upload,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/state-views";
import {
  DocumentPreviewDialog,
  type PreviewDocumentData,
} from "@/features/properties/shared/document-preview-dialog";
import {
  exportRowsToCsv,
  triggerMockPdfDownload,
} from "@/features/properties/shared/download-helper";
import {
  DATE_RANGE_OPTIONS,
  getInitialPropertyFinances,
  type FinanceSubTab,
  type PropertyFinancialTransaction,
  type TransactionPaymentStatus,
} from "@/features/properties/finances/types";
import type { Property } from "@/types/entities";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const FINANCE_NAV_TABS: { id: FinanceSubTab; label: string }[] = [
  { id: "summary", label: "Financial Summary" },
  { id: "rent_income", label: "Rent Income" },
  { id: "landlord_payouts", label: "Landlord Payouts" },
  { id: "expenses", label: "Expenses & Maintenance Costs" },
  { id: "contractors", label: "Contractors & Vendors" },
];

function FinanceSummaryCards({
  grossRent,
  landlordPayouts,
  expenses,
}: {
  grossRent: number;
  landlordPayouts: number;
  expenses: number;
}) {
  const netMargin = grossRent - landlordPayouts - expenses;
  const marginPct = grossRent > 0 ? ((netMargin / grossRent) * 100).toFixed(1) : "0.0";

  const cards = [
    {
      label: "Gross Rent Collected",
      value: formatCurrency(grossRent),
      icon: <CreditCard className="h-7 w-7 text-[#111111]" strokeWidth={1.6} aria-hidden="true" />,
    },
    {
      label: "Landlord Payouts",
      value: formatCurrency(landlordPayouts),
      icon: <ArrowLeftRight className="h-7 w-7 text-[#111111]" strokeWidth={1.6} aria-hidden="true" />,
    },
    {
      label: "Maintenance & Operating Expenses",
      value: formatCurrency(expenses),
      icon: <Wrench className="h-7 w-7 text-[#4B5563]" strokeWidth={1.6} aria-hidden="true" />,
    },
    {
      label: "Net Margin",
      value: `${formatCurrency(netMargin)} (${marginPct}%)`,
      icon: <BarChart3 className="h-7 w-7 text-[#111111]" strokeWidth={1.6} aria-hidden="true" />,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="flex items-center gap-3.5 rounded-xl border border-[#DDDDDD] bg-white px-4 py-4"
        >
          <div className="shrink-0">{card.icon}</div>
          <div className="min-w-0">
            <p className="text-xs font-semibold leading-snug text-[#111111]">{card.label}</p>
            <p className="mt-1 text-base font-semibold tracking-tight text-[#111111]">
              {card.value}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function FinanceNavigationTabs({
  activeTab,
  onChange,
}: {
  activeTab: FinanceSubTab;
  onChange: (tab: FinanceSubTab) => void;
}) {
  return (
    <div role="tablist" aria-label="Property finance sections" className="tabs-scroll-row gap-2.5 pb-0.5">
      {FINANCE_NAV_TABS.map((tab) => {
        const selected = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={(e) => {
              onChange(tab.id);
              e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
            }}
            className={cn(
              "h-9 shrink-0 rounded-md px-4 text-xs font-medium transition-colors snap-start whitespace-nowrap cursor-pointer sm:text-sm",
              selected
                ? "bg-[#0B1F3B] text-white"
                : "bg-[#F3F3F3] text-[#1F2937] hover:bg-[#E8E8E8]"
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

interface FinancesTabProps {
  property: Property;
}

export function FinancesTab({ property }: FinancesTabProps) {
  const initial = useMemo(() => getInitialPropertyFinances(property.id), [property.id]);
  const [transactions, setTransactions] = useState<PropertyFinancialTransaction[]>(
    () => initial.transactions
  );
  const [activeSubTab, setActiveSubTab] = useState<FinanceSubTab>("summary");
  const [dateRangeId, setDateRangeId] = useState<string>("nov-2026");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | TransactionPaymentStatus>("all");

  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentData | null>(null);
  const [selectedTx, setSelectedTx] = useState<PropertyFinancialTransaction | null>(null);

  const filteredTransactions = useMemo(() => {
    const selectedRange =
      DATE_RANGE_OPTIONS.find((r) => r.id === dateRangeId) ?? DATE_RANGE_OPTIONS[0];

    return transactions.filter((tx) => {
      if (activeSubTab === "rent_income" && tx.section !== "rent_income") return false;
      if (activeSubTab === "landlord_payouts" && tx.section !== "landlord_payouts") return false;
      if (activeSubTab === "expenses" && tx.section !== "expenses") return false;
      if (activeSubTab === "contractors" && tx.section !== "expenses") return false;

      if (tx.date < selectedRange.start || tx.date > selectedRange.end) return false;
      if (categoryFilter !== "all" && tx.category !== categoryFilter) return false;
      if (statusFilter !== "all" && tx.status !== statusFilter) return false;

      return true;
    });
  }, [transactions, activeSubTab, dateRangeId, categoryFilter, statusFilter]);

  // Calculate KPIs dynamically relative to baseline when status changes
  const kpiValues = useMemo(() => {
    const initialRentPaid = initial.transactions
      .filter((t) => t.section === "rent_income" && t.status === "Paid")
      .reduce((s, t) => s + t.netAmount, 0);
    const currentRentPaid = transactions
      .filter((t) => t.section === "rent_income" && t.status === "Paid")
      .reduce((s, t) => s + t.netAmount, 0);

    const initialPayoutPaid = initial.transactions
      .filter((t) => t.section === "landlord_payouts" && t.status === "Paid")
      .reduce((s, t) => s + t.netAmount, 0);
    const currentPayoutPaid = transactions
      .filter((t) => t.section === "landlord_payouts" && t.status === "Paid")
      .reduce((s, t) => s + t.netAmount, 0);

    const initialExpPaid = initial.transactions
      .filter((t) => t.section === "expenses" && t.status === "Paid")
      .reduce((s, t) => s + t.netAmount, 0);
    const currentExpPaid = transactions
      .filter((t) => t.section === "expenses" && t.status === "Paid")
      .reduce((s, t) => s + t.netAmount, 0);

    return {
      grossRent: initial.baselineKpis.grossRentCollected + (currentRentPaid - initialRentPaid),
      landlordPayouts: initial.baselineKpis.landlordPayouts + (currentPayoutPaid - initialPayoutPaid),
      expenses: initial.baselineKpis.operatingExpenses + (currentExpPaid - initialExpPaid),
    };
  }, [transactions, initial]);

  const handleTogglePaid = (tx: PropertyFinancialTransaction) => {
    const nextStatus: TransactionPaymentStatus = tx.status === "Paid" ? "Unpaid" : "Paid";
    setTransactions((prev) =>
      prev.map((item) => (item.id === tx.id ? { ...item, status: nextStatus } : item))
    );
    toast.success(`Transaction marked as ${nextStatus} (Mock preview)`);
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      `property-${property.code.toLowerCase()}-finances.csv`,
      ["Date", "Category", "Description", "Linked Unit / Party", "Net Amount (GBP)", "VAT (GBP)", "Status", "Attachment"],
      filteredTransactions.map((tx) => [
        formatDate(tx.date),
        tx.category,
        tx.description,
        tx.linkedParty,
        tx.netAmount,
        tx.vat,
        tx.status,
        tx.attachmentName,
      ])
    );
    toast.success(`Exported ${filteredTransactions.length} filtered records to CSV`);
  };

  const handleDownloadStatement = () => {
    triggerMockPdfDownload(
      `Landlord_Statement_${property.code}_Nov2026.pdf`,
      "Landlord Financial Statement",
      [
        `Property: ${property.title}`,
        `Period: 01 Nov 2026 – 30 Nov 2026`,
        `Gross Rent Collected: ${formatCurrency(kpiValues.grossRent)}`,
        `Landlord Payouts: ${formatCurrency(kpiValues.landlordPayouts)}`,
        `Expenses: ${formatCurrency(kpiValues.expenses)}`,
      ]
    );
    toast.success("Downloaded Landlord Statement PDF (Mock demonstration)");
  };

  const handleDownloadPnl = () => {
    const netMargin = kpiValues.grossRent - kpiValues.landlordPayouts - kpiValues.expenses;
    triggerMockPdfDownload(
      `Property_PnL_${property.code}_Nov2026.pdf`,
      "Property Profit & Loss Statement",
      [
        `Property: ${property.title}`,
        `Gross Rent Collected: ${formatCurrency(kpiValues.grossRent)}`,
        `Landlord Payouts: ${formatCurrency(kpiValues.landlordPayouts)}`,
        `Operating Expenses: ${formatCurrency(kpiValues.expenses)}`,
        `Net Margin: ${formatCurrency(netMargin)}`,
      ]
    );
    toast.success("Downloaded P&L PDF (Mock demonstration)");
  };

  const handleOpenAttachment = (tx: PropertyFinancialTransaction) => {
    setPreviewDoc({
      name: tx.attachmentName,
      category: tx.category,
      subtitle: tx.description,
      metadata: [
        { label: "Date", value: formatDate(tx.date) },
        { label: "Linked Unit / Party", value: tx.linkedParty },
        { label: "Net Amount", value: formatCurrency(tx.netAmount) },
        { label: "VAT", value: formatCurrency(tx.vat) },
        { label: "Status", value: tx.status },
      ],
    });
  };

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <Coins className="h-5 w-5 text-[#111111]" strokeWidth={1.8} aria-hidden="true" />
          <h2 className="text-lg font-bold tracking-tight text-[#111111] sm:text-xl">
            Finances
          </h2>
        </div>
        <p className="mt-1 text-xs text-[#666666] sm:text-[13px]">
          View rent income, landlord payouts and property expenses.
        </p>
      </div>

      {/* 4 Financial KPI Cards */}
      <FinanceSummaryCards
        grossRent={kpiValues.grossRent}
        landlordPayouts={kpiValues.landlordPayouts}
        expenses={kpiValues.expenses}
      />

      {/* 5 Finance Navigation Tabs */}
      <FinanceNavigationTabs activeTab={activeSubTab} onChange={setActiveSubTab} />

      {/* Filters & Export / Download Buttons Row */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label htmlFor="fin-daterange" className="block text-xs font-semibold text-[#111111]">
              Date Range
            </label>
            <select
              id="fin-daterange"
              value={dateRangeId}
              onChange={(e) => setDateRangeId(e.target.value)}
              className="h-9 rounded-md border border-[#DDDDDD] bg-white px-3 text-xs text-[#2F2F2F] sm:text-sm"
            >
              {DATE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="fin-category" className="block text-xs font-semibold text-[#111111]">
              Category
            </label>
            <select
              id="fin-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 rounded-md border border-[#DDDDDD] bg-white px-3 text-xs text-[#2F2F2F] sm:text-sm"
            >
              <option value="all">All Categories</option>
              <option value="Rent Collected">Rent Collected</option>
              <option value="Guaranteed Rent Payout">Guaranteed Rent Payout</option>
              <option value="Compliance Certificate">Compliance Certificate</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="fin-status" className="block text-xs font-semibold text-[#111111]">
              Payment Status
            </label>
            <select
              id="fin-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | TransactionPaymentStatus)}
              className="h-9 rounded-md border border-[#DDDDDD] bg-white px-3 text-xs text-[#2F2F2F] sm:text-sm"
            >
              <option value="all">All (Paid &amp; Unpaid)</option>
              <option value="Paid">Paid</option>
              <option value="Unpaid">Unpaid</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 xl:border-l xl:border-[#E5E0D8] xl:pl-4">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="h-9 border-[#DDDDDD] px-3 text-xs font-medium text-[#111111]"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadStatement}
            className="h-9 border-[#DDDDDD] px-3 text-xs font-medium text-[#111111]"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Download Landlord Statement PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadPnl}
            className="h-9 border-[#DDDDDD] px-3 text-xs font-medium text-[#111111]"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Download P&amp;L PDF
          </Button>
        </div>
      </div>

      {/* Financial Transactions Table */}
      {filteredTransactions.length === 0 ? (
        <EmptyState
          title="No transactions found"
          description="No financial records match the selected tab, date range, category, or payment status."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveSubTab("summary");
                setDateRangeId("all");
                setCategoryFilter("all");
                setStatusFilter("all");
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Property financial transactions table"
          className="table-scroll-region rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
        >
          <table className="w-full min-w-[860px] border-separate border-spacing-0 text-sm">
            <caption className="sr-only">Property financial transactions</caption>
            <thead>
              <tr className="bg-[#F5F6F8]">
                <th scope="col" className="rounded-l-lg px-4 py-3 text-left text-xs font-semibold text-[#111111]">
                  Date
                </th>
                <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#111111]">
                  Category
                </th>
                <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#111111]">
                  Description
                </th>
                <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#111111]">
                  Linked Unit / Party
                </th>
                <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#111111]">
                  Net Amount
                </th>
                <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#111111]">
                  VAT
                </th>
                <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#111111]">
                  Status
                </th>
                <th scope="col" className="px-3 py-3 text-center text-xs font-semibold text-[#111111]">
                  Attachment
                </th>
                <th scope="col" className="w-10 rounded-r-lg px-2 py-3 text-center text-xs font-semibold text-[#111111]">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((tx) => (
                <tr key={tx.id} className="transition-colors hover:bg-[#FAF8F4]">
                  <td className="border-b border-[#EFECE6] px-4 py-3.5 text-left font-medium text-[#111111] whitespace-nowrap">
                    {formatDate(tx.date)}
                  </td>
                  <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-[#1F2937]">
                    {tx.category}
                  </td>
                  <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-[#1F2937]">
                    {tx.description}
                  </td>
                  <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-[#1F2937] whitespace-nowrap">
                    {tx.linkedParty}
                  </td>
                  <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center font-medium text-[#111111] whitespace-nowrap">
                    {formatCurrency(tx.netAmount)}
                  </td>
                  <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-[#1F2937] whitespace-nowrap">
                    {formatCurrency(tx.vat)}
                  </td>
                  <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center whitespace-nowrap">
                    <span
                      className={cn(
                        "font-medium",
                        tx.status === "Paid" ? "text-[#111111]" : "text-[#C62828]"
                      )}
                    >
                      {tx.status}
                    </span>
                  </td>
                  <td className="border-b border-[#EFECE6] px-3 py-3.5 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleOpenAttachment(tx)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] bg-[#FAFAFA] px-2.5 py-1 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F0ECE4] cursor-pointer"
                    >
                      <Paperclip className="h-3.5 w-3.5 text-[#4B5563]" aria-hidden="true" />
                      {tx.attachmentName}
                    </button>
                  </td>
                  <td className="border-b border-[#EFECE6] px-2 py-3.5 text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`Actions for ${tx.description}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#4B5563] hover:bg-[#F4EFE6] hover:text-[#111111] cursor-pointer"
                        >
                          <MoreVertical className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setSelectedTx(tx)}>
                          <FileText className="h-4 w-4" aria-hidden="true" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleTogglePaid(tx)}>
                          <CreditCard className="h-4 w-4" aria-hidden="true" />
                          Mark as {tx.status === "Paid" ? "Unpaid" : "Paid"}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleOpenAttachment(tx)}>
                          <Download className="h-4 w-4" aria-hidden="true" />
                          Preview / Download Attachment
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Transaction Details Modal */}
      <Dialog open={selectedTx !== null} onOpenChange={(o) => !o && setSelectedTx(null)}>
        <DialogContent className="max-w-md">
          {selectedTx && (
            <>
              <DialogHeader>
                <DialogTitle>Transaction Details</DialogTitle>
                <DialogDescription>{selectedTx.description}</DialogDescription>
              </DialogHeader>
              <dl className="divide-y divide-[#EFECE6] text-sm">
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Date</dt>
                  <dd className="font-medium text-[#111111]">{formatDate(selectedTx.date)}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Category</dt>
                  <dd className="text-[#111111]">{selectedTx.category}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Linked Unit / Party</dt>
                  <dd className="text-[#111111]">{selectedTx.linkedParty}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Net Amount</dt>
                  <dd className="font-semibold text-[#111111]">{formatCurrency(selectedTx.netAmount)}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">VAT</dt>
                  <dd className="text-[#111111]">{formatCurrency(selectedTx.vat)}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Total</dt>
                  <dd className="font-bold text-[#0B1F3B]">
                    {formatCurrency(selectedTx.netAmount + selectedTx.vat)}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#666666]">Status</dt>
                  <dd className="font-semibold text-[#111111]">{selectedTx.status}</dd>
                </div>
              </dl>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedTx(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <DocumentPreviewDialog
        document={previewDoc}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
      />
    </Card>
  );
}
