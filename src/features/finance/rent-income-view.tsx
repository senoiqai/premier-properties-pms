"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Pencil,
  Plus,
  Receipt,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/state-views";
import { PermissionGate } from "@/components/shared/permission-gate";
import { usePermissions } from "@/hooks/use-permissions";
import {
  exportRowsToCsv,
  triggerMockPdfDownload,
} from "@/features/properties/shared/download-helper";
import { SafePropertyLink } from "@/features/properties/shared/safe-property-link";
import {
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
  PAYMENT_METHODS,
  calcPayoutTotals,
  calcRentBalance,
  formatGbp,
  formatUkDate,
  isWithinDateRange,
  roundCurrency,
  type DateRangePreset,
  type FinanceBranch,
  type PaymentMethod,
  type RentIncomeRecord,
} from "@/features/finance/data/finance-module-data";
import { cn } from "@/lib/utils";

type RentSubTab = "all" | "unreceipted" | "overdue" | "paid" | "council";

const PAGE_SIZE = 5;

export function RentIncomeView() {
  const {
    rentRecords,
    payoutRecords,
    expenseRecords,
    recordRentPayment,
    bulkMarkRentMoneyReceived,
    updateRentRecordPayment,
    addRentIncomeRecord,
  } = useFinanceStore();
  const { can } = usePermissions();
  const canWriteFinance = can("finance:write");

  const [subTab, setSubTab] = useState<RentSubTab>("all");
  const [showFilters, setShowFilters] = useState(true);
  const [datePresetDraft, setDatePresetDraft] =
    useState<DateRangePreset>("all_2026");
  const [branchDraft, setBranchDraft] = useState("All");
  const [propertyDraft, setPropertyDraft] = useState("All");
  const [councilDraft, setCouncilDraft] = useState("All");
  const [statusDraft, setStatusDraft] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const [appliedDatePreset, setAppliedDatePreset] =
    useState<DateRangePreset>("all_2026");
  const [appliedBranch, setAppliedBranch] = useState("All");
  const [appliedProperty, setAppliedProperty] = useState("All");
  const [appliedCouncil, setAppliedCouncil] = useState("All");
  const [appliedStatus, setAppliedStatus] = useState("All");
  const [page, setPage] = useState(1);

  // Row selection for bulk Money Received
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [bulkPayDate, setBulkPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bulkPayMethod, setBulkPayMethod] = useState<PaymentMethod>("Council BACS");
  const [bulkPayNotes, setBulkPayNotes] = useState("");
  const [bulkError, setBulkError] = useState<string | null>(null);
  const filterFormRef = useRef<HTMLFormElement | null>(null);

  // Edit individual partial payment modal
  const [editRecordId, setEditRecordId] = useState<string | null>(null);
  const [editAmountReceived, setEditAmountReceived] = useState("");
  const [editPayDate, setEditPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [editPayMethod, setEditPayMethod] = useState<PaymentMethod>("Council BACS");
  const [editPayRef, setEditPayRef] = useState("");
  const [editPayNotes, setEditPayNotes] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  // Add Income Record modal
  const [addIncomeOpen, setAddIncomeOpen] = useState(false);
  const [addPayerType, setAddPayerType] = useState<"Council" | "Tenant">("Council");
  const [addPayerName, setAddPayerName] = useState("");
  const [addPropertyId, setAddPropertyId] = useState(FINANCE_PROPERTIES[0]?.propertyId ?? "prop-001");
  const [addUnitName, setAddUnitName] = useState("Unit 1");
  const [addRentPeriod, setAddRentPeriod] = useState("December 2026");
  const [addDueDate, setAddDueDate] = useState("2026-12-01");
  const [addAmountDue, setAddAmountDue] = useState("");
  const [addAmountPaid, setAddAmountPaid] = useState("0");
  const [addIncomeError, setAddIncomeError] = useState<string | null>(null);

  // Detail & Record Payment modal
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState("2026-12-05");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("Bank Transfer (BACS)");
  const [payRef, setPayRef] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [payError, setPayError] = useState<string | null>(null);

  const activeRecord = useMemo(
    () => rentRecords.find((r) => r.id === activeRecordId) ?? null,
    [rentRecords, activeRecordId]
  );

  const editRecord = useMemo(
    () => rentRecords.find((r) => r.id === editRecordId) ?? null,
    [rentRecords, editRecordId]
  );

  const councilOptions = useMemo(() => {
    const names = new Set<string>();
    for (const r of rentRecords) {
      if (r.payerType === "Council" && r.tenantOrCouncilName.trim()) {
        names.add(r.tenantOrCouncilName.trim());
      }
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [rentRecords]);

  const handleApplyFilters = (e?: React.FormEvent) => {
    e?.preventDefault();
    setAppliedDatePreset(datePresetDraft);
    setAppliedBranch(branchDraft);
    setAppliedProperty(propertyDraft);
    setAppliedCouncil(councilDraft);
    setAppliedStatus(statusDraft);
    setPage(1);
  };

  const handleReset = () => {
    setDatePresetDraft("all_2026");
    setBranchDraft("All");
    setPropertyDraft("All");
    setCouncilDraft("All");
    setStatusDraft("All");
    setAppliedDatePreset("all_2026");
    setAppliedBranch("All");
    setAppliedProperty("All");
    setAppliedCouncil("All");
    setAppliedStatus("All");
    setSearchQuery("");
    setSubTab("all");
    setSelectedIds([]);
    setPage(1);
  };

  const baseFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rentRecords.filter((rec) => {
      if (appliedBranch !== "All" && rec.branch !== appliedBranch) return false;
      if (appliedProperty !== "All" && rec.propertyId !== appliedProperty) return false;
      if (appliedCouncil !== "All" && rec.tenantOrCouncilName !== appliedCouncil) return false;
      if (appliedStatus !== "All" && rec.status !== appliedStatus) return false;
      if (!isWithinDateRange(rec.dueDate, appliedDatePreset, "", "")) return false;

      if (q) {
        const hay = [
          rec.invoiceNumber,
          rec.tenantOrCouncilName,
          rec.propertyName,
          rec.unitName,
          rec.rentPeriod,
          rec.status,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    rentRecords,
    appliedBranch,
    appliedProperty,
    appliedCouncil,
    appliedStatus,
    appliedDatePreset,
    searchQuery,
  ]);

  const tabFiltered = useMemo(() => {
    return baseFiltered.filter((rec) => {
      if (subTab === "unreceipted") {
        return (
          rec.status === "Unreceipted" ||
          rec.status === "Part-paid" ||
          rec.status === "Awaiting Council Payment"
        );
      }
      if (subTab === "overdue") {
        return rec.status === "Overdue" || rec.status === "Part-paid";
      }
      if (subTab === "paid") {
        return rec.status === "Paid / Receipted";
      }
      if (subTab === "council") {
        return rec.payerType === "Council";
      }
      return true;
    });
  }, [baseFiltered, subTab]);

  // Dynamic KPIs derived from filtered records
  const kpis = useMemo(() => {
    const totalRentDue = roundCurrency(
      tabFiltered.reduce((sum, r) => sum + r.amountDue, 0)
    );
    const totalCollected = roundCurrency(
      tabFiltered.reduce((sum, r) => sum + r.amountPaid, 0)
    );
    const outstandingArrears = roundCurrency(
      tabFiltered.reduce((sum, r) => sum + calcRentBalance(r), 0)
    );
    return { totalRentDue, totalCollected, outstandingArrears };
  }, [tabFiltered]);

  const totalItems = tabFiltered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = tabFiltered.slice(startIdx, startIdx + PAGE_SIZE);

  // Scoped selection across all pages of tabFiltered
  const tabFilteredIdSet = useMemo(() => new Set(tabFiltered.map((r) => r.id)), [tabFiltered]);
  const effectiveSelectedIds = useMemo(
    () => selectedIds.filter((id) => tabFilteredIdSet.has(id)),
    [selectedIds, tabFilteredIdSet]
  );
  const effectiveSelectedIdSet = useMemo(
    () => new Set(effectiveSelectedIds),
    [effectiveSelectedIds]
  );
  const effectiveSelectedRecords = useMemo(
    () => tabFiltered.filter((r) => effectiveSelectedIdSet.has(r.id)),
    [tabFiltered, effectiveSelectedIdSet]
  );
  const allFilteredSelected =
    tabFiltered.length > 0 && effectiveSelectedIds.length === tabFiltered.length;
  const someFilteredSelected =
    effectiveSelectedIds.length > 0 && effectiveSelectedIds.length < tabFiltered.length;

  const selectedOutstandingTotal = useMemo(
    () =>
      roundCurrency(
        effectiveSelectedRecords.reduce((sum, r) => sum + calcRentBalance(r), 0)
      ),
    [effectiveSelectedRecords]
  );
  const selectedUnpaidCount = useMemo(
    () => effectiveSelectedRecords.filter((r) => calcRentBalance(r) > 0).length,
    [effectiveSelectedRecords]
  );

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(tabFiltered.map((r) => r.id));
    }
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedIds((prev) => {
      const scoped = prev.filter((item) => tabFilteredIdSet.has(item));
      return scoped.includes(id)
        ? scoped.filter((item) => item !== id)
        : [...scoped, id];
    });
  };

  const openBulkConfirmDialog = () => {
    if (!canWriteFinance || effectiveSelectedIds.length === 0) return;
    setBulkError(null);
    setBulkPayDate(new Date().toISOString().slice(0, 10));
    const hasCouncil = effectiveSelectedRecords.some((r) => r.payerType === "Council");
    setBulkPayMethod(hasCouncil ? "Council BACS" : "Bank Transfer (BACS)");
    setBulkPayNotes("");
    setBulkConfirmOpen(true);
  };

  const handleConfirmBulkMoneyReceived = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWriteFinance) return;
    setBulkError(null);

    const result = bulkMarkRentMoneyReceived(effectiveSelectedIds, {
      paymentDate: bulkPayDate,
      method: bulkPayMethod,
      notes: bulkPayNotes,
    });

    if (!result.ok) {
      setBulkError(result.error ?? "Unable to apply bulk payment.");
      return;
    }

    setBulkConfirmOpen(false);
    setSelectedIds([]);
    toast.success(
      `Marked ${result.updatedCount} ${result.updatedCount === 1 ? "record" : "records"} as Paid / Receipted (${formatGbp(result.totalReceived, true)} received)${result.skippedCount > 0 ? ` · ${result.skippedCount} already paid skipped` : ""}`
    );
  };

  const openEditModal = (rec: RentIncomeRecord) => {
    if (!canWriteFinance) return;
    setEditRecordId(rec.id);
    setEditAmountReceived(rec.amountPaid > 0 ? String(rec.amountPaid) : "");
    setEditPayDate(new Date().toISOString().slice(0, 10));
    setEditPayMethod(rec.payerType === "Council" ? "Council BACS" : "Bank Transfer (BACS)");
    setEditPayRef("");
    setEditPayNotes("");
    setEditError(null);
  };

  const handleSaveEditPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWriteFinance || !editRecord) return;
    setEditError(null);

    const trimmed = editAmountReceived.trim();
    const parsed = trimmed === "" ? 0 : Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setEditError("Enter a valid non-negative amount received.");
      return;
    }

    const result = updateRentRecordPayment(editRecord.id, {
      totalAmountReceived: parsed,
      paymentDate: editPayDate,
      method: editPayMethod,
      reference: editPayRef,
      notes: editPayNotes,
    });

    if (!result.ok) {
      setEditError(result.error ?? "Unable to update payment.");
      return;
    }

    const remaining = roundCurrency(Math.max(0, editRecord.amountDue - parsed));
    toast.success(
      remaining === 0
        ? `${editRecord.invoiceNumber} updated to Paid / Receipted (£0.00 balance)`
        : parsed > 0
          ? `${editRecord.invoiceNumber} updated to Part-paid (${formatGbp(parsed, true)} received, ${formatGbp(remaining, true)} remaining)`
          : `${editRecord.invoiceNumber} updated (${formatGbp(remaining, true)} outstanding)`
    );
    setEditRecordId(null);
  };

  const handleAddIncomeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWriteFinance) return;
    setAddIncomeError(null);

    const prop = FINANCE_PROPERTIES.find((p) => p.propertyId === addPropertyId);
    const parsedDue = Number(addAmountDue);
    const parsedPaid = addAmountPaid.trim() === "" ? 0 : Number(addAmountPaid);

    if (!prop) {
      setAddIncomeError("Select a property.");
      return;
    }
    if (!Number.isFinite(parsedDue) || parsedDue <= 0) {
      setAddIncomeError("Enter a valid positive rent amount due.");
      return;
    }
    if (!Number.isFinite(parsedPaid) || parsedPaid < 0) {
      setAddIncomeError("Enter a valid initial amount received (£0 or more).");
      return;
    }

    const result = addRentIncomeRecord({
      tenantOrCouncilName: addPayerName,
      payerType: addPayerType,
      propertyId: prop.propertyId,
      propertyName: prop.propertyName,
      unitName: addUnitName,
      branch: prop.branch as FinanceBranch,
      rentPeriod: addRentPeriod,
      dueDate: addDueDate,
      amountDue: parsedDue,
      amountPaid: parsedPaid,
    });

    if (!result.ok || !result.record) {
      setAddIncomeError(result.error ?? "Unable to create income record.");
      return;
    }

    setAddIncomeOpen(false);
    setAddPayerName("");
    setAddAmountDue("");
    setAddAmountPaid("0");
    setPage(1);
    toast.success(
      `Created rent income record ${result.record.invoiceNumber} for ${result.record.tenantOrCouncilName}`
    );
  };

  const activeFilterCount =
    (appliedBranch !== "All" ? 1 : 0) +
    (appliedProperty !== "All" ? 1 : 0) +
    (appliedCouncil !== "All" ? 1 : 0) +
    (appliedStatus !== "All" ? 1 : 0) +
    (appliedDatePreset !== "all_2026" ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const openRecordModal = (rec: RentIncomeRecord) => {
    const balance = calcRentBalance(rec);
    setActiveRecordId(rec.id);
    setPayAmount(balance > 0 ? String(balance) : "");
    setPayDate("2026-12-05");
    setPayMethod(rec.payerType === "Council" ? "Council BACS" : "Bank Transfer (BACS)");
    setPayRef("");
    setPayNotes("");
    setPayError(null);
  };

  const handleRecordPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRecord) return;
    setPayError(null);
    const parsed = Number(payAmount);
    if (Number.isNaN(parsed)) {
      setPayError("Enter a valid numeric payment amount.");
      return;
    }

    const result = await recordRentPayment(activeRecord.id, {
      amount: parsed,
      paymentDate: payDate,
      method: payMethod,
      reference: payRef,
      notes: payNotes,
    });

    if (!result.ok) {
      setPayError(result.error ?? "Unable to record payment.");
      return;
    }

    const newBalance = roundCurrency(
      Math.max(0, calcRentBalance(activeRecord) - parsed)
    );
    toast.success(
      newBalance === 0
        ? `Full payment recorded for ${activeRecord.invoiceNumber} — status updated to Paid / Receipted`
        : `Partial payment of ${formatGbp(parsed, true)} recorded — remaining balance ${formatGbp(newBalance, true)} (Part-paid)`
    );
    setPayAmount(newBalance > 0 ? String(newBalance) : "");
    setPayRef("");
    setPayNotes("");
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      "premier_properties_rent_income.csv",
      [
        "Invoice No",
        "Tenant / Council",
        "Type",
        "Property / Unit",
        "Rent Period",
        "Amount Due (GBP)",
        "Amount Paid (GBP)",
        "Balance (GBP)",
        "Status",
      ],
      tabFiltered.map((r) => [
        r.invoiceNumber,
        r.tenantOrCouncilName,
        r.payerType,
        `${r.propertyName} – ${r.unitName}`,
        r.rentPeriod,
        r.amountDue.toFixed(2),
        r.amountPaid.toFixed(2),
        calcRentBalance(r).toFixed(2),
        r.status,
      ])
    );
    toast.success(`Exported ${tabFiltered.length} rent records to CSV`);
  };

  const handleDownloadReceipt = (rec: RentIncomeRecord) => {
    triggerMockPdfDownload(
      `Receipt_${rec.invoiceNumber}.pdf`,
      `Rent Payment Receipt — ${rec.invoiceNumber}`,
      [
        `Payer: ${rec.tenantOrCouncilName} (${rec.payerType})`,
        `Property / Unit: ${rec.propertyName} – ${rec.unitName}`,
        `Rent Period: ${rec.rentPeriod}`,
        `Amount Due: ${formatGbp(rec.amountDue, true)}`,
        `Amount Paid: ${formatGbp(rec.amountPaid, true)}`,
        `Outstanding Balance: ${formatGbp(calcRentBalance(rec), true)}`,
        `Payment Status: ${rec.status}`,
      ]
    );
    toast.success(`Downloaded receipt for ${rec.invoiceNumber} (Mock preview)`);
  };

  const handleDownloadPnL = () => {
    const rentCollected = rentRecords.reduce((s, r) => s + r.amountPaid, 0);
    const payoutsTotal = payoutRecords.reduce(
      (s, p) => s + calcPayoutTotals(p).netPayable,
      0
    );
    const expTotal = expenseRecords.reduce((s, e) => s + e.grossAmount, 0);
    triggerPnLDownload({
      periodLabel: DATE_RANGE_PRESET_BOUNDS[appliedDatePreset === "custom" ? "apr_nov_2026" : appliedDatePreset].label,
      rentCollected,
      landlordPayouts: payoutsTotal,
      maintenanceJobs: expenseRecords
        .filter((e) => e.category === "Contractor Repair" || e.category === "Maintenance")
        .reduce((s, e) => s + e.grossAmount, 0),
      councilFees: expenseRecords
        .filter((e) => e.category === "Council / Service Fees")
        .reduce((s, e) => s + e.grossAmount, 0),
      utilities: expenseRecords
        .filter((e) => e.category === "Utilities")
        .reduce((s, e) => s + e.grossAmount, 0),
      complianceCerts: expenseRecords
        .filter((e) => e.category === "Compliance Certificates")
        .reduce((s, e) => s + e.grossAmount, 0),
      otherExpenses: expenseRecords
        .filter(
          (e) =>
            !["Contractor Repair", "Maintenance", "Council / Service Fees", "Utilities", "Compliance Certificates"].includes(
              e.category
            )
        )
        .reduce((s, e) => s + e.grossAmount, 0),
      netProfit: roundCurrency(rentCollected - payoutsTotal - expTotal),
    });
  };

  const subTabs: { id: RentSubTab; label: string }[] = [
    { id: "all", label: "All Invoices" },
    { id: "unreceipted", label: "Rent Due (Unreceipted)" },
    { id: "overdue", label: "Overdue / Arrears" },
    { id: "paid", label: "Paid / Receipted" },
    { id: "council", label: "Council Invoices" },
  ];

  const selectClass =
    "h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#4B5563] focus:border-[#0D203B] focus:outline-none focus:ring-2 focus:ring-[#0D203B]/15";

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#222222]">
            Rent Income
          </h1>
          <p className="mt-0.5 text-sm text-[#666666]">
            Manage rent collection, outstanding balances and council invoices.
          </p>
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
            onClick={() =>
              triggerLandlordStatementDownload({
                landlordName: "Rent Collection Portfolio",
                periodLabel:
                  DATE_RANGE_PRESET_BOUNDS[
                    appliedDatePreset === "custom" ? "apr_nov_2026" : appliedDatePreset
                  ].label,
                lines: [
                  `Total Rent Due:      ${formatGbp(kpis.totalRentDue, true)}`,
                  `Total Collected:     ${formatGbp(kpis.totalCollected, true)}`,
                  `Outstanding Arrears: ${formatGbp(kpis.outstandingArrears, true)}`,
                ],
              })
            }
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

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Rent income categories"
        className="flex flex-wrap items-center gap-2"
      >
        {subTabs.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSubTab(tab.id);
                setPage(1);
              }}
              className={cn(
                "rounded-md border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                active
                  ? "border-[#0D203B] bg-[#0D203B] text-white"
                  : "border-[#E0D9CE] bg-white/80 text-[#222222] hover:bg-white"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 3 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryMetricCard
          icon={<Coins className="h-7 w-7 text-[#0D203B]" aria-hidden="true" />}
          label="Total Rent Due"
          value={formatGbp(kpis.totalRentDue)}
        />
        <SummaryMetricCard
          icon={<CheckCircle2 className="h-7 w-7 text-[#16A34A]" aria-hidden="true" />}
          label="Total Collected"
          value={formatGbp(kpis.totalCollected)}
        />
        <SummaryMetricCard
          icon={<AlertCircle className="h-7 w-7 text-[#B91C1C]" aria-hidden="true" />}
          label="Outstanding Arrears"
          value={formatGbp(kpis.outstandingArrears)}
        />
      </div>

      {/* Filters Card (immediately below summary cards, collapsible via Filter button) */}
      {showFilters && (
      <form
        ref={filterFormRef}
        onSubmit={handleApplyFilters}
        className="space-y-3 rounded-xl border border-[#E5E0D8] bg-white px-5 py-4 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
          <div className="space-y-1 md:col-span-2">
            <label htmlFor="ri-date" className="block text-xs font-medium text-[#222222]">
              Date Range
            </label>
            <select
              id="ri-date"
              value={datePresetDraft}
              onChange={(e) => setDatePresetDraft(e.target.value as DateRangePreset)}
              className={selectClass}
            >
              <option value="all_2026">Full Year 2026</option>
              <option value="apr_nov_2026">01 Apr 2026 – 30 Nov 2026</option>
              <option value="q4_2026">01 Oct 2026 – 31 Dec 2026</option>
              <option value="nov_2026">01 Nov 2026 – 30 Nov 2026</option>
            </select>
          </div>

          <div className="space-y-1 md:col-span-2">
            <label htmlFor="ri-council" className="block text-xs font-medium text-[#222222]">
              Council
            </label>
            <select
              id="ri-council"
              value={councilDraft}
              onChange={(e) => setCouncilDraft(e.target.value)}
              className={selectClass}
            >
              <option value="All">All Councils</option>
              {councilOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1 md:col-span-2">
            <label htmlFor="ri-branch" className="block text-xs font-medium text-[#222222]">
              Branch
            </label>
            <select
              id="ri-branch"
              value={branchDraft}
              onChange={(e) => setBranchDraft(e.target.value)}
              className={selectClass}
            >
              <option value="All">All Branches</option>
              {FINANCE_BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1 md:col-span-2">
            <label htmlFor="ri-property" className="block text-xs font-medium text-[#222222]">
              Property
            </label>
            <select
              id="ri-property"
              value={propertyDraft}
              onChange={(e) => setPropertyDraft(e.target.value)}
              className={selectClass}
            >
              <option value="All">All Properties</option>
              {FINANCE_PROPERTIES.map((p) => (
                <option key={p.propertyId} value={p.propertyId}>
                  {p.propertyName}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1 md:col-span-2">
            <label htmlFor="ri-status" className="block text-xs font-medium text-[#222222]">
              Payment Status
            </label>
            <select
              id="ri-status"
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value)}
              className={selectClass}
            >
              <option value="All">All Statuses</option>
              <option value="Unreceipted">Unreceipted</option>
              <option value="Overdue">Overdue</option>
              <option value="Part-paid">Part-paid</option>
              <option value="Paid / Receipted">Paid / Receipted</option>
              <option value="Awaiting Council Payment">Awaiting Council Payment</option>
            </select>
          </div>

          <div className="flex items-center gap-2 md:col-span-2 md:justify-end">
            <Button
              type="submit"
              className="h-10 rounded-lg bg-[#0D203B] px-4 text-sm font-medium text-white hover:bg-[#17335C]"
            >
              Apply
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              className="h-10 rounded-lg border-[#DCD6CC] bg-white px-4 text-sm font-medium text-[#222222] hover:bg-[#FAF8F4]"
            >
              Reset
            </Button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F98]"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Search rent invoices"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by invoice number, tenant, council, or property..."
            className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white pl-9 pr-3 text-sm text-[#222222] placeholder:text-[#9CA3AF] focus:border-[#0D203B] focus:outline-none focus:ring-2 focus:ring-[#0D203B]/15"
          />
        </div>
      </form>
      )}

      {/* Rent Income / Council Invoices Table Card */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-bold text-[#222222]">
              {subTab === "council" ? "Council Invoices" : "Rent Income Records"}
            </h2>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowFilters((prev) => !prev)}
              aria-expanded={showFilters}
              className={cn(
                "h-8 border-[#DCD6CC] px-3 text-xs font-semibold",
                showFilters
                  ? "border-[#0D203B] bg-[#0D203B] text-white hover:bg-[#17335C] hover:text-white"
                  : "bg-white text-[#222222] hover:bg-[#FAF8F4]"
              )}
            >
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              Filter
              {activeFilterCount > 0 && (
                <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B89256] px-1 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </Button>
            <PermissionGate permission="finance:write">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setAddIncomeError(null);
                  setAddIncomeOpen(true);
                }}
                className="h-8 bg-[#0D203B] px-3 text-xs font-semibold text-white hover:bg-[#17335C]"
              >
                <Plus className="h-3.5 w-3.5 text-[#B89256]" aria-hidden="true" />
                Add Income Record
              </Button>
            </PermissionGate>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              className="h-8 border-[#DCD6CC] text-xs font-semibold text-[#222222]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pageItems.length === 0}
              onClick={() => pageItems[0] && handleDownloadReceipt(pageItems[0])}
              className="h-8 border-[#DCD6CC] text-xs font-semibold text-[#222222]"
            >
              <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
              Download Receipt PDF
            </Button>
          </div>
        </div>

        {/* Bulk Selection Action Bar (Money Received) */}
        {effectiveSelectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#B89256]/45 bg-[#FAF8F4] px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#222222]">
              <span className="inline-flex items-center rounded-full bg-[#0D203B] px-2.5 py-0.5 font-semibold text-white tabular-nums">
                {effectiveSelectedIds.length} selected
              </span>
              <span>
                Outstanding balance across selected:{" "}
                <strong className="text-[#0D203B] tabular-nums">
                  {formatGbp(selectedOutstandingTotal, true)}
                </strong>
                {selectedUnpaidCount < effectiveSelectedIds.length && (
                  <span className="text-[#666666]">
                    {" "}
                    ({selectedUnpaidCount} unpaid,{" "}
                    {effectiveSelectedIds.length - selectedUnpaidCount} already paid)
                  </span>
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PermissionGate permission="finance:write">
                <Button
                  type="button"
                  size="sm"
                  disabled={selectedUnpaidCount === 0}
                  onClick={openBulkConfirmDialog}
                  className="h-8 bg-[#16A34A] px-3.5 text-xs font-semibold text-white hover:bg-[#15803D]"
                >
                  <Banknote className="h-3.5 w-3.5" aria-hidden="true" />
                  Money Received
                </Button>
              </PermissionGate>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setSelectedIds([])}
                className="h-8 border-[#DCD6CC] bg-white px-3 text-xs font-semibold text-[#222222]"
              >
                Clear Selection
              </Button>
            </div>
          </div>
        )}

        {pageItems.length === 0 ? (
          <EmptyState
            icon={<Coins className="h-6 w-6" />}
            title="No rent records match your filters"
            description="Try switching sub-tabs or resetting the active filters."
            action={
              <Button variant="outline" onClick={handleReset}>
                Reset Filters
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6] text-[#222222]">
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        ref={(el) => {
                          if (el) el.indeterminate = someFilteredSelected;
                        }}
                        onChange={handleToggleSelectAll}
                        aria-label="Select all matching rent income records"
                        className="h-4 w-4 rounded border-[#9CA3AF] accent-[#0D203B] cursor-pointer"
                      />
                      <span>Invoice Number</span>
                    </label>
                  </th>
                  <th className="px-3 py-2.5 font-semibold">
                    {subTab === "council" ? "Council Name" : "Tenant / Council"}
                  </th>
                  <th className="px-3 py-2.5 text-center font-semibold">Property / Unit</th>
                  <th className="px-3 py-2.5 text-center font-semibold whitespace-nowrap">
                    Rent Period
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                    Amount Due
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                    Amount Received
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                    Balance
                  </th>
                  <th className="px-3 py-2.5 text-center font-semibold">Status</th>
                  <th className="px-3 py-2.5 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {pageItems.map((rec) => {
                  const balance = calcRentBalance(rec);
                  const isSelected = effectiveSelectedIdSet.has(rec.id);
                  return (
                    <tr
                      key={rec.id}
                      className={cn(
                        "transition-colors hover:bg-[#FAF8F4]",
                        isSelected && "bg-[#FAF8F4]/90"
                      )}
                    >
                      <td className="px-3 py-3 font-semibold text-[#0D203B] whitespace-nowrap">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectRow(rec.id)}
                            aria-label={`Select invoice ${rec.invoiceNumber}`}
                            className="h-4 w-4 rounded border-[#9CA3AF] accent-[#0D203B] cursor-pointer"
                          />
                          <span>{rec.invoiceNumber}</span>
                        </label>
                      </td>
                      <td className="px-3 py-3">
                        <span className="font-medium text-[#222222]">
                          {rec.tenantOrCouncilName}
                        </span>
                        <span className="block text-[11px] text-[#666666]">
                          ({rec.payerType})
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center text-[#222222]">
                        {rec.propertyName} – {rec.unitName}
                      </td>
                      <td className="px-3 py-3 text-center whitespace-nowrap text-[#222222]">
                        {rec.rentPeriod}
                      </td>
                      <td className="px-3 py-3 text-right font-medium text-[#222222] whitespace-nowrap tabular-nums">
                        {formatGbp(rec.amountDue)}
                      </td>
                      <td className="px-3 py-3 text-right font-medium text-[#16A34A] whitespace-nowrap tabular-nums">
                        {formatGbp(rec.amountPaid)}
                      </td>
                      <td
                        className={cn(
                          "px-3 py-3 text-right font-semibold whitespace-nowrap tabular-nums",
                          balance > 0 ? "text-[#B91C1C]" : "text-[#666666]"
                        )}
                      >
                        {formatGbp(balance)}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <FinanceStatusBadge status={rec.status} />
                      </td>
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => openRecordModal(rec)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] hover:text-[#0D203B] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            View
                          </button>
                          <PermissionGate permission="finance:write">
                            <button
                              type="button"
                              onClick={() => openEditModal(rec)}
                              aria-label={`Edit payment for ${rec.invoiceNumber}`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#0D203B] hover:text-[#B89256] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </button>
                          </PermissionGate>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalItems > 0 && (
          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold text-[#222222]">
              Showing {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, totalItems)} of{" "}
              {totalItems} records
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-[#4B5563] hover:bg-[#FAF8F4] disabled:opacity-45 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={cn(
                    "flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-xs font-semibold cursor-pointer",
                    safePage === p
                      ? "border-[#0D203B] bg-[#0D203B] text-white"
                      : "border-[#E5E0D8] bg-white text-[#222222] hover:bg-[#FAF8F4]"
                  )}
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-[#222222] hover:bg-[#FAF8F4] disabled:opacity-45 cursor-pointer"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Rent Record Details + Partial/Full Payment Modal */}
      <Dialog
        open={activeRecord !== null}
        onOpenChange={(open) => !open && setActiveRecordId(null)}
      >
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          {activeRecord && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  <span>{activeRecord.invoiceNumber}</span>
                  <FinanceStatusBadge status={activeRecord.status} />
                </DialogTitle>
                <DialogDescription>
                  {activeRecord.tenantOrCouncilName} ({activeRecord.payerType}) ·{" "}
                  {activeRecord.propertyName} – {activeRecord.unitName} ·{" "}
                  {activeRecord.rentPeriod}
                </DialogDescription>
              </DialogHeader>

              {/* Financial Summary Box */}
              <div className="grid grid-cols-3 gap-3 rounded-xl border border-[#E5E0D8] bg-[#FAF8F4] p-4 text-center">
                <div>
                  <p className="text-xs text-[#666666]">Amount Due</p>
                  <p className="mt-1 text-base font-bold text-[#222222]">
                    {formatGbp(activeRecord.amountDue, true)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#666666]">Amount Paid</p>
                  <p className="mt-1 text-base font-bold text-[#16A34A]">
                    {formatGbp(activeRecord.amountPaid, true)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#666666]">Balance</p>
                  <p className="mt-1 text-base font-bold text-[#B91C1C]">
                    {formatGbp(calcRentBalance(activeRecord), true)}
                  </p>
                </div>
              </div>

              {/* Cross-module Links */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#666666]">
                <SafePropertyLink
                  reference={{ propertyName: activeRecord.propertyName }}
                  className="font-semibold text-[#0D203B] underline underline-offset-2"
                  unresolvedFallback={
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                      <span>Property: {activeRecord.propertyName}</span>
                      <span className="inline-flex items-center rounded border border-[#E5E7EB] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                        Not linked
                      </span>
                    </span>
                  }
                >
                  View Property ({activeRecord.propertyName})
                </SafePropertyLink>
                {activeRecord.tenantId && (
                  <Link
                    href={`/tenants/${activeRecord.tenantId}`}
                    className="font-semibold text-[#0D203B] underline underline-offset-2"
                  >
                    View Tenant Profile
                  </Link>
                )}
              </div>

              {/* Record Full / Partial Payment Form */}
              {calcRentBalance(activeRecord) > 0 && (
                <form
                  onSubmit={handleRecordPaymentSubmit}
                  className="space-y-3 rounded-xl border border-[#E5E7EB] bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#222222]">
                      Record Payment (Full or Partial)
                    </h3>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setPayAmount(
                            String(
                              roundCurrency(calcRentBalance(activeRecord) / 2)
                            )
                          )
                        }
                        className="rounded border border-[#DCD6CC] px-2 py-0.5 text-[11px] font-medium text-[#222222] hover:bg-[#FAF8F4] cursor-pointer"
                      >
                        50% Partial
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPayAmount(String(calcRentBalance(activeRecord)))
                        }
                        className="rounded border border-[#0D203B]/30 px-2 py-0.5 text-[11px] font-medium text-[#0D203B] hover:bg-[#FAF8F4] cursor-pointer"
                      >
                        Full Balance
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="rp-amount">Payment Amount (£) *</Label>
                      <Input
                        id="rp-amount"
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={calcRentBalance(activeRecord)}
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="rp-date">Payment Date *</Label>
                      <Input
                        id="rp-date"
                        type="date"
                        value={payDate}
                        onChange={(e) => setPayDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="rp-method">Payment Method *</Label>
                      <select
                        id="rp-method"
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                        className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                      >
                        {PAYMENT_METHODS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="rp-ref">Payment Reference *</Label>
                      <Input
                        id="rp-ref"
                        placeholder="e.g. FP-20261205-01"
                        value={payRef}
                        onChange={(e) => setPayRef(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor="rp-notes">Notes (Optional)</Label>
                      <Input
                        id="rp-notes"
                        placeholder="Optional payment note"
                        value={payNotes}
                        onChange={(e) => setPayNotes(e.target.value)}
                      />
                    </div>
                  </div>

                  {payError && (
                    <p className="text-xs font-medium text-[#DC2626]">{payError}</p>
                  )}

                  <Button
                    type="submit"
                    className="w-full bg-[#0D203B] text-white hover:bg-[#17335C]"
                  >
                    Record Payment
                  </Button>
                </form>
              )}

              {/* Payment History */}
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[#222222]">
                  Payment History ({activeRecord.paymentHistory.length})
                </h3>
                {activeRecord.paymentHistory.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#DCD6CC] bg-[#FAF8F4] px-3 py-4 text-center text-xs text-[#666666]">
                    No payments recorded yet for this invoice.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#EEF0F4] rounded-lg border border-[#EEF0F4] text-xs">
                    {activeRecord.paymentHistory.map((ph) => (
                      <li
                        key={ph.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                      >
                        <div>
                          <p className="font-semibold text-[#222222]">
                            {formatGbp(ph.amount, true)} · {ph.method}
                          </p>
                          <p className="text-[#666666]">
                            {formatUkDate(ph.paymentDate)} · Ref: {ph.reference} · By{" "}
                            {ph.recordedBy}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleDownloadReceipt(activeRecord)}
                          className="h-7 text-[11px]"
                        >
                          <Download className="h-3 w-3" aria-hidden="true" />
                          Receipt
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setActiveRecordId(null)}>
                  Close
                </Button>
                <Button
                  type="button"
                  onClick={() => handleDownloadReceipt(activeRecord)}
                  className="bg-[#B89256] text-white hover:bg-[#A47E44]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Receipt PDF
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Bulk Money Received Confirmation Dialog */}
      <Dialog
        open={bulkConfirmOpen}
        onOpenChange={(open) => {
          setBulkConfirmOpen(open);
          if (!open) setBulkError(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#0D203B]">
              <Banknote className="h-5 w-5 text-[#16A34A]" aria-hidden="true" />
              Confirm Bulk Money Received
            </DialogTitle>
            <DialogDescription>
              Mark {selectedUnpaidCount} selected unpaid{" "}
              {selectedUnpaidCount === 1 ? "record" : "records"} as{" "}
              <strong>Paid / Receipted</strong> with £0.00 remaining balance. Unselected records
              will not be modified.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmBulkMoneyReceived} className="space-y-4">
            {bulkError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {bulkError}
              </div>
            )}

            <div className="rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] p-3.5 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[#666666]">Selected Records to Pay</span>
                <span className="font-bold text-[#0D203B]">{selectedUnpaidCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#666666]">Total Amount Received</span>
                <span className="font-bold text-[#16A34A] tabular-nums">
                  {formatGbp(selectedOutstandingTotal, true)}
                </span>
              </div>
              <div className="border-t border-[#E5E0D8] pt-2">
                <p className="mb-1 font-semibold text-[#222222]">Included Invoices:</p>
                <ul className="space-y-1 text-[11px] text-[#4B5563]">
                  {effectiveSelectedRecords
                    .filter((r) => calcRentBalance(r) > 0)
                    .slice(0, 6)
                    .map((r) => (
                      <li key={r.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">
                          <strong className="text-[#0D203B]">{r.invoiceNumber}</strong> ·{" "}
                          {r.propertyName} ({r.tenantOrCouncilName})
                        </span>
                        <span className="shrink-0 font-semibold text-[#16A34A] tabular-nums">
                          {formatGbp(calcRentBalance(r), true)}
                        </span>
                      </li>
                    ))}
                  {selectedUnpaidCount > 6 && (
                    <li className="italic text-[#666666]">
                      + {selectedUnpaidCount - 6} more selected{" "}
                      {selectedUnpaidCount - 6 === 1 ? "record" : "records"}
                    </li>
                  )}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="bulk-pay-date" className="text-xs font-semibold">
                  Payment Date *
                </Label>
                <Input
                  id="bulk-pay-date"
                  type="date"
                  value={bulkPayDate}
                  onChange={(e) => setBulkPayDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bulk-pay-method" className="text-xs font-semibold">
                  Payment Method
                </Label>
                <select
                  id="bulk-pay-method"
                  value={bulkPayMethod}
                  onChange={(e) => setBulkPayMethod(e.target.value as PaymentMethod)}
                  className={selectClass}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bulk-pay-notes" className="text-xs font-semibold">
                Payment Reference / Notes (Optional)
              </Label>
              <Input
                id="bulk-pay-notes"
                placeholder="e.g. Council BACS batch remittance #4021"
                value={bulkPayNotes}
                onChange={(e) => setBulkPayNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBulkConfirmOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#16A34A] text-white hover:bg-[#15803D]"
              >
                <Banknote className="h-4 w-4" aria-hidden="true" />
                Confirm Money Received
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Individual Payment / Partial Payment Dialog */}
      <Dialog
        open={editRecord !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditRecordId(null);
            setEditError(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          {editRecord &&
            (() => {
              const parsedInput =
                editAmountReceived.trim() === "" ? 0 : Number(editAmountReceived);
              const safeAmount =
                Number.isFinite(parsedInput) && parsedInput >= 0
                  ? Math.min(editRecord.amountDue, roundCurrency(parsedInput))
                  : 0;
              const liveRemaining = roundCurrency(
                Math.max(0, editRecord.amountDue - safeAmount)
              );
              const liveStatus: RentIncomeRecord["status"] =
                liveRemaining === 0
                  ? "Paid / Receipted"
                  : safeAmount > 0
                    ? "Part-paid"
                    : editRecord.payerType === "Council"
                      ? "Awaiting Council Payment"
                      : "Unreceipted";

              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex flex-wrap items-center gap-2 text-[#0D203B]">
                      <span>Edit Payment — {editRecord.invoiceNumber}</span>
                    </DialogTitle>
                    <DialogDescription>
                      {editRecord.propertyName} – {editRecord.unitName} ·{" "}
                      {editRecord.tenantOrCouncilName} ({editRecord.rentPeriod})
                    </DialogDescription>
                  </DialogHeader>

                  <form onSubmit={handleSaveEditPayment} className="space-y-4">
                    {editError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                      >
                        {editError}
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2.5 rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] p-3 text-center">
                      <div>
                        <p className="text-[11px] text-[#666666]">Rent Due</p>
                        <p className="mt-0.5 text-sm font-bold text-[#222222] tabular-nums">
                          {formatGbp(editRecord.amountDue, true)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#666666]">Amount Received</p>
                        <p className="mt-0.5 text-sm font-bold text-[#16A34A] tabular-nums">
                          {formatGbp(safeAmount, true)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#666666]">Remaining Balance</p>
                        <p
                          className={cn(
                            "mt-0.5 text-sm font-bold tabular-nums",
                            liveRemaining > 0 ? "text-[#B91C1C]" : "text-[#16A34A]"
                          )}
                        >
                          {formatGbp(liveRemaining, true)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <Label
                          htmlFor="edit-amount-received"
                          className="text-xs font-semibold text-[#222222]"
                        >
                          Amount Received (£) *
                        </Label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setEditAmountReceived(
                                String(roundCurrency(editRecord.amountDue * 0.5))
                              )
                            }
                            className="rounded border border-[#DCD6CC] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0D203B] hover:border-[#B89256] cursor-pointer"
                          >
                            50% ({formatGbp(roundCurrency(editRecord.amountDue * 0.5))})
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditAmountReceived(String(editRecord.amountDue))
                            }
                            className="rounded border border-[#DCD6CC] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#16A34A] hover:border-[#16A34A] cursor-pointer"
                          >
                            Full ({formatGbp(editRecord.amountDue)})
                          </button>
                        </div>
                      </div>
                      <Input
                        id="edit-amount-received"
                        type="number"
                        step="0.01"
                        min={0}
                        max={editRecord.amountDue}
                        placeholder="e.g. 600"
                        value={editAmountReceived}
                        onChange={(e) => {
                          setEditAmountReceived(e.target.value);
                          if (editError) setEditError(null);
                        }}
                        autoFocus
                      />
                      <div className="flex items-center justify-between text-xs text-[#666666]">
                        <span>
                          Previously recorded: {formatGbp(editRecord.amountPaid, true)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span>Status:</span>
                          <FinanceStatusBadge status={liveStatus} />
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="edit-pay-date" className="text-xs font-semibold">
                          Payment Date *
                        </Label>
                        <Input
                          id="edit-pay-date"
                          type="date"
                          value={editPayDate}
                          onChange={(e) => setEditPayDate(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="edit-pay-method" className="text-xs font-semibold">
                          Payment Method
                        </Label>
                        <select
                          id="edit-pay-method"
                          value={editPayMethod}
                          onChange={(e) => setEditPayMethod(e.target.value as PaymentMethod)}
                          className={selectClass}
                        >
                          {PAYMENT_METHODS.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="edit-pay-ref" className="text-xs font-semibold">
                          Payment Reference (Optional)
                        </Label>
                        <Input
                          id="edit-pay-ref"
                          placeholder="Auto-generated if left blank"
                          value={editPayRef}
                          onChange={(e) => setEditPayRef(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="edit-pay-notes" className="text-xs font-semibold">
                          Notes (Optional)
                        </Label>
                        <Input
                          id="edit-pay-notes"
                          placeholder="e.g. 50% council instalment"
                          value={editPayNotes}
                          onChange={(e) => setEditPayNotes(e.target.value)}
                        />
                      </div>
                    </div>

                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setEditRecordId(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        className="bg-[#0D203B] text-white hover:bg-[#17335C]"
                      >
                        Save Payment
                      </Button>
                    </DialogFooter>
                  </form>
                </>
              );
            })()}
        </DialogContent>
      </Dialog>

      {/* Add Income Record Dialog */}
      <Dialog
        open={addIncomeOpen}
        onOpenChange={(open) => {
          setAddIncomeOpen(open);
          if (!open) setAddIncomeError(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[#0D203B]">Add Rent Income Record</DialogTitle>
            <DialogDescription>
              Manually create a rent income record for a council placement or private tenancy.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddIncomeSubmit} className="space-y-4">
            {addIncomeError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {addIncomeError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="add-payer-type" className="text-xs font-semibold">
                  Payer Type *
                </Label>
                <select
                  id="add-payer-type"
                  value={addPayerType}
                  onChange={(e) => setAddPayerType(e.target.value as "Council" | "Tenant")}
                  className={selectClass}
                >
                  <option value="Council">Council</option>
                  <option value="Tenant">Tenant</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="add-payer-name" className="text-xs font-semibold">
                  {addPayerType === "Council" ? "Council Name *" : "Tenant Name *"}
                </Label>
                <Input
                  id="add-payer-name"
                  placeholder={
                    addPayerType === "Council"
                      ? "e.g. London Borough Council"
                      : "e.g. John Smith"
                  }
                  value={addPayerName}
                  onChange={(e) => setAddPayerName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="add-property" className="text-xs font-semibold">
                  Property *
                </Label>
                <select
                  id="add-property"
                  value={addPropertyId}
                  onChange={(e) => setAddPropertyId(e.target.value)}
                  className={selectClass}
                >
                  {FINANCE_PROPERTIES.map((p) => (
                    <option key={p.propertyId} value={p.propertyId}>
                      {p.propertyName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="add-unit" className="text-xs font-semibold">
                  Unit / Room
                </Label>
                <Input
                  id="add-unit"
                  placeholder="e.g. Unit 1, Room 2"
                  value={addUnitName}
                  onChange={(e) => setAddUnitName(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="add-period" className="text-xs font-semibold">
                  Rent Period *
                </Label>
                <Input
                  id="add-period"
                  placeholder="e.g. December 2026"
                  value={addRentPeriod}
                  onChange={(e) => setAddRentPeriod(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="add-due-date" className="text-xs font-semibold">
                  Due Date *
                </Label>
                <Input
                  id="add-due-date"
                  type="date"
                  value={addDueDate}
                  onChange={(e) => setAddDueDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="add-amount-due" className="text-xs font-semibold">
                  Amount Due (£) *
                </Label>
                <Input
                  id="add-amount-due"
                  type="number"
                  step="0.01"
                  min={0.01}
                  placeholder="e.g. 1200"
                  value={addAmountDue}
                  onChange={(e) => setAddAmountDue(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="add-amount-paid" className="text-xs font-semibold">
                  Initial Amount Received (£)
                </Label>
                <Input
                  id="add-amount-paid"
                  type="number"
                  step="0.01"
                  min={0}
                  placeholder="0"
                  value={addAmountPaid}
                  onChange={(e) => setAddAmountPaid(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddIncomeOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#0D203B] text-white hover:bg-[#17335C]"
              >
                Save Income Record
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SummaryMetricCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-center gap-4 rounded-xl border border-[#E5E0D8] bg-white px-6 py-5 shadow-xs">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F4EFE6]">
        {icon}
      </div>
      <div>
        <p className="text-xs font-semibold text-[#666666]">{label}</p>
        <p className="mt-0.5 text-2xl font-bold tracking-tight text-[#222222]">
          {value}
        </p>
      </div>
    </div>
  );
}
