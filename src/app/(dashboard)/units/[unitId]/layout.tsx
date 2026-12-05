import React from "react";
import { UnitDetailsProvider } from "@/features/units/context/unit-details-context";
import {
  UnitDetailsHeader,
  UnitDetailsTabs,
} from "@/features/units/details/unit-details-shell";

export default async function UnitDetailsLayout({
  params,
  children,
}: {
  params: Promise<{ unitId: string }>;
  children: React.ReactNode;
}) {
  const { unitId } = await params;

  return (
    <UnitDetailsProvider unitId={unitId}>
      <div className="space-y-5">
        <UnitDetailsHeader />
        <UnitDetailsTabs unitId={unitId} />
        {children}
      </div>
    </UnitDetailsProvider>
  );
}
