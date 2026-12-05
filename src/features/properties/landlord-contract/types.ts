export interface PropertyLandlordContractData {
  landlordName: string;
  bankName: string;
  accountHolderName: string;
  accountNumber: string; // unmasked 8-digit mock account number
  sortCode: string; // unmasked XX-XX-XX mock sort code
  contractStartDate: string; // ISO YYYY-MM-DD
  contractEndDate: string; // ISO YYYY-MM-DD
  guaranteedRentAmount: number;
  contractStatus: "Active" | "Expiring Soon" | "Expired";
  documentName: string;
  documentSize: string;
}

export function getInitialLandlordContract(
  propertyId: string,
  fallbackLandlordName?: string
): PropertyLandlordContractData {
  if (propertyId === "prop-001") {
    return {
      landlordName: "James Carter",
      bankName: "Barclays Bank",
      accountHolderName: "James Carter",
      accountNumber: "29484821",
      sortCode: "20-45-67",
      contractStartDate: "2026-04-01",
      contractEndDate: "2027-03-31",
      guaranteedRentAmount: 1250,
      contractStatus: "Active",
      documentName: "Guaranteed Rent Agreement.pdf",
      documentSize: "1.2 MB",
    };
  }

  return {
    landlordName: fallbackLandlordName || "James Carter",
    bankName: "Barclays Bank",
    accountHolderName: fallbackLandlordName || "James Carter",
    accountNumber: "29484821",
    sortCode: "20-45-67",
    contractStartDate: "2026-04-01",
    contractEndDate: "2027-03-31",
    guaranteedRentAmount: 1250,
    contractStatus: "Active",
    documentName: "Guaranteed Rent Agreement.pdf",
    documentSize: "1.2 MB",
  };
}

export function maskAccountNumber(accountNumber: string): string {
  const digits = accountNumber.replace(/\s+/g, "");
  const last4 = digits.slice(-4) || "4821";
  return `**** ${last4}`;
}

export function formatLongUKDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(parsed);
}
