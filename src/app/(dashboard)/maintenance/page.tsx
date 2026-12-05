import React, { Suspense } from "react";
import { MaintenanceJobsView } from "@/features/maintenance/maintenance-jobs-view";
import { LoadingSkeleton } from "@/components/shared/state-views";

export default function MaintenancePage() {
  return (
    <Suspense fallback={<LoadingSkeleton rows={6} />}>
      <MaintenanceJobsView />
    </Suspense>
  );
}
