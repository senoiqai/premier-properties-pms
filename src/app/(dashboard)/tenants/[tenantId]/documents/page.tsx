import React from "react";
import { TenantDocumentsView } from "@/features/tenants/details/tenant-documents-view";

export default async function TenantDocumentsPage({
  params,
}: {
  params: Promise<{ tenantId: string }>;
}) {
  const { tenantId } = await params;
  return <TenantDocumentsView tenantId={tenantId} />;
}
