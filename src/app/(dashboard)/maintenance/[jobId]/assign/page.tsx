import React from "react";
import { AssignJobView } from "@/features/maintenance/assign-job-view";

export default async function AssignMaintenanceJobPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  return <AssignJobView jobId={jobId} />;
}
