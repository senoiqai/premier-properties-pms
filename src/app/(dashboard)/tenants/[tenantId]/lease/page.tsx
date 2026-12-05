import React from "react";
import { TenantLeaseView } from "@/features/tenants/details/tenant-lease-view";

export default async function TenantLeasePage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;
  return <TenantLeaseView tenantId={tenantId} />;
}
