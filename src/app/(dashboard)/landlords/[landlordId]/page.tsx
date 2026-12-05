import React from "react";
import { LandlordOverviewView } from "@/features/landlords/details/landlord-overview-view";

export default async function LandlordOverviewPage({
  params,
}: {
  params: Promise<{ landlordId: string }>;
}) {
  const { landlordId } = await params;
  return <LandlordOverviewView landlordId={landlordId} />;
}
