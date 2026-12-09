import React from "react";
import { RoleGuard } from "@/components/shared/role-guard";
import { ComplianceStoreProvider } from "@/features/compliance/context/compliance-store-context";

export default function ComplianceModuleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard requiredPermission="compliance:view">
      <ComplianceStoreProvider>{children}</ComplianceStoreProvider>
    </RoleGuard>
  );
}
