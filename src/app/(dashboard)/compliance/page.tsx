import React, { Suspense } from "react";
import { ComplianceView } from "@/features/compliance/compliance-view";
import { LoadingSkeleton } from "@/components/shared/state-views";

export default function CompliancePage() {
  return (
    <Suspense fallback={<LoadingSkeleton rows={6} />}>
      <ComplianceView />
    </Suspense>
  );
}
