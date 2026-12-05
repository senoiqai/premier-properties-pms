import React from "react";
import { ComplianceHistoryView } from "@/features/compliance/details/compliance-history-view";

export default async function ComplianceRecordHistoryPage({
  params,
}: {
  params: Promise<{ recordId: string }>;
}) {
  const { recordId } = await params;
  return <ComplianceHistoryView recordId={recordId} />;
}
