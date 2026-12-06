import React from "react";
import { BranchDetailsView } from "@/features/administration/branch-details-view";

export default async function AdminBranchDetailsPage({
  params,
}: {
  params: Promise<{ branchId: string }>;
}) {
  const { branchId } = await params;
  return <BranchDetailsView branchId={branchId} />;
}
