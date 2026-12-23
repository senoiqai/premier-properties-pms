import React from "react";
import { AppShell } from "@/components/layout/app-shell";
import { AdminStoreProvider } from "@/features/administration/context/admin-store-context";
import { FinanceStoreProvider } from "@/features/finance/context/finance-store-context";
import { LandlordsStoreProvider } from "@/features/landlords/context/landlords-store-context";
import { TenantsStoreProvider } from "@/features/tenants/context/tenants-store-context";

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminStoreProvider>
      <FinanceStoreProvider>
        <LandlordsStoreProvider>
          <TenantsStoreProvider>
            <AppShell>{children}</AppShell>
          </TenantsStoreProvider>
        </LandlordsStoreProvider>
      </FinanceStoreProvider>
    </AdminStoreProvider>
  );
}
