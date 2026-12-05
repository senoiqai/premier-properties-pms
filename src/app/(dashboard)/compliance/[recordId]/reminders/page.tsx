import React from "react";
import { ComplianceRemindersView } from "@/features/compliance/details/compliance-reminders-view";

export default async function ComplianceRecordRemindersPage({
  params,
}: {
  params: Promise<{ recordId: string }>;
}) {
  const { recordId } = await params;
  return <ComplianceRemindersView recordId={recordId} />;
}
