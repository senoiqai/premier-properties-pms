import React from "react";
import { LandlordsStoreProvider } from "@/features/landlords/context/landlords-store-context";

export default function LandlordsModuleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <LandlordsStoreProvider>{children}</LandlordsStoreProvider>;
}
