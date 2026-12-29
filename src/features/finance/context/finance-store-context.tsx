"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { apiRequest, IS_MOCK_MODE } from "@/lib/api-client";
import { financeService, propertiesService } from "@/services/api";
import {
  SAVED_INVOICE_BANK_ACCOUNTS,
  getInvoiceBranchBrand,
  resolveInvoiceBranchId,
  type CreatedInvoiceRecord,
  type InvoiceBankDetails,
  type InvoiceBranchId,
  type InvoiceLineItem,
  type InvoicePaymentStatus,
  type SavedBankAccountOption,
} from "@/features/finance/lib/invoice-branding";
import {
  mapApiExpenseToUi,
  mapApiPayoutToUi,
  mapApiRentToUi,
  mapUiPaymentMethodToApi,
} from "@/features/finance/lib/map-api-finance";
import {
  FINANCE_PROPERTIES,
  INITIAL_EXPENSE_RECORDS,
  INITIAL_LANDLORD_PAYOUTS,
  INITIAL_RENT_INCOME_RECORDS,
  calcExpenseVat,
  calcPayoutTotals,
  calcRentBalance,
  formatGbp,
  formatUkDate,
  roundCurrency,
  type ExpenseCategory,
  type ExpenseRecord,
  type FinanceBranch,
  type LandlordPayoutRecord,
  type PaymentMethod,
  type RentIncomeRecord,
} from "@/features/finance/data/finance-module-data";
import { useBranch } from "@/hooks/use-branch";

export interface RecordRentPaymentPayload {
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  reference: string;
  notes?: string;
}

export interface RecordPayoutPaymentPayload {
  paymentDate: string;
  paymentMethod: PaymentMethod;
  paymentReference: string;
}

export interface UpsertExpensePayload {
  expenseDate: string;
  category: ExpenseCategory;
  description: string;
  propertyId: string;
  unitName?: string;
  contractorOrPayee: string;
  linkedMaintenanceJobId?: string;
  linkedComplianceRecordId?: string;
  netAmount: number;
  vatRate: number;
  status: ExpenseRecord["status"];
  paymentDate?: string;
  paymentReference?: string;
  notes?: string;
  attachmentName?: string;
  attachmentSize?: string;
}

