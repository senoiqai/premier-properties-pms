"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Coins,
  Download,
  Eye,
  FileSpreadsheet,
  Paperclip,
  Pencil,
  Plus,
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
import {
  DocumentPreviewDialog,
  type PreviewDocumentData,
} from "@/features/properties/shared/document-preview-dialog";
import {
  exportRowsToCsv,
  triggerMockPdfDownload,
} from "@/features/properties/shared/download-helper";
import { SafePropertyLink } from "@/features/properties/shared/safe-property-link";
import {
  FinanceNavTabs,
  FinanceStatusBadge,
} from "@/features/finance/components/finance-shared";
import { useFinanceStore } from "@/features/finance/context/finance-store-context";
import {
  EXPENSE_CATEGORIES,
  FINANCE_BRANCHES,
  FINANCE_LANDLORDS,
  FINANCE_PROPERTIES,
  calcExpenseVat,
  formatGbp,
  formatUkDate,
  isWithinDateRange,
  roundCurrency,
  type DateRangePreset,
  type ExpenseCategory,
  type ExpenseRecord,
} from "@/features/finance/data/finance-module-data";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 5;
const ACCEPTED_EXTS = [".pdf", ".jpg", ".jpeg", ".png"];
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ExpensesView() {
  const searchParams = useSearchParams();
  const { expenseRecords, addExpense, updateExpense } = useFinanceStore();

  // Filter draft & applied state
  const [datePresetDraft, setDatePresetDraft] =
    useState<DateRangePreset>("apr_nov_2026");
  const [branchDraft, setBranchDraft] = useState("All");
  const [propertyDraft, setPropertyDraft] = useState("All");
  const [landlordDraft, setLandlordDraft] = useState("All");
  const [categoryDraft, setCategoryDraft] = useState("All");
  const [statusDraft, setStatusDraft] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const [appliedDatePreset, setAppliedDatePreset] =
    useState<DateRangePreset>("apr_nov_2026");
  const [appliedBranch, setAppliedBranch] = useState("All");
  const [appliedProperty, setAppliedProperty] = useState("All");
  const [appliedLandlord, setAppliedLandlord] = useState("All");
  const [appliedCategory, setAppliedCategory] = useState("All");
  const [appliedStatus, setAppliedStatus] = useState("All");
  const [page, setPage] = useState(1);

  // Modals
  const [formOpen, setFormOpen] = useState(
    () => searchParams.get("action") === "new"
  );
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [viewingExpenseId, setViewingExpenseId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<PreviewDocumentData | null>(null);

  // Add / Edit Expense Form state
  const [formState, setFormState] = useState({
    expenseDate: "2026-12-05",
    category: "Contractor Repair" as ExpenseCategory,
    description: "",
    propertyId: FINANCE_PROPERTIES[0].propertyId,
    unitName: "",
    contractorOrPayee: "",
    linkedMaintenanceJobId: "",
    linkedComplianceRecordId: "",
    netAmount: "",
    vatRate: "0.2",
    status: "Unpaid" as ExpenseRecord["status"],
    paymentDate: "",
    paymentReference: "",
    notes: "",
  });
  const [uploadedAttachment, setUploadedAttachment] = useState<{
    name: string;
    size: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const viewingExpense = useMemo(
    () => expenseRecords.find((e) => e.id === viewingExpenseId) ?? null,
    [expenseRecords, viewingExpenseId]
  );

  const selectedFormProperty = useMemo(
    () =>
      FINANCE_PROPERTIES.find((p) => p.propertyId === formState.propertyId) ??
      FINANCE_PROPERTIES[0],
    [formState.propertyId]
  );

  const liveVatSummary = useMemo(() => {
    const net = Number(formState.netAmount);
    const rate = Number(formState.vatRate);
    if (Number.isNaN(net) || net < 0) {
      return { net: 0, vatAmount: 0, grossAmount: 0 };
    }
    const { vatAmount, grossAmount } = calcExpenseVat(net, rate);
    return { net: roundCurrency(net), vatAmount, grossAmount };
  }, [formState.netAmount, formState.vatRate]);

  const handleApply = (e?: React.FormEvent) => {
    e?.preventDefault();
    setAppliedDatePreset(datePresetDraft);
    setAppliedBranch(branchDraft);
    setAppliedProperty(propertyDraft);
    setAppliedLandlord(landlordDraft);
    setAppliedCategory(categoryDraft);
    setAppliedStatus(statusDraft);
    setPage(1);
  };

  const handleReset = () => {
    setDatePresetDraft("apr_nov_2026");
    setBranchDraft("All");
    setPropertyDraft("All");
    setLandlordDraft("All");
    setCategoryDraft("All");
    setStatusDraft("All");
    setAppliedDatePreset("apr_nov_2026");
    setAppliedBranch("All");
    setAppliedProperty("All");
    setAppliedLandlord("All");
    setAppliedCategory("All");
    setAppliedStatus("All");
    setSearchQuery("");
    setPage(1);
  };

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenseRecords.filter((exp) => {
      if (appliedBranch !== "All" && exp.branch !== appliedBranch) return false;
      if (appliedProperty !== "All" && exp.propertyId !== appliedProperty) return false;
      if (appliedLandlord !== "All" && exp.landlordName !== appliedLandlord) return false;
      if (appliedCategory !== "All" && exp.category !== appliedCategory) return false;
      if (appliedStatus !== "All" && exp.status !== appliedStatus) return false;
      if (!isWithinDateRange(exp.expenseDate, appliedDatePreset, "", "")) return false;

      if (q) {
        const hay = [
          exp.description,
          exp.category,
          exp.propertyName,
          exp.unitName ?? "",
          exp.contractorOrPayee,
          exp.landlordName,
          exp.paymentReference ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    expenseRecords,
    appliedBranch,
    appliedProperty,
    appliedLandlord,
    appliedCategory,
    appliedStatus,
    appliedDatePreset,
    searchQuery,
  ]);

  const kpis = useMemo(() => {
    let total = 0;
    let paid = 0;
    let unpaid = 0;
    for (const exp of filteredExpenses) {
      total += exp.grossAmount;
      if (exp.status === "Paid / Receipted") paid += exp.grossAmount;
      else unpaid += exp.grossAmount;
    }
    return {
      total: roundCurrency(total),
      paid: roundCurrency(paid),
      unpaid: roundCurrency(unpaid),
    };
  }, [filteredExpenses]);

  const totalItems = filteredExpenses.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = filteredExpenses.slice(startIdx, startIdx + PAGE_SIZE);

  const openAddModal = () => {
    setEditingExpenseId(null);
    setFormState({
      expenseDate: "2026-12-05",
      category: "Contractor Repair",
      description: "",
      propertyId: FINANCE_PROPERTIES[0].propertyId,
      unitName: "",
      contractorOrPayee: "",
      linkedMaintenanceJobId: "",
      linkedComplianceRecordId: "",
      netAmount: "",
      vatRate: "0.2",
      status: "Unpaid",
      paymentDate: "",
      paymentReference: "",
      notes: "",
    });
    setUploadedAttachment(null);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (exp: ExpenseRecord) => {
    setViewingExpenseId(null);
    setEditingExpenseId(exp.id);
    setFormState({
      expenseDate: exp.expenseDate,
      category: exp.category,
      description: exp.description,
      propertyId: exp.propertyId,
      unitName: exp.unitName ?? "",
      contractorOrPayee: exp.contractorOrPayee,
      linkedMaintenanceJobId: exp.linkedMaintenanceJobId ?? "",
      linkedComplianceRecordId: exp.linkedComplianceRecordId ?? "",
      netAmount: String(exp.netAmount),
      vatRate: String(exp.vatRate),
      status: exp.status,
      paymentDate: exp.paymentDate ?? "",
      paymentReference: exp.paymentReference ?? "",
      notes: exp.notes ?? "",
    });
    setUploadedAttachment(
      exp.attachmentName
        ? { name: exp.attachmentName, size: exp.attachmentSize ?? "350 KB" }
        : null
    );
    setFormError(null);
    setFormOpen(true);
  };

  const handleAttachmentPick = (file: File | null) => {
    setFormError(null);
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!ACCEPTED_EXTS.some((ext) => lower.endsWith(ext))) {
      setFormError("Unsupported attachment format. Use PDF, JPG, or PNG.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setFormError("Attachment exceeds the 20 MB maximum size.");
      return;
    }
    setUploadedAttachment({ name: file.name, size: formatFileSize(file.size) });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formState.expenseDate) {
      setFormError("Expense Date is required.");
      return;
    }
    if (!formState.description.trim()) {
      setFormError("Description is required.");
      return;
    }
    if (!formState.contractorOrPayee.trim()) {
      setFormError("Landlord / Contractor payee is required.");
      return;
    }
    const netNum = Number(formState.netAmount);
    if (!formState.netAmount.trim() || Number.isNaN(netNum) || netNum <= 0) {
      setFormError("Enter a valid positive Net Amount.");
      return;
    }

    const payload = {
      expenseDate: formState.expenseDate,
      category: formState.category,
      description: formState.description,
      propertyId: formState.propertyId,
      unitName: formState.unitName || undefined,
      contractorOrPayee: formState.contractorOrPayee,
      linkedMaintenanceJobId: formState.linkedMaintenanceJobId || undefined,
      linkedComplianceRecordId: formState.linkedComplianceRecordId || undefined,
      netAmount: netNum,
      vatRate: Number(formState.vatRate),
      status: formState.status,
      paymentDate: formState.paymentDate || undefined,
      paymentReference: formState.paymentReference || undefined,
      notes: formState.notes || undefined,
      attachmentName: uploadedAttachment?.name,
      attachmentSize: uploadedAttachment?.size,
    };

    const result = editingExpenseId
      ? updateExpense(editingExpenseId, payload)
      : addExpense(payload);

    if (!result.ok) {
      setFormError(result.error ?? "Unable to save expense.");
      return;
    }

    toast.success(
      editingExpenseId
        ? "Expense updated — previous values preserved in Audit History (Mock preview)"
        : "Expense added (Mock preview)"
    );
    setFormOpen(false);
  };

  const openAttachmentPreview = (exp: ExpenseRecord) => {
    if (!exp.attachmentName) return;
    setPreviewDoc({
      name: exp.attachmentName,
      category: exp.category,
      fileSize: exp.attachmentSize ?? "320 KB",
      subtitle: `${exp.propertyName} · ${exp.contractorOrPayee}`,
      metadata: [
        { label: "Description", value: exp.description },
        { label: "Date", value: formatUkDate(exp.expenseDate) },
        { label: "Net Amount", value: formatGbp(exp.netAmount, true) },
        { label: "VAT", value: formatGbp(exp.vatAmount, true) },
        { label: "Gross Amount", value: formatGbp(exp.grossAmount, true) },
        { label: "Payment Status", value: exp.status },
      ],
    });
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      "premier_properties_expenses.csv",
      [
        "Date",
        "Category",
        "Description",
        "Property / Unit",
        "Landlord / Contractor",
        "Net Amount (GBP)",
        "VAT (GBP)",
        "Gross Amount (GBP)",
        "Payment Status",
        "Attachment",
      ],
      filteredExpenses.map((e) => [
        formatUkDate(e.expenseDate),
        e.category,
        e.description,
        e.unitName ? `${e.propertyName} / ${e.unitName}` : e.propertyName,
        e.contractorOrPayee,
        e.netAmount.toFixed(2),
        e.vatAmount.toFixed(2),
        e.grossAmount.toFixed(2),
        e.status,
        e.attachmentName ?? "—",
      ])
    );
    toast.success(`Exported ${filteredExpenses.length} expense records to CSV`);
  };

  const selectClass =
    "h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#4B5563] focus:border-[#0D203B] focus:outline-none focus:ring-2 focus:ring-[#0D203B]/15";

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#222222]">
            Expenses &amp; Maintenance
          </h1>
          <p className="mt-0.5 text-sm text-[#666666]">
            Track property expenses, maintenance costs and outstanding payments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={openAddModal}
            className="h-9 rounded-lg bg-[#B89256] px-4 text-xs font-semibold text-white hover:bg-[#A47E44]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Expense
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleExportCsv}
            className="h-9 rounded-lg border-[#DCD6CC] bg-white px-3.5 text-xs font-semibold text-[#222222] hover:bg-[#FAF8F4]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Main 4 Finance Module Tabs */}
      <FinanceNavTabs />

      {/* Filters Card */}
      <form
        onSubmit={handleApply}
        className="space-y-3 rounded-xl border border-[#E5E0D8] bg-white px-5 py-4 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
          <div className="space-y-1 lg:col-span-2">
            <label htmlFor="ex-date" className="block text-xs font-medium text-[#222222]">
              Date Range
            </label>
            <select
              id="ex-date"
              value={datePresetDraft}
              onChange={(e) => setDatePresetDraft(e.target.value as DateRangePreset)}
              className={selectClass}
            >
              <option value="apr_nov_2026">01 Apr – 30 Nov 2026</option>
              <option value="q4_2026">Q4 2026</option>
              <option value="nov_2026">Nov 2026</option>
              <option value="all_2026">Full Year 2026</option>
            </select>
          </div>

          <div className="space-y-1 lg:col-span-2">
            <label htmlFor="ex-branch" className="block text-xs font-medium text-[#222222]">
              Branch
            </label>
            <select
              id="ex-branch"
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

          <div className="space-y-1 lg:col-span-2">
            <label htmlFor="ex-property" className="block text-xs font-medium text-[#222222]">
              Property
            </label>
            <select
              id="ex-property"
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

          <div className="space-y-1 lg:col-span-2">
            <label htmlFor="ex-landlord" className="block text-xs font-medium text-[#222222]">
              Landlord
            </label>
            <select
              id="ex-landlord"
              value={landlordDraft}
              onChange={(e) => setLandlordDraft(e.target.value)}
              className={selectClass}
            >
              <option value="All">All Landlords</option>
              {FINANCE_LANDLORDS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1 lg:col-span-2">
            <label htmlFor="ex-status" className="block text-xs font-medium text-[#222222]">
              Payment Status
            </label>
            <select
              id="ex-status"
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value)}
              className={selectClass}
            >
              <option value="All">All Statuses</option>
              <option value="Paid / Receipted">Paid / Receipted</option>
              <option value="Pending">Pending</option>
              <option value="Unpaid">Unpaid</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>

          <div className="flex items-center gap-2 lg:col-span-2 lg:justify-end">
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

        {/* Search + Category Filter Row */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F98]"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Search expenses"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by description, property, or contractor..."
              className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white pl-9 pr-3 text-sm text-[#222222] placeholder:text-[#9CA3AF] focus:border-[#0D203B] focus:outline-none focus:ring-2 focus:ring-[#0D203B]/15"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              aria-label="Filter by expense category"
              value={categoryDraft}
              onChange={(e) => {
                setCategoryDraft(e.target.value);
                setAppliedCategory(e.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="All">All Expense Categories</option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </form>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <ExpenseKpiCard
          icon={<Coins className="h-7 w-7 text-[#0D203B]" aria-hidden="true" />}
          label="Total Expenses"
          value={formatGbp(kpis.total)}
        />
        <ExpenseKpiCard
          icon={<CheckCircle2 className="h-7 w-7 text-[#16A34A]" aria-hidden="true" />}
          label="Paid"
          value={formatGbp(kpis.paid)}
        />
        <ExpenseKpiCard
          icon={<AlertCircle className="h-7 w-7 text-[#DC2626]" aria-hidden="true" />}
          label="Unpaid"
          value={formatGbp(kpis.unpaid)}
        />
      </div>

      {/* Expense & Maintenance Records Table */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#222222]">
          Expense &amp; Maintenance Records Table
        </h2>

        {pageItems.length === 0 ? (
          <EmptyState
            icon={<Coins className="h-6 w-6" />}
            title="No expense records match your filters"
            description="Try resetting your filters or add a new property expense."
            action={
              <Button variant="outline" onClick={handleReset}>
                Reset Filters
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F3F4F6] text-[#222222]">
                  <th className="px-3.5 py-3 font-semibold">Date</th>
                  <th className="px-3 py-3 font-semibold">Category</th>
                  <th className="px-3 py-3 font-semibold">Description</th>
                  <th className="px-3 py-3 text-center font-semibold">Property / Unit</th>
                  <th className="px-3 py-3 text-center font-semibold">
                    Landlord / Contractor
                  </th>
                  <th className="px-3 py-3 text-right font-semibold">Net Amount</th>
                  <th className="px-3 py-3 text-right font-semibold">VAT</th>
                  <th className="px-3 py-3 text-center font-semibold">Payment Status</th>
                  <th className="px-3 py-3 text-center font-semibold">Attachment</th>
                  <th className="px-3 py-3 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {pageItems.map((exp) => (
                  <tr key={exp.id} className="transition-colors hover:bg-[#FAF8F4]">
                    <td className="px-3.5 py-3.5 whitespace-nowrap text-[#222222]">
                      {formatUkDate(exp.expenseDate)}
                    </td>
                    <td className="px-3 py-3.5 font-medium text-[#222222]">
                      {exp.category}
                    </td>
                    <td className="px-3 py-3.5 text-[#222222]">{exp.description}</td>
                    <td className="px-3 py-3.5 text-center text-[#222222]">
                      {exp.unitName
                        ? `${exp.propertyName} / ${exp.unitName}`
                        : exp.propertyName}
                    </td>
                    <td className="px-3 py-3.5 text-center text-[#666666]">
                      {exp.contractorOrPayee}
                    </td>
                    <td className="px-3 py-3.5 text-right font-medium text-[#222222] whitespace-nowrap">
                      {formatGbp(exp.netAmount, true)}
                    </td>
                    <td className="px-3 py-3.5 text-right text-[#666666] whitespace-nowrap">
                      {formatGbp(exp.vatAmount, true)}
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      <FinanceStatusBadge status={exp.status} />
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      {exp.attachmentName ? (
                        <button
                          type="button"
                          onClick={() => openAttachmentPreview(exp)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#0D203B] underline underline-offset-2 hover:text-[#B89256] cursor-pointer"
                        >
                          <Paperclip className="h-3 w-3" aria-hidden="true" />
                          {exp.attachmentName}
                        </button>
                      ) : (
                        <span className="text-xs text-[#9CA3AF]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => setViewingExpenseId(exp.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] hover:text-[#0D203B] cursor-pointer"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          View
                        </button>
                        <PermissionGate permission="finance:write">
                          <button
                            type="button"
                            onClick={() => openEditModal(exp)}
                            aria-label={`Edit expense ${exp.description}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#0D203B] hover:text-[#B89256] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                        </PermissionGate>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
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

      {/* Expense Details Modal */}
      <Dialog
        open={viewingExpense !== null}
        onOpenChange={(open) => !open && setViewingExpenseId(null)}
      >
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          {viewingExpense && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  <span>{viewingExpense.description}</span>
                  <FinanceStatusBadge status={viewingExpense.status} />
                </DialogTitle>
                <DialogDescription>
                  {viewingExpense.category} · {formatUkDate(viewingExpense.expenseDate)} ·{" "}
                  {viewingExpense.contractorOrPayee}
                </DialogDescription>
              </DialogHeader>

              {/* Separate Net / VAT / Gross Summary */}
              <div className="grid grid-cols-3 gap-3 rounded-xl border border-[#E5E0D8] bg-[#FAF8F4] p-4 text-center">
                <div>
                  <p className="text-xs text-[#666666]">Net Amount</p>
                  <p className="mt-1 text-base font-bold text-[#222222]">
                    {formatGbp(viewingExpense.netAmount, true)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#666666]">
                    VAT ({Math.round(viewingExpense.vatRate * 100)}%)
                  </p>
                  <p className="mt-1 text-base font-bold text-[#222222]">
                    {formatGbp(viewingExpense.vatAmount, true)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#666666]">Gross Amount</p>
                  <p className="mt-1 text-base font-bold text-[#0D203B]">
                    {formatGbp(viewingExpense.grossAmount, true)}
                  </p>
                </div>
              </div>

              <dl className="divide-y divide-[#EEF0F4] text-sm">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#666666]">Property / Unit</dt>
                  <dd className="font-medium text-[#0D203B]">
                    <SafePropertyLink
                      reference={{ propertyName: viewingExpense.propertyName }}
                      showUnlinkedBadge
                      className="hover:underline"
                      unresolvedClassName="justify-end font-medium text-[#252B35]"
                    >
                      {viewingExpense.unitName
                        ? `${viewingExpense.propertyName} / ${viewingExpense.unitName}`
                        : viewingExpense.propertyName}
                    </SafePropertyLink>
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#666666]">Landlord</dt>
                  <dd className="font-medium text-[#222222]">
                    {viewingExpense.landlordName}
                  </dd>
                </div>
                {viewingExpense.linkedMaintenanceJobId && (
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[#666666]">Linked Maintenance Job</dt>
                    <dd>
                      <Link
                        href={`/maintenance/${viewingExpense.linkedMaintenanceJobId}`}
                        className="font-semibold text-[#0D203B] underline underline-offset-2"
                      >
                        {viewingExpense.linkedMaintenanceJobId.toUpperCase()}
                      </Link>
                    </dd>
                  </div>
                )}
                {viewingExpense.linkedComplianceRecordId && (
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[#666666]">Linked Compliance Record</dt>
                    <dd>
                      <Link
                        href={`/compliance/${viewingExpense.linkedComplianceRecordId}`}
                        className="font-semibold text-[#0D203B] underline underline-offset-2"
                      >
                        {viewingExpense.linkedComplianceRecordId.toUpperCase()}
                      </Link>
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#666666]">Payment Date</dt>
                  <dd className="text-[#222222]">
                    {formatUkDate(viewingExpense.paymentDate)}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#666666]">Payment Reference</dt>
                  <dd className="text-[#222222]">
                    {viewingExpense.paymentReference ?? "—"}
                  </dd>
                </div>
                {viewingExpense.notes && (
                  <div className="space-y-1 py-2.5">
                    <dt className="text-[#666666]">Notes</dt>
                    <dd className="text-xs text-[#222222]">{viewingExpense.notes}</dd>
                  </div>
                )}
              </dl>

              {viewingExpense.attachmentName && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-2 font-medium text-[#222222]">
                    <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                    {viewingExpense.attachmentName}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openAttachmentPreview(viewingExpense)}
                      className="h-7 text-xs"
                    >
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      Preview
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        triggerMockPdfDownload(
                          viewingExpense.attachmentName ?? "expense_receipt.pdf",
                          `Expense Attachment — ${viewingExpense.description}`,
                          [
                            `Payee: ${viewingExpense.contractorOrPayee}`,
                            `Net: ${formatGbp(viewingExpense.netAmount, true)}`,
                            `VAT: ${formatGbp(viewingExpense.vatAmount, true)}`,
                            `Gross: ${formatGbp(viewingExpense.grossAmount, true)}`,
                          ]
                        );
                        toast.success(`Downloaded ${viewingExpense.attachmentName}`);
                      }}
                      className="h-7 text-xs"
                    >
                      <Download className="h-3 w-3" aria-hidden="true" />
                      Download
                    </Button>
                  </div>
                </div>
              )}

              {/* Audit History (Preserves Previous Values When Edited) */}
              {viewingExpense.auditHistory.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-[#222222]">Audit History</h3>
                  <ul className="divide-y divide-[#EEF0F4] rounded-lg border border-[#EEF0F4] text-xs">
                    {viewingExpense.auditHistory.map((item) => (
                      <li key={item.id} className="px-3.5 py-2.5">
                        <div className="flex justify-between gap-2">
                          <span className="font-semibold text-[#222222]">{item.actor}</span>
                          <span className="text-[#666666]">{item.timestamp}</span>
                        </div>
                        <p className="mt-0.5 text-[#222222]">{item.summary}</p>
                        {item.previousSnapshot && (
                          <p className="mt-1 rounded bg-[#FAF8F4] px-2 py-1 text-[11px] text-[#666666]">
                            Previous: {item.previousSnapshot}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <DialogFooter>
                <Button variant="outline" onClick={() => setViewingExpenseId(null)}>
                  Close
                </Button>
                <Button
                  type="button"
                  onClick={() => openEditModal(viewingExpense)}
                  className="bg-[#0D203B] text-white hover:bg-[#17335C]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit Expense
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Add / Edit Expense Modal (All 15 Fields + Live VAT Calculation) */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingExpenseId ? "Edit Expense Record" : "Add Expense"}
            </DialogTitle>
            <DialogDescription>
              {editingExpenseId
                ? "Editing this expense automatically preserves its previous values in the audit history."
                : "Record a property expense or maintenance invoice with automatic VAT calculation."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="ef-date">Expense Date *</Label>
                <Input
                  id="ef-date"
                  type="date"
                  value={formState.expenseDate}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, expenseDate: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ef-category">Category *</Label>
                <select
                  id="ef-category"
                  value={formState.category}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      category: e.target.value as ExpenseCategory,
                    }))
                  }
                  className={selectClass}
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="ef-desc">Description *</Label>
                <Input
                  id="ef-desc"
                  placeholder="e.g. Boiler repair and annual service"
                  value={formState.description}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, description: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ef-prop">Property *</Label>
                <select
                  id="ef-prop"
                  value={formState.propertyId}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      propertyId: e.target.value,
                      unitName: "",
                    }))
                  }
                  className={selectClass}
                >
                  {FINANCE_PROPERTIES.map((p) => (
                    <option key={p.propertyId} value={p.propertyId}>
                      {p.propertyName} ({p.branch})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="ef-unit">Unit (Optional)</Label>
                <select
                  id="ef-unit"
                  value={formState.unitName}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, unitName: e.target.value }))
                  }
                  className={selectClass}
                >
                  <option value="">Whole Property</option>
                  {selectedFormProperty.units.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="ef-payee">Landlord / Contractor *</Label>
                <Input
                  id="ef-payee"
                  placeholder="e.g. FixRight Maintenance Ltd"
                  value={formState.contractorOrPayee}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, contractorOrPayee: e.target.value }))
                  }
                />
              </div>

              {/* Net Amount + VAT Rate + Auto-Calculated VAT & Gross */}
              <div className="space-y-1">
                <Label htmlFor="ef-net">Net Amount (£) *</Label>
                <Input
                  id="ef-net"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  value={formState.netAmount}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, netAmount: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ef-vat-rate">VAT Rate</Label>
                <select
                  id="ef-vat-rate"
                  value={formState.vatRate}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, vatRate: e.target.value }))
                  }
                  className={selectClass}
                >
                  <option value="0.2">20% (Standard UK VAT)</option>
                  <option value="0.05">5% (Reduced Rate)</option>
                  <option value="0">0% (Exempt / No VAT)</option>
                </select>
              </div>

              {/* Live VAT Breakdown Box */}
              <div className="grid grid-cols-3 gap-2 rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] px-3 py-2.5 text-center sm:col-span-2">
                <div>
                  <span className="block text-[11px] text-[#666666]">Net Amount</span>
                  <span className="text-sm font-bold text-[#222222]">
                    {formatGbp(liveVatSummary.net, true)}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#666666]">VAT Amount</span>
                  <span className="text-sm font-bold text-[#222222]">
                    {formatGbp(liveVatSummary.vatAmount, true)}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#666666]">Gross Amount</span>
                  <span className="text-sm font-bold text-[#0D203B]">
                    {formatGbp(liveVatSummary.grossAmount, true)}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="ef-status">Payment Status *</Label>
                <select
                  id="ef-status"
                  value={formState.status}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      status: e.target.value as ExpenseRecord["status"],
                    }))
                  }
                  className={selectClass}
                >
                  <option value="Unpaid">Unpaid</option>
                  <option value="Pending">Pending</option>
                  <option value="Paid / Receipted">Paid / Receipted</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="ef-pay-date">
                  Payment Date {formState.status === "Paid / Receipted" ? "*" : "(Optional)"}
                </Label>
                <Input
                  id="ef-pay-date"
                  type="date"
                  value={formState.paymentDate}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, paymentDate: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ef-pay-ref">
                  Payment Reference{" "}
                  {formState.status === "Paid / Receipted" ? "*" : "(Optional)"}
                </Label>
                <Input
                  id="ef-pay-ref"
                  placeholder="e.g. EXP-20261205-01"
                  value={formState.paymentReference}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, paymentReference: e.target.value }))
                  }
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ef-job-link">Linked Maintenance Job (Optional)</Label>
                <Input
                  id="ef-job-link"
                  placeholder="e.g. mj-0128"
                  value={formState.linkedMaintenanceJobId}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      linkedMaintenanceJobId: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="ef-notes">Notes (Optional)</Label>
                <textarea
                  id="ef-notes"
                  rows={2}
                  value={formState.notes}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, notes: e.target.value }))
                  }
                  placeholder="Optional invoice notes or breakdown..."
                  className="w-full rounded-lg border border-[#DCD6CC] bg-white px-3 py-2 text-sm text-[#222222] focus:border-[#0D203B] focus:outline-none focus:ring-2 focus:ring-[#0D203B]/15"
                />
              </div>

              {/* Attachment Upload */}
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Attachment Upload (Receipt / Invoice)</Label>
                <label
                  htmlFor="ef-file"
                  className="flex items-center justify-center gap-2.5 rounded-lg border border-dashed border-[#C9C1B4] bg-[#FAF8F4] px-4 py-4 text-xs text-[#222222] hover:bg-[#F4EFE6] cursor-pointer"
                >
                  <input
                    id="ef-file"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => handleAttachmentPick(e.target.files?.[0] ?? null)}
                    className="sr-only"
                  />
                  <CloudUpload className="h-5 w-5 text-[#0D203B]" aria-hidden="true" />
                  <span>
                    {uploadedAttachment
                      ? `${uploadedAttachment.name} (${uploadedAttachment.size})`
                      : "Click to upload PDF, JPG, or PNG (Max 20 MB)"}
                  </span>
                </label>
              </div>
            </div>

            {formError && (
              <p className="text-xs font-medium text-[#DC2626]">{formError}</p>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#0D203B] text-white hover:bg-[#17335C]"
              >
                {editingExpenseId ? "Save Changes" : "Save Expense"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reusable Attachment Preview Modal */}
      <DocumentPreviewDialog
        document={previewDoc}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
      />
    </div>
  );
}

function ExpenseKpiCard({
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
