import React from "react";
import { ComplianceOverviewView } from "@/features/compliance/details/compliance-overview-view";

export default async function ComplianceRecordOverviewPage({
  params,
}: {
  params: Promise<{ recordId: string }>;
}) {
  const { recordId } = await params;
  return <ComplianceOverviewView recordId={recordId} />;
}
