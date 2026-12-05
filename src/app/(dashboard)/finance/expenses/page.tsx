import React, { Suspense } from "react";
import { ExpensesView } from "@/features/finance/expenses-view";
import { LoadingSkeleton } from "@/components/shared/state-views";

export default function ExpensesPage() {
  return (
    <Suspense fallback={<LoadingSkeleton rows={6} />}>
      <ExpensesView />
    </Suspense>
  );
}
