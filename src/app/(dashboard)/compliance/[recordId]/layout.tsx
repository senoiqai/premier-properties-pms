import React from "react";
import { ComplianceRecordShell } from "@/features/compliance/details/compliance-record-shell";

export default async function ComplianceRecordLayout({
  params,
  children,
}: {
  params: Promise<{ recordId: string }>;
  children: React.ReactNode;
}) {
  const { recordId } = await params;

  return (
    <div className="space-y-5">
      <ComplianceRecordShell recordId={recordId} />
      {children}
    </div>
  );
}
