import React from "react";
import { ComplianceDocumentsView } from "@/features/compliance/details/compliance-documents-view";

export default async function ComplianceRecordDocumentsPage({
  params,
}: {
  params: Promise<{ recordId: string }>;
}) {
  const { recordId } = await params;
  return <ComplianceDocumentsView recordId={recordId} />;
}
