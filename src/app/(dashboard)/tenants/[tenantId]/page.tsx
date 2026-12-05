import React from "react";
import { TenantOverviewView } from "@/features/tenants/details/tenant-overview-view";

export default async function TenantOverviewPage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;
  return <TenantOverviewView tenantId={tenantId} />;
}
