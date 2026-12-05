import React from "react";
import { LandlordDocumentsView } from "@/features/landlords/details/landlord-documents-view";

export default async function LandlordDocumentsPage({
  params,
}: {
  params: Promise<{ landlordId: string }>;
}) {
  const { landlordId } = await params;
  return <LandlordDocumentsView landlordId={landlordId} />;
}
