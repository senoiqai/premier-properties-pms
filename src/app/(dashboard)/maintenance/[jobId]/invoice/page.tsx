import React from "react";
import { AttachInvoiceView } from "@/features/maintenance/attach-invoice-view";

export default async function AttachInvoicePage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  return <AttachInvoiceView jobId={jobId} />;
}