export interface CreateInvoiceLineItemInput {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateInvoicePayload {
  invoiceDate: string;
  dueDate: string;
  propertySource: "registered" | "custom";
  propertyId: string | null;
  propertyCode: string;
  propertyAddress: string;
  customPropertyName?: string | null;
  landlordId?: string | null;
  landlordName?: string | null;
  paymentStatus?: InvoicePaymentStatus;
  branchId: string;
  branchName?: string | null;
  reference: string;
  recipientName: string;
  recipientAddress: string;
  items: CreateInvoiceLineItemInput[];
  bankDetails: InvoiceBankDetails;
  saveCustomBankForSession?: boolean;
}

const INITIAL_CREATED_INVOICES: CreatedInvoiceRecord[] = [
  {
    id: "inv-seed-1401",
    reference: "INV-2026-1401",
    invoiceDate: "2026-12-10",
    dueDate: "2026-12-24",
    propertySource: "registered",
    propertyId: "prop-002",
    propertyCode: "P002",
    propertyAddress: "18 Oak Street, London E7 8JD",
    customPropertyName: null,
    landlordId: "l-000124",
    landlordName: "James Carter",
    paymentStatus: "Pending",
    branchId: "br-east",
    branchDisplayName: "Premier Properties Stratford",
    recipientName: "James Carter",
    recipientAddress: "48 Kensington Park Road, London, W11 3BU",
    items: [
      {
        description: "Monthly property management & compliance administration",
        quantity: 1,
        unitPrice: 240,
        amount: 240,
      },
      {
        description: "Boiler pressure inspection & minor valve replacement",
        quantity: 1,
        unitPrice: 145,
        amount: 145,
      },
    ],
    subtotal: 385,
    total: 385,
    bankDetails: {
      source: "saved",
      savedAccountId: SAVED_INVOICE_BANK_ACCOUNTS[0].id,
      label: SAVED_INVOICE_BANK_ACCOUNTS[0].label,
      accountName: SAVED_INVOICE_BANK_ACCOUNTS[0].accountName,
      bankName: SAVED_INVOICE_BANK_ACCOUNTS[0].bankName,
      sortCode: SAVED_INVOICE_BANK_ACCOUNTS[0].sortCode,
      accountNumber: SAVED_INVOICE_BANK_ACCOUNTS[0].accountNumber,
    },
    createdAt: "2026-12-10T10:15:00.000Z",
    persistenceMode: "session_preview",
  },
  {
    id: "inv-seed-1398",
    reference: "INV-2026-1398",
    invoiceDate: "2026-11-18",
    dueDate: "2026-12-02",
    propertySource: "custom",
    propertyId: null,
    propertyCode: "",
    propertyAddress: "External Property – 24 High Street, London",
    customPropertyName: "External Property – 24 High Street, London",
    landlordId: "l-000124",
    landlordName: "James Carter",
    paymentStatus: "Paid",
    branchId: "br-east",
    branchDisplayName: "Premier Properties Stratford",
    recipientName: "James Carter",
    recipientAddress: "48 Kensington Park Road, London, W11 3BU",
    items: [
      {
        description: "Pre-acquisition safety & damp survey coordination",
        quantity: 1,
        unitPrice: 275,
        amount: 275,
      },
    ],
    subtotal: 275,
    total: 275,
    bankDetails: {
      source: "saved",
      savedAccountId: SAVED_INVOICE_BANK_ACCOUNTS[0].id,
      label: SAVED_INVOICE_BANK_ACCOUNTS[0].label,
      accountName: SAVED_INVOICE_BANK_ACCOUNTS[0].accountName,
      bankName: SAVED_INVOICE_BANK_ACCOUNTS[0].bankName,
      sortCode: SAVED_INVOICE_BANK_ACCOUNTS[0].sortCode,
      accountNumber: SAVED_INVOICE_BANK_ACCOUNTS[0].accountNumber,
    },
    createdAt: "2026-11-18T14:30:00.000Z",
    persistenceMode: "session_preview",
  },
  {
    id: "inv-seed-1395",
    reference: "INV-2026-1395",
    invoiceDate: "2026-11-28",
    dueDate: "2026-12-12",
    propertySource: "registered",
    propertyId: "prop-003",
    propertyCode: "P003",
    propertyAddress: "78 Victoria Road, Essex CM1 1JR",
    customPropertyName: null,
    landlordId: "l-000125",
    landlordName: "Sarah Wilson",
    paymentStatus: "Overdue",
    branchId: "br-essex",
    branchDisplayName: "Aymont Property",
    recipientName: "Sarah Wilson",
    recipientAddress: "14 Chelmer Terrace, Chelmsford, CM1 1AA",
    items: [
      {
        description: "Annual Gas Safety Certificate (CP12) renewal",
        quantity: 1,
        unitPrice: 120,
        amount: 120,
      },
    ],
    subtotal: 120,
    total: 120,
    bankDetails: {
      source: "saved",
      savedAccountId: SAVED_INVOICE_BANK_ACCOUNTS[2].id,
      label: SAVED_INVOICE_BANK_ACCOUNTS[2].label,
      accountName: SAVED_INVOICE_BANK_ACCOUNTS[2].accountName,
      bankName: SAVED_INVOICE_BANK_ACCOUNTS[2].bankName,
      sortCode: SAVED_INVOICE_BANK_ACCOUNTS[2].sortCode,
      accountNumber: SAVED_INVOICE_BANK_ACCOUNTS[2].accountNumber,
    },
    createdAt: "2026-11-28T09:00:00.000Z",
    persistenceMode: "session_preview",
  },
];

export const RENT_PAYMENT_STATUS_OPTIONS: readonly RentIncomeRecord["status"][] = [
  "Paid / Receipted",
  "Part-paid",
  "Unreceipted",
  "Overdue",
  "Awaiting Council Payment",
] as const;

const RENT_STATUS_SESSION_KEY = "premier_pms_finance_rent_status_overrides_v1";
const RENT_STATUS_EVENT = "premier-pms:rent-status-updated";

function subscribeRentStatusOverrides(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(RENT_STATUS_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(RENT_STATUS_EVENT, handler);
  };
}

function getRentStatusOverridesSnapshot(): string {
  if (typeof window === "undefined") return "{}";
  try {
    return window.sessionStorage.getItem(RENT_STATUS_SESSION_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function getRentStatusOverridesServerSnapshot(): string {
  return "{}";
}

export interface UpdateRentPaymentStatusPayload {
  status: RentIncomeRecord["status"];
  manualConfirmation: boolean;
  note?: string;
}

export interface BulkMoneyReceivedPayload {
  paymentDate: string;
  method: PaymentMethod;
  notes?: string;
}

export interface UpdateRentRecordPaymentPayload {
  totalAmountReceived: number;
  paymentDate: string;
  method: PaymentMethod;
  reference?: string;
  notes?: string;
}

export interface AddRentIncomeRecordPayload {
  tenantOrCouncilName: string;
  payerType: "Tenant" | "Council";
  propertyId: string;
  propertyName: string;
  unitName: string;
  branch: FinanceBranch;
  landlordName?: string;
  rentPeriod: string;
  dueDate: string;
  amountDue: number;
  amountPaid?: number;
  paymentDate?: string;
  method?: PaymentMethod;
  reference?: string;
}

interface FinanceStoreContextValue {
  rentRecords: RentIncomeRecord[];
  payoutRecords: LandlordPayoutRecord[];
  expenseRecords: ExpenseRecord[];
  createdInvoices: CreatedInvoiceRecord[];
  savedBankAccounts: SavedBankAccountOption[];
  isDuplicatePaymentReference: (ref: string, ignoreRecordId?: string) => boolean;
  isDuplicateInvoiceReference: (ref: string) => boolean;
  createInvoice: (
    payload: CreateInvoicePayload
  ) => Promise<{ ok: boolean; invoice?: CreatedInvoiceRecord; error?: string }>;
  recordRentPayment: (
    rentId: string,
    payload: RecordRentPaymentPayload
  ) => Promise<{ ok: boolean; error?: string }>;
  bulkMarkRentMoneyReceived: (
    rentIds: string[],
    payload: BulkMoneyReceivedPayload
  ) => {
    ok: boolean;
    updatedCount: number;
    skippedCount: number;
    totalReceived: number;
    error?: string;
  };
  updateRentRecordPayment: (
    rentId: string,
    payload: UpdateRentRecordPaymentPayload
  ) => { ok: boolean; error?: string };
  addRentIncomeRecord: (
    payload: AddRentIncomeRecordPayload
  ) => { ok: boolean; record?: RentIncomeRecord; error?: string };
  updateRentPaymentStatus: (
    rentId: string,
    payload: UpdateRentPaymentStatusPayload
  ) => { ok: boolean; error?: string };
  recordPayoutPayment: (
    payoutId: string,
    payload: RecordPayoutPaymentPayload
  ) => { ok: boolean; error?: string };
  addExpense: (payload: UpsertExpensePayload) => { ok: boolean; error?: string };
  updateExpense: (
    expenseId: string,
    payload: UpsertExpensePayload
  ) => { ok: boolean; error?: string };
}

const FinanceStoreContext = createContext<FinanceStoreContextValue | null>(null);

function todayUkLabel(): string {
  const now = new Date();
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${String(now.getDate()).padStart(2, "0")} ${months[now.getMonth()]} ${now.getFullYear()}`;
}

export function FinanceStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { activeBranchId, hasBranchAssignment } = useBranch();
  const usingApi = !IS_MOCK_MODE;
  const [baseRentRecords, setRentRecords] = useState<RentIncomeRecord[]>(
    usingApi ? [] : INITIAL_RENT_INCOME_RECORDS
  );

  const overridesRaw = useSyncExternalStore(
    subscribeRentStatusOverrides,
    getRentStatusOverridesSnapshot,
    getRentStatusOverridesServerSnapshot
  );

  const rentRecords = useMemo<RentIncomeRecord[]>(() => {
    if (!overridesRaw || overridesRaw === "{}") return baseRentRecords;
    try {
      const overrides = JSON.parse(overridesRaw) as Record<
        string,
        RentIncomeRecord["status"]
      >;
      if (!overrides || typeof overrides !== "object") return baseRentRecords;
      const validSet = new Set<string>(RENT_PAYMENT_STATUS_OPTIONS);
      return baseRentRecords.map((rec) => {
        const next = overrides[rec.id];
        return next && validSet.has(next) ? { ...rec, status: next } : rec;
      });
    } catch {
      return baseRentRecords;
    }
  }, [baseRentRecords, overridesRaw]);
  const [payoutRecords, setPayoutRecords] = useState<LandlordPayoutRecord[]>(
    usingApi ? [] : INITIAL_LANDLORD_PAYOUTS
  );
  const [expenseRecords, setExpenseRecords] = useState<ExpenseRecord[]>(
    usingApi ? [] : INITIAL_EXPENSE_RECORDS
  );
  const [createdInvoices, setCreatedInvoices] = useState<CreatedInvoiceRecord[]>(
    usingApi ? [] : INITIAL_CREATED_INVOICES
  );
  const [savedBankAccounts, setSavedBankAccounts] = useState<SavedBankAccountOption[]>(
    SAVED_INVOICE_BANK_ACCOUNTS
  );
  const isSubmittingInvoiceRef = useRef(false);

  useEffect(() => {
    if (!usingApi || !hasBranchAssignment) return;
    let active = true;
    const branchId = activeBranchId === "all" ? undefined : activeBranchId;
    Promise.all([
      financeService.listRentIncome(branchId),
      financeService.listPayouts(branchId),
      financeService.listExpenses(branchId),
    ])
      .then(([rents, payouts, expenses]) => {
        if (!active) return;
        setRentRecords(rents.map(mapApiRentToUi));
        setPayoutRecords(payouts.map(mapApiPayoutToUi));
        setExpenseRecords(expenses.map(mapApiExpenseToUi));
        setCreatedInvoices(
          rents.map((r) => {
            const resolvedBranch = resolveInvoiceBranchId(
              activeBranchId === "all" ? "br-east" : activeBranchId,
              null
            );
            const brand = getInvoiceBranchBrand(resolvedBranch);
            return {
              id: r.id,
              reference: r.invoiceNumber,
              invoiceDate: r.dueDate,
              dueDate: r.dueDate,
              propertySource: r.propertyId ? "registered" : "custom",
              propertyId: r.propertyId || null,
              propertyCode: r.unitCode ?? "PROP",
              propertyAddress: r.propertyTitle,
              customPropertyName: r.propertyId ? null : r.propertyTitle,
              landlordId: null,
              landlordName: null,
              paymentStatus: r.status === "Paid" ? "Paid" : "Pending",
              branchId: resolvedBranch,
              branchDisplayName: brand.displayName,
              recipientName: r.tenantName,
              recipientAddress: r.propertyTitle,
              items: [
                {
                  description: `Rent / Fee — ${r.propertyTitle}`,
                  quantity: 1,
                  unitPrice: r.amountDue,
                  amount: r.amountDue,
                },
              ],
              subtotal: r.amountDue,
              total: r.amountDue,
              bankDetails: {
                source: "saved" as const,
                ...SAVED_INVOICE_BANK_ACCOUNTS[0],
              },
              createdAt: r.dueDate,
              persistenceMode: "api",
            };
          })
        );
      })
      .catch(() => {
        if (!active) return;
        setRentRecords([]);
        setPayoutRecords([]);
        setExpenseRecords([]);
        setCreatedInvoices([]);
      });
    return () => {
      active = false;
    };
  }, [usingApi, hasBranchAssignment, activeBranchId]);

  const isDuplicateInvoiceReference = useCallback(
    (ref: string): boolean => {
      const normalized = ref.trim().toLowerCase();
      if (!normalized) return false;
      const inCreated = createdInvoices.some(
        (inv) => inv.reference.trim().toLowerCase() === normalized
      );
      const inRent = rentRecords.some(
        (r) => r.invoiceNumber.trim().toLowerCase() === normalized
      );
      return inCreated || inRent;
    },
    [createdInvoices, rentRecords]
  );

  const createInvoice = useCallback(
    async (
      payload: CreateInvoicePayload
    ): Promise<{ ok: boolean; invoice?: CreatedInvoiceRecord; error?: string }> => {
      if (isSubmittingInvoiceRef.current) {
        return { ok: false, error: "An invoice save is already in progress." };
      }

      const reference = payload.reference.trim();
      if (!reference) {
        return { ok: false, error: "Invoice reference is required." };
      }
      if (isDuplicateInvoiceReference(reference)) {
        return {
          ok: false,
          error: `An invoice with reference "${reference}" already exists. Use a unique reference.`,
        };
      }
      if (!payload.items || payload.items.length === 0) {
        return { ok: false, error: "At least one invoice line item is required." };
      }

      const trimmedPropertyAddress = payload.propertyAddress.trim();
      if (!trimmedPropertyAddress) {
        return { ok: false, error: "Property address or custom property name is required." };
      }
      if (payload.propertySource === "registered" && !payload.propertyId) {
        return { ok: false, error: "Please select a registered property." };
      }

      const normalizedItems: InvoiceLineItem[] = [];
      for (let idx = 0; idx < payload.items.length; idx += 1) {
        const raw = payload.items[idx];
        const desc = raw.description.trim();
        if (!desc) {
          return { ok: false, error: `Line item ${idx + 1} requires a description.` };
        }
        if (!Number.isFinite(raw.quantity) || raw.quantity <= 0) {
          return { ok: false, error: `Line item ${idx + 1} quantity must be greater than 0.` };
        }
        if (!Number.isFinite(raw.unitPrice) || raw.unitPrice <= 0) {
          return { ok: false, error: `Line item ${idx + 1} unit price must be greater than £0.00.` };
        }
        const unitPrice = roundCurrency(raw.unitPrice);
        const amount = roundCurrency(raw.quantity * unitPrice);
        normalizedItems.push({
          description: desc,
          quantity: raw.quantity,
          unitPrice,
          amount,
        });
      }

      const subtotal = roundCurrency(
        normalizedItems.reduce((sum, item) => sum + item.amount, 0)
      );
      const total = subtotal;

      isSubmittingInvoiceRef.current = true;
      try {
        const resolvedBranchId: InvoiceBranchId = resolveInvoiceBranchId(
          payload.branchId,
          payload.branchName
        );
        const brand = getInvoiceBranchBrand(resolvedBranchId);

        let persistenceMode: CreatedInvoiceRecord["persistenceMode"] = "session_preview";
        let backendInvoiceNumber: string | undefined;
        let persistedId = `inv-created-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

        if (!IS_MOCK_MODE) {
          try {
            const apiResponse = await apiRequest<{ id: string; invoiceNumber?: string }>(
              "/invoices",
              {
                method: "POST",
                body: {
                  ...(payload.propertyId ? { propertyId: payload.propertyId } : {}),
                  ...(payload.propertySource === "custom"
                    ? { customPropertyName: trimmedPropertyAddress }
                    : {}),
                  invoiceType: "FEE",
                  payerType: "Tenant",
                  payerName: payload.recipientName.trim(),
                  dueDate: payload.dueDate,
                  paymentMethod: "Bank Transfer",
                  items: normalizedItems.map((item) => ({
                    description: item.description,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    taxRate: 0,
                  })),
                },
              }
            );
            persistenceMode = "api";
            persistedId = apiResponse.id ?? persistedId;
            backendInvoiceNumber = apiResponse.invoiceNumber;
          } catch (err) {
            const message =
              err instanceof Error
                ? err.message
                : "Backend invoice API rejected the request.";
            return { ok: false, error: message };
          }
        }

        const created: CreatedInvoiceRecord = {
          id: persistedId,
          reference,
          invoiceDate: payload.invoiceDate,
          dueDate: payload.dueDate,
          propertySource: payload.propertySource,
          propertyId: payload.propertySource === "custom" ? null : payload.propertyId,
          propertyCode: payload.propertySource === "custom" ? "" : payload.propertyCode,
          propertyAddress: trimmedPropertyAddress,
          customPropertyName:
            payload.propertySource === "custom" ? trimmedPropertyAddress : null,
          landlordId: payload.landlordId ?? null,
          landlordName: payload.landlordName ?? null,
          paymentStatus: payload.paymentStatus ?? "Pending",
          branchId: resolvedBranchId,
          branchDisplayName: brand.displayName,
          recipientName: payload.recipientName.trim(),
          recipientAddress: payload.recipientAddress.trim(),
          items: normalizedItems,
          subtotal,
          total,
          bankDetails: payload.bankDetails,
          createdAt: new Date().toISOString(),
          persistenceMode,
          backendInvoiceNumber,
        };

        setCreatedInvoices((prev) => [created, ...prev]);

        if (
          payload.bankDetails.source === "custom" &&
          payload.saveCustomBankForSession
        ) {
          const newSaved: SavedBankAccountOption = {
            id: `bank-custom-${Date.now()}`,
            branchId: resolvedBranchId,
            label: `${payload.bankDetails.accountName} (${payload.bankDetails.bankName})`,
            accountName: payload.bankDetails.accountName,
            bankName: payload.bankDetails.bankName,
            sortCode: payload.bankDetails.sortCode,
            accountNumber: payload.bankDetails.accountNumber,
          };
          setSavedBankAccounts((prev) => [newSaved, ...prev]);
        }

        return { ok: true, invoice: created };
      } finally {
        isSubmittingInvoiceRef.current = false;
      }
    },
    [isDuplicateInvoiceReference]
  );

  const isDuplicatePaymentReference = useCallback(
    (ref: string, ignoreRecordId?: string): boolean => {
      const normalized = ref.trim().toLowerCase();
      if (!normalized) return false;

      const inRent = rentRecords.some((r) =>
        r.paymentHistory.some((p) => p.reference.trim().toLowerCase() === normalized)
      );
      const inPayouts = payoutRecords.some(
        (p) =>
          p.id !== ignoreRecordId &&
          p.paymentReference?.trim().toLowerCase() === normalized
      );
      const inExpenses = expenseRecords.some(
        (e) =>
          e.id !== ignoreRecordId &&
          e.paymentReference?.trim().toLowerCase() === normalized
      );

      return inRent || inPayouts || inExpenses;
    },
    [rentRecords, payoutRecords, expenseRecords]
  );

  const recordRentPayment = useCallback(
    async (
      rentId: string,
      payload: RecordRentPaymentPayload
    ): Promise<{ ok: boolean; error?: string }> => {
      const target = rentRecords.find((r) => r.id === rentId);
      if (!target) return { ok: false, error: "Rent record not found." };

      const balance = calcRentBalance(target);
      if (payload.amount <= 0) {
        return { ok: false, error: "Payment amount must be greater than £0.00." };
      }
      if (payload.amount > balance) {
        return {
          ok: false,
          error: `Payment cannot exceed the outstanding balance of ${formatGbp(balance, true)}.`,
        };
      }
      if (!payload.paymentDate) {
        return { ok: false, error: "Payment date is required." };
      }
      if (!payload.reference.trim()) {
        return { ok: false, error: "Payment reference is required." };
      }
      if (isDuplicatePaymentReference(payload.reference)) {
        return {
          ok: false,
          error: `Duplicate payment reference "${payload.reference.trim()}" already exists.`,
        };
      }

      if (usingApi) {
        try {
          const updated = await financeService.recordPayment(rentId, payload.amount, {
            method: mapUiPaymentMethodToApi(payload.method),
            externalReference: payload.reference.trim(),
            idempotencyKey: `ui-rent-${rentId}-${payload.reference.trim()}`,
          });
          setRentRecords((prev) =>
            prev.map((rec) => (rec.id === rentId ? mapApiRentToUi(updated) : rec))
          );
          void financeService.listRentIncome(
            activeBranchId === "all" ? undefined : activeBranchId
          ).then((rents) => setRentRecords(rents.map(mapApiRentToUi)));
          return { ok: true };
        } catch (error) {
          return {
            ok: false,
            error:
              error instanceof Error ? error.message : "Failed to record payment via API",
          };
        }
      }

      const today = todayUkLabel();
      const nextPaid = roundCurrency(target.amountPaid + payload.amount);
      const remaining = roundCurrency(Math.max(0, target.amountDue - nextPaid));
      const nextStatus: RentIncomeRecord["status"] =
        remaining === 0 ? "Paid / Receipted" : "Part-paid";

      setRentRecords((prev) =>
        prev.map((rec) => {
          if (rec.id !== rentId) return rec;
          return {
            ...rec,
            amountPaid: nextPaid,
            status: nextStatus,
            paymentHistory: [
              {
                id: `${rec.id}-rp-${rec.paymentHistory.length + 1}`,
                paymentDate: payload.paymentDate,
                amount: roundCurrency(payload.amount),
                method: payload.method,
                reference: payload.reference.trim(),
                recordedBy: "Sarah Jenkins",
                notes: payload.notes?.trim() || undefined,
              },
              ...rec.paymentHistory,
            ],
            auditHistory: [
              {
                id: `${rec.id}-ra-${rec.auditHistory.length + 1}`,
                timestamp: today,
                actor: "Sarah Jenkins",
                summary:
                  remaining === 0
                    ? `Payment of ${formatGbp(payload.amount, true)} received (${payload.reference.trim()}). Invoice Paid / Receipted.`
                    : `Partial payment of ${formatGbp(payload.amount, true)} received (${payload.reference.trim()}). Remaining balance: ${formatGbp(remaining, true)}.`,
                previousSnapshot: `Previous Amount Paid: ${formatGbp(rec.amountPaid, true)} (${rec.status})`,
              },
              ...rec.auditHistory,
            ],
          };
        })
      );

      return { ok: true };
    },
    [rentRecords, isDuplicatePaymentReference, usingApi, activeBranchId]
  );

  const recordPayoutPayment = useCallback(
    (
      payoutId: string,
      payload: RecordPayoutPaymentPayload
    ): { ok: boolean; error?: string } => {
      const target = payoutRecords.find((p) => p.id === payoutId);
      if (!target) return { ok: false, error: "Payout record not found." };

      if (!payload.paymentDate) {
        return { ok: false, error: "Payment date is required before marking Paid." };
      }
      if (!payload.paymentReference.trim()) {
        return {
          ok: false,
          error: "Payment reference is required before marking Paid.",
        };
      }
      if (isDuplicatePaymentReference(payload.paymentReference, payoutId)) {
        return {
          ok: false,
          error: `Duplicate payment reference "${payload.paymentReference.trim()}" already exists.`,
        };
      }

      const { netPayable } = calcPayoutTotals(target);
      const today = todayUkLabel();

      if (usingApi) {
        void financeService
          .updatePayoutStatus(payoutId, "Paid")
          .then(() =>
            financeService.listPayouts(
              activeBranchId === "all" ? undefined : activeBranchId
            )
          )
          .then((payouts) => setPayoutRecords(payouts.map(mapApiPayoutToUi)))
          .catch(() => {});
      }

      setPayoutRecords((prev) =>
        prev.map((rec) => {
          if (rec.id !== payoutId) return rec;
          return {
            ...rec,
            status: "Paid / Receipted",
            paymentDate: payload.paymentDate,
            paymentMethod: payload.paymentMethod,
            paymentReference: payload.paymentReference.trim(),
            paymentHistory: [
              {
                id: `${rec.id}-ph-${rec.paymentHistory.length + 1}`,
                date: payload.paymentDate,
                amount: netPayable,
                method: payload.paymentMethod,
                reference: payload.paymentReference.trim(),
                recordedBy: "Sarah Jenkins",
              },
              ...rec.paymentHistory,
            ],
            auditHistory: [
              {
                id: `${rec.id}-pa-${rec.auditHistory.length + 1}`,
                timestamp: today,
                actor: "Sarah Jenkins",
                summary: `Marked Paid / Receipted (${formatGbp(netPayable, true)}) via ${payload.paymentMethod} · Ref ${payload.paymentReference.trim()}.`,
                previousSnapshot: `Previous status: ${rec.status}`,
              },
              ...rec.auditHistory,
            ],
          };
        })
      );

      return { ok: true };
    },
    [activeBranchId, isDuplicatePaymentReference, payoutRecords, usingApi]
  );

  const addExpense = useCallback(
    (payload: UpsertExpensePayload): { ok: boolean; error?: string } => {
      if (payload.netAmount <= 0) {
        return { ok: false, error: "Net amount must be greater than £0.00." };
      }
      if (
        payload.paymentReference?.trim() &&
        isDuplicatePaymentReference(payload.paymentReference)
      ) {
        return {
          ok: false,
          error: `Duplicate payment reference "${payload.paymentReference.trim()}" already exists.`,
        };
      }
      if (
        payload.status === "Paid / Receipted" &&
        (!payload.paymentDate || !payload.paymentReference?.trim())
      ) {
        return {
          ok: false,
          error:
            "Payment Date and Payment Reference are required when status is Paid / Receipted.",
        };
      }

      const prop =
        FINANCE_PROPERTIES.find((p) => p.propertyId === payload.propertyId) ??
        FINANCE_PROPERTIES[0];
      const { vatAmount, grossAmount } = calcExpenseVat(
        payload.netAmount,
        payload.vatRate
      );
      const today = todayUkLabel();
      const id = `exp-${String(expenseRecords.length + 101)}`;

      const created: ExpenseRecord = {
        id,
        expenseDate: payload.expenseDate,
        category: payload.category,
        description: payload.description.trim(),
        propertyId: prop.propertyId,
        propertyName: prop.propertyName,
        unitName: payload.unitName?.trim() || undefined,
        branch: prop.branch,
        landlordName: prop.landlordName,
        contractorOrPayee: payload.contractorOrPayee.trim(),
        linkedMaintenanceJobId: payload.linkedMaintenanceJobId?.trim() || undefined,
        linkedComplianceRecordId: payload.linkedComplianceRecordId?.trim() || undefined,
        netAmount: roundCurrency(payload.netAmount),
        vatRate: payload.vatRate,
        vatAmount,
        grossAmount,
        status: payload.status,
        paymentDate: payload.paymentDate || undefined,
        paymentReference: payload.paymentReference?.trim() || undefined,
        notes: payload.notes?.trim() || undefined,
        attachmentName: payload.attachmentName || undefined,
        attachmentSize: payload.attachmentSize || undefined,
        auditHistory: [
          {
            id: `${id}-ea-1`,
            timestamp: today,
            actor: "Sarah Jenkins",
            summary: `Expense created (${formatGbp(payload.netAmount, true)} net + ${formatGbp(vatAmount, true)} VAT = ${formatGbp(grossAmount, true)} gross).`,
          },
        ],
      };

      setExpenseRecords((prev) => [created, ...prev]);

      if (usingApi) {
        void (async () => {
          try {
            const dbProps = await propertiesService.list().catch(() => []);
            const matchedProp = dbProps.find((p) => p.id === payload.propertyId);
            const resolvedPropId = matchedProp?.id ?? dbProps[0]?.id ?? "";
            const resolvedPropTitle =
              matchedProp?.title ?? prop.propertyName;
            const mappedCategory =
              payload.category === "Compliance Certificates"
                ? "Compliance"
                : payload.category === "Council / Service Fees"
                ? "Council Tax"
                : payload.category === "Utilities"
                ? "Utilities"
                : payload.category === "Insurance"
                ? "Insurance"
                : "Maintenance";
            await financeService.createExpense({
              propertyId: resolvedPropId,
              propertyTitle: resolvedPropTitle,
              maintenanceJobId: payload.linkedMaintenanceJobId?.trim() || null,
              branchId: matchedProp?.branchId ?? "",
              category: mappedCategory,
              vendorName: payload.contractorOrPayee.trim(),
              date: payload.expenseDate,
              amount: roundCurrency(grossAmount),
              rechargeableToLandlord: true,
              status:
                payload.status === "Paid / Receipted"
                  ? "Paid"
                  : payload.status === "Pending"
                  ? "Pending Approval"
                  : "Approved",
              description: payload.description.trim(),
              updatedAt: new Date().toISOString(),
            });
            const fresh = await financeService.listExpenses(
              activeBranchId === "all" ? undefined : activeBranchId
            );
            setExpenseRecords(fresh.map(mapApiExpenseToUi));
          } catch {
            // Keep optimistic state if offline
          }
        })();
      }
      return { ok: true };
    },
    [activeBranchId, expenseRecords.length, isDuplicatePaymentReference, usingApi]
  );

  const updateExpense = useCallback(
    (
      expenseId: string,
      payload: UpsertExpensePayload
    ): { ok: boolean; error?: string } => {
      const existing = expenseRecords.find((e) => e.id === expenseId);
      if (!existing) return { ok: false, error: "Expense record not found." };
      if (payload.netAmount <= 0) {
        return { ok: false, error: "Net amount must be greater than £0.00." };
      }
      if (
        payload.paymentReference?.trim() &&
        isDuplicatePaymentReference(payload.paymentReference, expenseId)
      ) {
        return {
          ok: false,
          error: `Duplicate payment reference "${payload.paymentReference.trim()}" already exists.`,
        };
      }
      if (
        payload.status === "Paid / Receipted" &&
        (!payload.paymentDate || !payload.paymentReference?.trim())
      ) {
        return {
          ok: false,
          error:
            "Payment Date and Payment Reference are required when status is Paid / Receipted.",
        };
      }

      const prop =
        FINANCE_PROPERTIES.find((p) => p.propertyId === payload.propertyId) ??
        FINANCE_PROPERTIES[0];
      const { vatAmount, grossAmount } = calcExpenseVat(
        payload.netAmount,
        payload.vatRate
      );
      const today = todayUkLabel();

      // Mandatory Section 9: Preserve previous values in mock audit history when editing!
      const prevSnapshot = `Date: ${formatUkDate(existing.expenseDate)} | Category: ${existing.category} | Net: ${formatGbp(existing.netAmount, true)} | VAT: ${formatGbp(existing.vatAmount, true)} | Gross: ${formatGbp(existing.grossAmount, true)} | Status: ${existing.status}`;

      setExpenseRecords((prev) =>
        prev.map((rec) => {
          if (rec.id !== expenseId) return rec;
          return {
            ...rec,
            expenseDate: payload.expenseDate,
            category: payload.category,
            description: payload.description.trim(),
            propertyId: prop.propertyId,
            propertyName: prop.propertyName,
            unitName: payload.unitName?.trim() || undefined,
            branch: prop.branch,
            landlordName: prop.landlordName,
            contractorOrPayee: payload.contractorOrPayee.trim(),
            linkedMaintenanceJobId: payload.linkedMaintenanceJobId?.trim() || undefined,
            linkedComplianceRecordId:
              payload.linkedComplianceRecordId?.trim() || undefined,
            netAmount: roundCurrency(payload.netAmount),
            vatRate: payload.vatRate,
            vatAmount,
            grossAmount,
            status: payload.status,
            paymentDate: payload.paymentDate || undefined,
            paymentReference: payload.paymentReference?.trim() || undefined,
            notes: payload.notes?.trim() || undefined,
            attachmentName: payload.attachmentName ?? rec.attachmentName,
            attachmentSize: payload.attachmentSize ?? rec.attachmentSize,
            auditHistory: [
              {
                id: `${rec.id}-ea-${rec.auditHistory.length + 1}`,
                timestamp: today,
                actor: "Sarah Jenkins",
                summary: `Expense updated (${formatGbp(payload.netAmount, true)} net + ${formatGbp(vatAmount, true)} VAT = ${formatGbp(grossAmount, true)} gross, ${payload.status}).`,
                previousSnapshot: prevSnapshot,
              },
              ...rec.auditHistory,
            ],
          };
        })
      );

      return { ok: true };
    },
    [expenseRecords, isDuplicatePaymentReference]
  );

  const updateRentPaymentStatus = useCallback(
    (
      rentId: string,
      payload: UpdateRentPaymentStatusPayload
    ): { ok: boolean; error?: string } => {
      const target = rentRecords.find((r) => r.id === rentId);
      if (!target) {
        return { ok: false, error: "Payment record not found." };
      }

      if (!RENT_PAYMENT_STATUS_OPTIONS.includes(payload.status)) {
        return { ok: false, error: "Selected payment status is not supported." };
      }

      const requiresManualReceiptConfirmation =
        payload.status === "Paid / Receipted" || payload.status === "Part-paid";
      if (
        requiresManualReceiptConfirmation &&
        payload.status !== target.status &&
        !payload.manualConfirmation
      ) {
        return {
          ok: false,
          error:
            "Please confirm that payment receipt has been manually verified before saving this status.",
        };
      }

      const today = todayUkLabel();
      setRentRecords((prev) =>
        prev.map((rec) => {
          if (rec.id !== rentId) return rec;
          const noteSuffix = payload.note?.trim() ? ` — Note: ${payload.note.trim()}` : "";
          return {
            ...rec,
            status: payload.status,
            auditHistory: [
              {
                id: `${rec.id}-rs-${rec.auditHistory.length + 1}`,
                timestamp: today,
                actor: "Current User",
                summary: `Payment status manually updated from "${rec.status}" to "${payload.status}"${noteSuffix}.`,
                previousSnapshot: `Previous Status: ${rec.status}`,
              },
              ...rec.auditHistory,
            ],
          };
        })
      );

      try {
        const raw = window.sessionStorage.getItem(RENT_STATUS_SESSION_KEY);
        const existing = raw
          ? (JSON.parse(raw) as Record<string, RentIncomeRecord["status"]>)
          : {};
        existing[rentId] = payload.status;
        window.sessionStorage.setItem(RENT_STATUS_SESSION_KEY, JSON.stringify(existing));
        window.dispatchEvent(new Event(RENT_STATUS_EVENT));
      } catch {
        // Ignore storage errors
      }

      return { ok: true };
    },
    [rentRecords]
  );

  const bulkMarkRentMoneyReceived = useCallback(
    (
      rentIds: string[],
      payload: BulkMoneyReceivedPayload
    ): {
      ok: boolean;
      updatedCount: number;
      skippedCount: number;
      totalReceived: number;
      error?: string;
    } => {
      const uniqueIds = Array.from(new Set(rentIds));
      if (uniqueIds.length === 0) {
        return {
          ok: false,
          updatedCount: 0,
          skippedCount: 0,
          totalReceived: 0,
          error: "Select at least one rent income record.",
        };
      }
      if (!payload.paymentDate) {
        return {
          ok: false,
          updatedCount: 0,
          skippedCount: 0,
          totalReceived: 0,
          error: "Payment date is required.",
        };
      }

      const idSet = new Set(uniqueIds);
      const today = todayUkLabel();
      let updatedCount = 0;
      let skippedCount = 0;
      let totalReceived = 0;
      const updatedStatuses: Record<string, RentIncomeRecord["status"]> = {};

      for (const rec of rentRecords) {
        if (!idSet.has(rec.id)) continue;
        const remaining = calcRentBalance(rec);
        if (remaining <= 0) {
          skippedCount += 1;
        } else {
          updatedCount += 1;
          totalReceived = roundCurrency(totalReceived + remaining);
          updatedStatuses[rec.id] = "Paid / Receipted";
        }
      }

      if (updatedCount === 0) {
        return {
          ok: false,
          updatedCount: 0,
          skippedCount,
          totalReceived: 0,
          error: "All selected records are already fully paid.",
        };
      }

      const batchStamp = payload.paymentDate.replace(/-/g, "");
      setRentRecords((prev) =>
        prev.map((rec) => {
          if (!idSet.has(rec.id)) return rec;
          const remaining = calcRentBalance(rec);
          if (remaining <= 0) return rec;

          const paymentRef = `BULK-${batchStamp}-${rec.invoiceNumber}-${rec.paymentHistory.length + 1}`;
          return {
            ...rec,
            amountPaid: rec.amountDue,
            status: "Paid / Receipted",
            paymentHistory: [
              {
                id: `${rec.id}-rp-${rec.paymentHistory.length + 1}`,
                paymentDate: payload.paymentDate,
                amount: remaining,
                method: payload.method,
                reference: paymentRef,
                recordedBy: "Sarah Jenkins",
                notes: payload.notes?.trim() || "Bulk Money Received confirmation",
              },
              ...rec.paymentHistory,
            ],
            auditHistory: [
              {
                id: `${rec.id}-ra-${rec.auditHistory.length + 1}`,
                timestamp: today,
                actor: "Sarah Jenkins",
                summary: `Bulk Money Received (${formatGbp(remaining, true)} via ${payload.method}). Status updated to Paid / Receipted; balance £0.00.`,
                previousSnapshot: `Previous Amount Paid: ${formatGbp(rec.amountPaid, true)} (${rec.status})`,
              },
              ...rec.auditHistory,
            ],
          };
        })
      );

      try {
        const raw = window.sessionStorage.getItem(RENT_STATUS_SESSION_KEY);
        const existing = raw
          ? (JSON.parse(raw) as Record<string, RentIncomeRecord["status"]>)
          : {};
        Object.assign(existing, updatedStatuses);
        window.sessionStorage.setItem(RENT_STATUS_SESSION_KEY, JSON.stringify(existing));
        window.dispatchEvent(new Event(RENT_STATUS_EVENT));
      } catch {
        // Ignore storage errors
      }

      return { ok: true, updatedCount, skippedCount, totalReceived };
    },
    [rentRecords]
  );

  const updateRentRecordPayment = useCallback(
    (
      rentId: string,
      payload: UpdateRentRecordPaymentPayload
    ): { ok: boolean; error?: string } => {
      const target = rentRecords.find((r) => r.id === rentId);
      if (!target) return { ok: false, error: "Rent record not found." };

      if (!Number.isFinite(payload.totalAmountReceived) || payload.totalAmountReceived < 0) {
        return { ok: false, error: "Amount received must be £0.00 or greater." };
      }
      const nextPaid = roundCurrency(payload.totalAmountReceived);
      if (nextPaid > target.amountDue) {
        return {
          ok: false,
          error: `Amount received cannot exceed the rent due of ${formatGbp(target.amountDue, true)}.`,
        };
      }
      if (!payload.paymentDate) {
        return { ok: false, error: "Payment date is required." };
      }

      const delta = roundCurrency(nextPaid - target.amountPaid);
      if (delta === 0) {
        return { ok: true };
      }

      const explicitRef = payload.reference?.trim() ?? "";
      if (explicitRef && isDuplicatePaymentReference(explicitRef)) {
        return {
          ok: false,
          error: `Duplicate payment reference "${explicitRef}" already exists.`,
        };
      }

      const remaining = roundCurrency(Math.max(0, target.amountDue - nextPaid));
      const nextStatus: RentIncomeRecord["status"] =
        remaining === 0
          ? "Paid / Receipted"
          : nextPaid > 0
            ? "Part-paid"
            : target.payerType === "Council"
              ? "Awaiting Council Payment"
              : "Unreceipted";

      const today = todayUkLabel();
      const autoRef =
        explicitRef ||
        `PMT-${payload.paymentDate.replace(/-/g, "")}-${target.invoiceNumber}-${target.paymentHistory.length + 1}`;

      setRentRecords((prev) =>
        prev.map((rec) => {
          if (rec.id !== rentId) return rec;
          const nextHistory =
            delta > 0
              ? [
                  {
                    id: `${rec.id}-rp-${rec.paymentHistory.length + 1}`,
                    paymentDate: payload.paymentDate,
                    amount: delta,
                    method: payload.method,
                    reference: autoRef,
                    recordedBy: "Sarah Jenkins",
                    notes:
                      payload.notes?.trim() ||
                      (remaining === 0
                        ? "Final balance received via Edit Payment"
                        : "Partial payment recorded via Edit Payment"),
                  },
                  ...rec.paymentHistory,
                ]
              : rec.paymentHistory;

          return {
            ...rec,
            amountPaid: nextPaid,
            status: nextStatus,
            paymentHistory: nextHistory,
            auditHistory: [
              {
                id: `${rec.id}-ra-${rec.auditHistory.length + 1}`,
                timestamp: today,
                actor: "Sarah Jenkins",
                summary:
                  delta > 0
                    ? remaining === 0
                      ? `Received ${formatGbp(delta, true)} (Total ${formatGbp(nextPaid, true)}). Status updated to Paid / Receipted.`
                      : `Partial payment of ${formatGbp(delta, true)} received (Total ${formatGbp(nextPaid, true)}). Remaining balance: ${formatGbp(remaining, true)} (Part-paid).`
                    : `Amount received adjusted to ${formatGbp(nextPaid, true)}. Remaining balance: ${formatGbp(remaining, true)} (${nextStatus}).`,
                previousSnapshot: `Previous Amount Received: ${formatGbp(rec.amountPaid, true)} (${rec.status})`,
              },
              ...rec.auditHistory,
            ],
          };
        })
      );

      try {
        const raw = window.sessionStorage.getItem(RENT_STATUS_SESSION_KEY);
        const existing = raw
          ? (JSON.parse(raw) as Record<string, RentIncomeRecord["status"]>)
          : {};
        existing[rentId] = nextStatus;
        window.sessionStorage.setItem(RENT_STATUS_SESSION_KEY, JSON.stringify(existing));
        window.dispatchEvent(new Event(RENT_STATUS_EVENT));
      } catch {
        // Ignore storage errors
      }

      return { ok: true };
    },
    [rentRecords, isDuplicatePaymentReference]
  );

  const addRentIncomeRecord = useCallback(
    (
      payload: AddRentIncomeRecordPayload
    ): { ok: boolean; record?: RentIncomeRecord; error?: string } => {
      const name = payload.tenantOrCouncilName.trim();
      if (!name) return { ok: false, error: "Tenant or council name is required." };
      if (!payload.propertyName.trim()) {
        return { ok: false, error: "Property is required." };
      }
      if (!payload.rentPeriod.trim()) {
        return { ok: false, error: "Rent period is required." };
      }
      if (!payload.dueDate) {
        return { ok: false, error: "Due date is required." };
      }
      if (!Number.isFinite(payload.amountDue) || payload.amountDue <= 0) {
        return { ok: false, error: "Amount due must be greater than £0.00." };
      }
      const amountDue = roundCurrency(payload.amountDue);
      const amountPaid = roundCurrency(Math.max(0, payload.amountPaid ?? 0));
      if (amountPaid > amountDue) {
        return { ok: false, error: "Initial amount received cannot exceed amount due." };
      }

      const maxNum = rentRecords.reduce((max, r) => {
        const m = r.invoiceNumber.match(/(\d+)/);
        return m ? Math.max(max, Number(m[1])) : max;
      }, 1045);
      const invoiceNumber = `INV-${maxNum + 1}`;
      const remaining = roundCurrency(Math.max(0, amountDue - amountPaid));
      const status: RentIncomeRecord["status"] =
        remaining === 0
          ? "Paid / Receipted"
          : amountPaid > 0
            ? "Part-paid"
            : payload.payerType === "Council"
              ? "Awaiting Council Payment"
              : "Unreceipted";

      const today = todayUkLabel();
      const newRecord: RentIncomeRecord = {
        id: `ri-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        invoiceNumber,
        tenantOrCouncilName: name,
        payerType: payload.payerType,
        propertyId: payload.propertyId,
        propertyName: payload.propertyName.trim(),
        unitName: payload.unitName.trim() || "Whole Property",
        branch: payload.branch,
        landlordName: payload.landlordName?.trim() || "Premier Portfolio Landlord",
        rentPeriod: payload.rentPeriod.trim(),
        dueDate: payload.dueDate,
        amountDue,
        amountPaid,
        status,
        paymentHistory:
          amountPaid > 0
            ? [
                {
                  id: `ri-new-rp-1`,
                  paymentDate: payload.paymentDate || payload.dueDate,
                  amount: amountPaid,
                  method:
                    payload.method ??
                    (payload.payerType === "Council" ? "Council BACS" : "Bank Transfer (BACS)"),
                  reference: payload.reference?.trim() || `INIT-${invoiceNumber}`,
                  recordedBy: "Sarah Jenkins",
                  notes: "Initial payment recorded on creation",
                },
              ]
            : [],
        auditHistory: [
          {
            id: `ri-new-ra-1`,
            timestamp: today,
            actor: "Sarah Jenkins",
            summary: `Rent income record ${invoiceNumber} created for ${name} (${formatGbp(amountDue, true)}).`,
          },
        ],
      };

      setRentRecords((prev) => [newRecord, ...prev]);
      return { ok: true, record: newRecord };
    },
    [rentRecords]
  );

  return (
    <FinanceStoreContext.Provider
      value={{
        rentRecords,
        payoutRecords,
        expenseRecords,
        createdInvoices,
        savedBankAccounts,
        isDuplicatePaymentReference,
        isDuplicateInvoiceReference,
        createInvoice,
        recordRentPayment,
        bulkMarkRentMoneyReceived,
        updateRentRecordPayment,
        addRentIncomeRecord,
        updateRentPaymentStatus,
        recordPayoutPayment,
        addExpense,
        updateExpense,
      }}
    >
      {children}
    </FinanceStoreContext.Provider>
  );
}

export function useFinanceStore() {
  const ctx = useContext(FinanceStoreContext);
  if (!ctx) {
    throw new Error("useFinanceStore must be used inside FinanceStoreProvider");
  }
  return ctx;
}
