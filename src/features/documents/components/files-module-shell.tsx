"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Folder } from "lucide-react";
import { useFilesNotifications } from "@/features/documents/context/files-notifications-context";
import { cn } from "@/lib/utils";

export function FilesPageHeader() {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center text-[#102541]">
        <Folder className="h-7 w-7 stroke-[1.75]" aria-hidden="true" />
      </div>
      <div>
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#252B35]">
          Files
        </h1>
        <p className="mt-0.5 text-sm text-[#667085]">
          Manage property documents, contract templates and system notifications.
        </p>
      </div>
    </div>
  );
}

export function FilesModuleTabs() {
  const pathname = usePathname();
  const { unreadCount } = useFilesNotifications();

  const isNotifications = pathname.startsWith("/files/notifications");
  const isFiles = !isNotifications;

  return (
    <nav
      aria-label="Files and notifications navigation"
      className="border-b border-[#E5E0D8] pb-3"
    >
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/files"
          aria-current={isFiles ? "page" : undefined}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
            isFiles
              ? "bg-[#B8955C] text-white shadow-2xs"
              : "text-[#252B35] hover:bg-white/80"
          )}
        >
          <Folder className="h-4 w-4" aria-hidden="true" />
          Files &amp; Templates
        </Link>

        <Link
          href="/files/notifications"
          aria-current={isNotifications ? "page" : undefined}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
            isNotifications
              ? "bg-[#B8955C] text-white shadow-2xs"
              : "text-[#252B35] hover:bg-white/80"
          )}
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          <span>Notifications</span>
          {unreadCount > 0 && (
            <span
              className={cn(
                "ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.2 text-[11px] font-bold",
                isNotifications
                  ? "bg-white/25 text-white"
                  : "bg-[#DC2626]/12 text-[#DC2626]"
              )}
            >
              {unreadCount}
            </span>
          )}
        </Link>
      </div>
    </nav>
  );
}
