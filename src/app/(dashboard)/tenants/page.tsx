import React, { Suspense } from "react";
import { TenantsView } from "@/features/tenants/tenants-view";
import { LoadingSkeleton } from "@/components/shared/state-views";

export default function TenantsPage() {
  return (
    <Suspense fallback={<LoadingSkeleton rows={6} />}>
      <TenantsView />
    </Suspense>
  );
}
