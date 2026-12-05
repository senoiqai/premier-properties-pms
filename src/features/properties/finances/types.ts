export type FinanceSubTab =
  | "summary"
  | "rent_income"
  | "landlord_payouts"
  | "expenses"
  | "contractors";

export type TransactionPaymentStatus = "Paid" | "Unpaid";

export interface PropertyFinancialTransaction {
  id: string;
  date: string; // ISO YYYY-MM-DD
  category: "Rent Collected" | "Guaranteed Rent Payout" | "Compliance Certificate" | "Maintenance Expense";
  section: Exclude<FinanceSubTab, "summary">;
  description: string;
  linkedParty: string;
  netAmount: number;
  vat: number;
  status: TransactionPaymentStatus;
  attachmentName: string;
}

export const DATE_RANGE_OPTIONS = [
  { id: "nov-2026", label: "01 Nov 2026 – 30 Nov 2026", start: "2026-11-01", end: "2026-11-30" },
  { id: "oct-2026", label: "01 Oct 2026 – 31 Oct 2026", start: "2026-10-01", end: "2026-10-31" },
  { id: "all", label: "All Dates", start: "2000-01-01", end: "2099-12-31" },
] as const;

export function getInitialPropertyFinances(propertyId: string): {
  transactions: PropertyFinancialTransaction[];
  baselineKpis: {
    grossRentCollected: number;
    landlordPayouts: number;
    operatingExpenses: number;
  };
} {
  const baseTransactions: PropertyFinancialTransaction[] = [
    {
      id: `fin-${propertyId}-1`,
      date: "2026-11-05",
      category: "Rent Collected",
      section: "rent_income",
      description: "Monthly rent – Unit 1",
      linkedParty: "Unit 1",
      netAmount: 2500,
      vat: 0,
      status: "Paid",
      attachmentName: "Invoice.pdf",
    },
    {
      id: `fin-${propertyId}-2`,
      date: "2026-11-07",
      category: "Guaranteed Rent Payout",
      section: "landlord_payouts",
      description: "Landlord payout (Nov 2026)",
      linkedParty: "Landlord – Mr. Brown",
      netAmount: 2000,
      vat: 0,
      status: "Paid",
      attachmentName: "Invoice.pdf",
    },
    {
      id: `fin-${propertyId}-3`,
      date: "2026-11-05",
      category: "Compliance Certificate",
      section: "expenses",
      description: "Gas Safety Certificate (CP12)",
      linkedParty: "44 Clemence Road",
      netAmount: 120,
      vat: 24,
      status: "Unpaid",
      attachmentName: "Quote.pdf",
    },
  ];

  return {
    transactions: baseTransactions,
    // Baseline Nov 2026 summary figures matching the approved Finances screenshot
    baselineKpis: {
      grossRentCollected: 12500,
      landlordPayouts: 10000,
      operatingExpenses: 1250,
    },
  };
}
