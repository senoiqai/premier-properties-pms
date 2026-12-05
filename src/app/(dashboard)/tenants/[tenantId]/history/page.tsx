import React from "react";
import { TenantHistoryView } from "@/features/tenants/details/tenant-history-view";

export default async function TenantHistoryPage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;
  return <TenantHistoryView tenantId={tenantId} />;
}
