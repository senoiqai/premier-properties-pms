import React, { Suspense } from "react";
import { ReportDetailRouter } from "@/features/reports/report-detail-router";
import { LoadingSkeleton } from "@/components/shared/state-views";

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ reportSlug: string }>;
}) {
  const { reportSlug } = await params;

  return (
    <Suspense fallback={<LoadingSkeleton rows={6} />}>
      <ReportDetailRouter reportSlug={reportSlug} />
    </Suspense>
  );
}
