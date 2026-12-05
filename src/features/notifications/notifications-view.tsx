"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ModuleRouteTabs } from "@/components/navigation/module-tabs";
import { EmptyState, LoadingSkeleton } from "@/components/shared/state-views";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FILES_TABS } from "@/features/documents/files-view";
import { notificationsService } from "@/services/api";
import type { NotificationItem } from "@/types/entities";
import { cn } from "@/lib/utils";

export function NotificationsView() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"All" | "Unread" | NotificationItem["category"]>("All");

  useEffect(() => {
    notificationsService
      .list()
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (filter === "All") return items;
    if (filter === "Unread") return items.filter((n) => !n.read);
    return items.filter((n) => n.category === filter);
  }, [items, filter]);

  const handleMarkAllRead = async () => {
    const updated = await notificationsService.markAllRead();
    setItems(updated);
    toast.success("All notifications marked as read");
  };

  const handleMarkRead = async (id: string) => {
    const updated = await notificationsService.markRead(id);
    setItems(updated);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle="Real-time operational alerts for compliance expiries, urgent repairs, arrears, and keys."
        icon={<Bell className="h-5 w-5" aria-hidden="true" />}
        actions={
          <Button variant="outline" onClick={handleMarkAllRead}>
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark All Read
          </Button>
        }
      />

      <ModuleRouteTabs items={FILES_TABS} ariaLabel="Files and notifications sections" />

      <Card className="p-5 space-y-4">
        <div role="tablist" aria-label="Notification filter" className="tabs-scroll-row gap-1.5">
          {(["All", "Unread", "Compliance", "Maintenance", "Finance", "Tenancy"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={filter === tab}
              onClick={() => setFilter(tab)}
              className={cn(
                "shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-medium cursor-pointer",
                filter === tab
                  ? "bg-[#0B1F3B] text-white"
                  : "bg-[#F4EFE6] text-[#2F2F2F] hover:bg-[#EAE2D3]"
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState title="No notifications" description="You are all caught up in this category." />
        ) : (
          <div className="divide-y divide-[#F0ECE4]">
            {filtered.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-lg px-4 py-4 sm:flex-row sm:items-center",
                  !n.read && "bg-[#FAF7F2]"
                )}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#F4EFE6] px-2 py-0.5 text-[11px] font-semibold text-[#8E6F3E]">
                      {n.category}
                    </span>
                    <h3 className="text-sm font-semibold text-[#0B1F3B]">{n.title}</h3>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-[#B08D57]" />}
                  </div>
                  <p className="text-sm text-[#6B7280]">{n.message}</p>
                  <p className="text-xs text-[#8A8F98]">{n.timestamp}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!n.read && (
                    <Button variant="ghost" size="sm" onClick={() => handleMarkRead(n.id)}>
                      Mark Read
                    </Button>
                  )}
                  <Button variant="outline" size="sm" asChild>
                    <Link href={n.href}>Open Module</Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
