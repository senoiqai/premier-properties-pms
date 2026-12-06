import React from "react";
import { AppShell } from "@/components/layout/app-shell";
import { AdminStoreProvider } from "@/features/administration/context/admin-store-context";

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminStoreProvider>
      <AppShell>{children}</AppShell>
    </AdminStoreProvider>
  );
}
