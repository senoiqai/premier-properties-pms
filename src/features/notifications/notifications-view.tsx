"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Calendar,
  Check,
  CheckCheck,
  MailOpen,
  MapPin,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/state-views";
import {
  FilesModuleTabs,
  FilesPageHeader,
} from "@/features/documents/components/files-module-shell";
import { SafePropertyLink } from "@/features/properties/shared/safe-property-link";
import { useFilesNotifications } from "@/features/documents/context/files-notifications-context";
import {
  DailyDigestToggle,
  NotificationCategoryIcon,
  NotificationDetailDialog,
  NotificationStatusBadge,
} from "@/features/notifications/components/notification-components";
import type {
  NotificationFilterCategory,
  NotificationRecord,
} from "@/features/documents/data/files-notifications-data";
import { cn } from "@/lib/utils";

type NotificationFilterValue =
  | "All"
  | "Unread"
  | "Read"
  | NotificationFilterCategory;

const NOTIFICATION_FILTER_OPTIONS: NotificationFilterValue[] = [
  "All",
  "Unread",
  "Read",
  "Expiring Certificates",
  "Overdue Rent",
  "Maintenance",
  "Lease / Contract Expiries",
  "Inspections",
  "Other",
];

export function NotificationsView() {
  const router = useRouter();
  const {
    notifications,
    unreadCount,
    dailyDigestEnabled,
    markNotificationRead,
    toggleNotificationRead,
    markAllNotificationsRead,
    setDailyDigestEnabled,
  } = useFilesNotifications();

  const [filter, setFilter] = useState<NotificationFilterValue>("All");
  const [detailTarget, setDetailTarget] = useState<NotificationRecord | null>(null);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === "All") return true;
      if (filter === "Unread") return !n.read;
      if (filter === "Read") return n.read;
      return n.category === filter;
    });
  }, [notifications, filter]);

  const handleViewRecord = (notification: NotificationRecord) => {
    if (!notification.read) {
      markNotificationRead(notification.id);
    }
    if (notification.viewRecordHref) {
      router.push(notification.viewRecordHref);
    } else {
      setDetailTarget({ ...notification, read: true });
    }
  };

  const handleToggleDigest = (checked: boolean) => {
    setDailyDigestEnabled(checked);
    toast.success(
      checked
        ? "Daily Digest Emails enabled (stored in local preferences)"
        : "Daily Digest Emails disabled (stored in local preferences)"
    );
  };

  const handleMarkAllRead = () => {
    markAllNotificationsRead();
    toast.success("All notifications marked as read");
  };

  return (
    <div className="space-y-5">
      {/* Shared Module Header & Tabs */}
      <FilesPageHeader />
      <FilesModuleTabs />

      {/* Notifications Sub-Header & Preferences Bar */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold text-[#102541]">Notifications</h2>
            <span
              className={cn(
                "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold",
                unreadCount > 0
                  ? "bg-[#FEF3C7] text-[#92400E]"
                  : "bg-[#DCFCE7] text-[#16A34A]"
              )}
            >
              {unreadCount > 0 ? `${unreadCount} Unread` : "All Caught Up"}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-[#667085]">
            Important updates for your assigned properties and tasks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <DailyDigestToggle
            enabled={dailyDigestEnabled}
            onToggle={handleToggleDigest}
          />

          <select
            aria-label="Filter notifications"
            value={filter}
            onChange={(e) => setFilter(e.target.value as NotificationFilterValue)}
            className="h-10 min-w-[190px] rounded-xl border border-[#DCD6CC] bg-white px-3 text-sm font-medium text-[#252B35] shadow-2xs focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#102541]/15"
          >
            {NOTIFICATION_FILTER_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          {unreadCount > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={handleMarkAllRead}
              className="h-10 rounded-xl border-[#DCD6CC] bg-white px-3.5 text-xs font-semibold text-[#102541] hover:bg-[#FAF8F4]"
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      {/* Notifications Table Card */}
      <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-2xs">
        {filteredNotifications.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Bell className="h-6 w-6" />}
              title="No notifications in this view"
              description="Try selecting All notifications or another category filter."
              action={
                <Button variant="outline" onClick={() => setFilter("All")}>
                  Show All Notifications
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F1F3F6] text-[#252B35]">
                  <th className="px-5 py-3.5 font-semibold">Notification</th>
                  <th className="px-4 py-3.5 font-semibold">Related Record</th>
                  <th className="px-4 py-3.5 font-semibold">Recipient / Department</th>
                  <th className="px-4 py-3.5 font-semibold">Date &amp; Time</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {filteredNotifications.map((item) => (
                  <tr
                    key={item.id}
                    className={cn(
                      "transition-colors hover:bg-[#FAF8F4]",
                      !item.read && "bg-[#FFFDF9]"
                    )}
                  >
                    {/* Notification cell */}
                    <td className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <span
                          aria-label={item.read ? "Read" : "Unread"}
                          className={cn(
                            "mt-4 h-2.5 w-2.5 shrink-0 rounded-full",
                            !item.read ? "bg-[#D97706]" : "bg-[#E5E7EB]"
                          )}
                        />
                        <NotificationCategoryIcon notification={item} />
                        <div className="min-w-0 space-y-1">
                          <NotificationStatusBadge
                            label={item.badgeLabel}
                            severity={item.severity}
                          />
                          <p
                            className={cn(
                              "text-sm leading-snug text-[#252B35]",
                              !item.read ? "font-bold" : "font-medium"
                            )}
                          >
                            {item.title}
                          </p>
                          <p className="text-xs text-[#667085]">{item.description}</p>
                        </div>
                      </div>
                    </td>

                    {/* Related Record cell */}
                    <td className="px-4 py-4 align-middle whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 text-sm">
                        <MapPin
                          className="h-4 w-4 shrink-0 text-[#667085]"
                          aria-hidden="true"
                        />
                        {item.relatedPropertyHref?.startsWith("/properties/") ? (
                          <SafePropertyLink
                            reference={{ propertyName: item.relatedLabel }}
                            showUnlinkedBadge
                            onClick={() => !item.read && markNotificationRead(item.id)}
                            className="font-medium text-[#2563EB] underline underline-offset-2 hover:text-[#102541]"
                            unresolvedClassName="font-medium text-[#252B35]"
                          >
                            {item.relatedLabel}
                          </SafePropertyLink>
                        ) : item.relatedPropertyHref ? (
                          <Link
                            href={item.relatedPropertyHref}
                            onClick={() => !item.read && markNotificationRead(item.id)}
                            className="font-medium text-[#2563EB] underline underline-offset-2 hover:text-[#102541]"
                          >
                            {item.relatedLabel}
                          </Link>
                        ) : (
                          <span className="font-medium text-[#252B35]">
                            {item.relatedLabel}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Recipient / Department cell */}
                    <td className="px-4 py-4 align-middle">
                      <span className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#252B35]">
                        <Users
                          className="h-3.5 w-3.5 shrink-0 text-[#667085]"
                          aria-hidden="true"
                        />
                        {item.recipientDepartment}
                      </span>
                    </td>

                    {/* Date & Time cell */}
                    <td className="px-4 py-4 align-middle whitespace-nowrap">
                      <div className="inline-flex items-center gap-2 text-xs text-[#252B35]">
                        <Calendar
                          className="h-4 w-4 shrink-0 text-[#667085]"
                          aria-hidden="true"
                        />
                        <span>{item.dateTimeLabel}</span>
                      </div>
                    </td>

                    {/* Action cell */}
                    <td className="px-4 py-4 align-middle">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleViewRecord(item)}
                          className="inline-flex items-center justify-center rounded-full border border-[#B8955C] bg-[#FBF7F0] px-4 py-1.5 text-xs font-semibold text-[#102541] transition-colors hover:bg-[#B8955C] hover:text-white whitespace-nowrap cursor-pointer"
                        >
                          View Record
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            toggleNotificationRead(item.id);
                            toast.success(
                              item.read
                                ? "Marked notification as unread"
                                : "Marked notification as read"
                            );
                          }}
                          title={item.read ? "Mark as unread" : "Mark as read"}
                          aria-label={item.read ? "Mark as unread" : "Mark as read"}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#667085] transition-colors hover:border-[#102541] hover:text-[#102541] cursor-pointer"
                        >
                          {item.read ? (
                            <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Notification Detail Dialog (for unsupported destinations or direct inspection) */}
      <NotificationDetailDialog
        notification={detailTarget}
        onOpenChange={(open) => !open && setDetailTarget(null)}
        onMarkRead={(id) => {
          markNotificationRead(id);
          setDetailTarget((prev) => (prev ? { ...prev, read: true } : null));
          toast.success("Marked notification as read");
        }}
      />
    </div>
  );
}
