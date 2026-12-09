import React from "react";
import { UnitRouteGate } from "@/features/units/details/unit-route-gate";

export default async function UnitDetailsLayout({
  params,
  children,
}: {
  params: Promise<{ unitId: string }>;
  children: React.ReactNode;
}) {
  const { unitId } = await params;

  return <UnitRouteGate unitId={unitId}>{children}</UnitRouteGate>;
}
