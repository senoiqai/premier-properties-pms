import React from "react";
import { FinanceStoreProvider } from "@/features/finance/context/finance-store-context";

export default function FinanceModuleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <FinanceStoreProvider>{children}</FinanceStoreProvider>;
}
