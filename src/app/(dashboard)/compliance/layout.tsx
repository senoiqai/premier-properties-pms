import React from "react";
import { ComplianceStoreProvider } from "@/features/compliance/context/compliance-store-context";

export default function ComplianceModuleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ComplianceStoreProvider>{children}</ComplianceStoreProvider>;
}
