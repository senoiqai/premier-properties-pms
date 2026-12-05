import React from "react";
import { LandlordDetailsShell } from "@/features/landlords/details/landlord-details-shell";

export default async function LandlordDetailsLayout({
  params,
  children,
}: {
  params: Promise<{ landlordId: string }>;
  children: React.ReactNode;
}) {
  const { landlordId } = await params;

  return (
    <div className="space-y-5">
      <LandlordDetailsShell landlordId={landlordId} />
      {children}
    </div>
  );
}
