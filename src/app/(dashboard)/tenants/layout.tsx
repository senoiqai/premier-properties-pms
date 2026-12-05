import React from "react";
import { TenantsStoreProvider } from "@/features/tenants/context/tenants-store-context";

export default function TenantsModuleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <TenantsStoreProvider>{children}</TenantsStoreProvider>;
}
