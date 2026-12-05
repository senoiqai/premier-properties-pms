import React, { Suspense } from "react";
import { PropertyDetailsView } from "@/features/properties/property-details-view";
import { LoadingSkeleton } from "@/components/shared/state-views";

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<LoadingSkeleton rows={7} />}>
      <PropertyDetailsView propertyId={id} />
    </Suspense>
  );
}
