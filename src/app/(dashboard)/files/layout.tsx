import React from "react";
import { FilesNotificationsProvider } from "@/features/documents/context/files-notifications-context";

export default function FilesModuleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <FilesNotificationsProvider>{children}</FilesNotificationsProvider>;
}
