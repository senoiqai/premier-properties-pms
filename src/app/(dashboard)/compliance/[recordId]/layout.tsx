import React from "react";
import { ComplianceRecordBranchGuard } from "@/features/compliance/components/compliance-record-branch-guard";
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
    <ComplianceRecordBranchGuard recordId={recordId}>
      <div className="space-y-5">
        <ComplianceRecordShell recordId={recordId} />
        {children}
      </div>
    </ComplianceRecordBranchGuard>
  );
}
