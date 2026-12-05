import React from "react";
import { MaintenanceStoreProvider } from "@/features/maintenance/context/maintenance-store-context";

export default function MaintenanceModuleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MaintenanceStoreProvider>{children}</MaintenanceStoreProvider>;
}
