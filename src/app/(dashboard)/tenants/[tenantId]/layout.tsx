import React from "react";
import { TenantDetailsShell } from "@/features/tenants/details/tenant-details-shell";

export default async function TenantDetailsLayout({
  params,
  children,
}: {
  params: Promise<{ tenantId: string }>;
  children: React.ReactNode;
}) {
  const { tenantId } = await params;

  return (
    <div className="space-y-5">
      <TenantDetailsShell tenantId={tenantId} />
      {children}
    </div>
  );
}
