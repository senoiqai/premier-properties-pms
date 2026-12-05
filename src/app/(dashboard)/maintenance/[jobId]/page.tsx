import React from "react";
import { JobDetailsView } from "@/features/maintenance/job-details-view";

export default async function MaintenanceJobDetailPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  return <JobDetailsView jobId={jobId} />;
}
