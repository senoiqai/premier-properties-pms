import React, { Suspense } from "react";
import { PropertyPortfolioView } from "@/features/properties/property-portfolio-view";
import { LoadingSkeleton } from "@/components/shared/state-views";

export default function PropertiesPage() {
  return (
    <Suspense fallback={<LoadingSkeleton rows={8} />}>
      <PropertyPortfolioView />
    </Suspense>
  );
}
