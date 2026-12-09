import React, { Suspense } from "react";
import { KeyRegisterView } from "@/features/maintenance/keys-view";
import { LoadingSkeleton } from "@/components/shared/state-views";

export default function KeyRegisterPage() {
  return (
    <Suspense fallback={<LoadingSkeleton rows={6} />}>
      <KeyRegisterView />
    </Suspense>
  );
}
