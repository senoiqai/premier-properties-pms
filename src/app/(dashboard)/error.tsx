"use client";

import React from "react";
import { ErrorState } from "@/components/shared/state-views";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl py-12">
      <ErrorState
        title="Something went wrong"
        description={error.message || "An unexpected error occurred while rendering this view."}
        onRetry={reset}
      />
    </div>
  );
}
