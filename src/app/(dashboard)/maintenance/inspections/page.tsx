import React, { Suspense } from "react";
import { InspectionsView } from "@/features/maintenance/inspections-view";
import { LoadingSkeleton } from "@/components/shared/state-views";

export default function InspectionsPage() {
  return (
    <Suspense fallback={<LoadingSkeleton rows={6} />}>
      <InspectionsView />
    </Suspense>
  );
}
