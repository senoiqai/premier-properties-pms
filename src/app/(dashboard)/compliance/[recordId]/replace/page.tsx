import React from "react";
import { UploadCertificateView } from "@/features/compliance/upload-certificate-view";

export default async function ReplaceCertificatePage({
  params,
}: {
  params: Promise<{ recordId: string }>;
}) {
  const { recordId } = await params;
  return <UploadCertificateView recordId={recordId} />;
}
