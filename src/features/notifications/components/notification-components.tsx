"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  ExternalLink,
  FileText,
  Info,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { NotificationRecord } from "@/features/documents/data/files-notifications-data";
import { cn } from "@/lib/utils";

export function DailyDigestToggle({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: (checked: boolean) => void;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 shadow-2xs">
      <Switch
        checked={enabled}
        onCheckedChange={onToggle}
        aria-label="Toggle Daily Digest Emails"
      />
      <span className="text-xs font-semibold text-[#252B35]">
        Daily Digest Emails
      </span>

      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="About Daily Digest Emails"
            title="Learn about Daily Digest Emails"
            className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[#667085] hover:bg-[#F1F3F6] hover:text-[#102541] cursor-pointer"
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-72 text-xs text-[#252B35]">
          <p className="font-semibold text-[#102541]">Daily Digest Emails</p>
          <p className="mt-1 leading-relaxed text-[#667085]">
            When enabled, you receive a single daily summary of unread compliance
            alerts, overdue rent notices, and urgent maintenance SLA updates.
            Currently stored in local frontend preferences (email dispatch pending
            backend integration).
          </p>
        </PopoverContent>
      </Popover>

      <span className="rounded-md bg-[#F1F3F6] px-2 py-0.5 text-[11px] font-medium text-[#667085]">
        Optional
      </span>

      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-[10px] font-semibold",
          enabled
            ? "bg-[#16A34A]/12 text-[#16A34A]"
            : "bg-[#F1F5F9] text-[#667085]"
        )}
      >
        {enabled ? "On" : "Off"}
      </span>
    </div>
  );
}

export function NotificationCategoryIcon({
  notification,
}: {
  notification: NotificationRecord;
}) {
  if (notification.badgeLabel.toLowerCase().includes("sla")) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DC2626]/10 text-[#DC2626]">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }
  if (notification.category === "Expiring Certificates") {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D97706]/12 text-[#B8955C]">
        <Award className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }
  if (notification.category === "Overdue Rent") {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DC2626]/10 text-[#DC2626]">
        <Coins className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }
  if (notification.category === "Maintenance") {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2563EB]/10 text-[#2563EB]">
        <Wrench className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }
  if (notification.category === "Lease / Contract Expiries") {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7C3AED]/10 text-[#7C3AED]">
        <FileText className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }
  if (notification.category === "Inspections") {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16A34A]/10 text-[#16A34A]">
        <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1F3F6] text-[#475569]">
      <Bell className="h-5 w-5" aria-hidden="true" />
    </div>
  );
}

export function NotificationStatusBadge({
  label,
  severity,
}: {
  label: string;
  severity: NotificationRecord["severity"];
}) {
  const styles: Record<NotificationRecord["severity"], string> = {
    warning: "bg-[#D97706]/12 text-[#B45309]",
    danger: "bg-[#DC2626]/10 text-[#DC2626]",
    info: "bg-[#2563EB]/10 text-[#2563EB]",
    purple: "bg-[#7C3AED]/10 text-[#7C3AED]",
    success: "bg-[#16A34A]/10 text-[#16A34A]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold",
        styles[severity]
      )}
    >
      {label}
    </span>
  );
}

export function NotificationDetailDialog({
  notification,
  onOpenChange,
  onMarkRead,
}: {
  notification: NotificationRecord | null;
  onOpenChange: (open: boolean) => void;
  onMarkRead: (id: string) => void;
}) {
  return (
    <Dialog open={notification !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        {notification && (
          <>
            <DialogHeader>
              <div className="mb-1 flex items-center gap-2">
                <NotificationStatusBadge
                  label={notification.badgeLabel}
                  severity={notification.severity}
                />
                <span className="text-xs text-[#667085]">
                  {notification.read ? "Read" : "Unread"}
                </span>
              </div>
              <DialogTitle>{notification.title}</DialogTitle>
              <DialogDescription>{notification.dateTimeLabel}</DialogDescription>
            </DialogHeader>

            <div className="space-y-3 text-sm">
              <p className="rounded-lg border border-[#E5E7EB] bg-[#FAF8F4] p-3.5 text-[#252B35]">
                {notification.detailsSummary}
              </p>

              <dl className="divide-y divide-[#EEF0F4] text-xs">
                <div className="flex justify-between py-2">
                  <dt className="text-[#667085]">Related Record</dt>
                  <dd className="font-semibold text-[#252B35]">
                    {notification.relatedLabel}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#667085]">Recipient / Department</dt>
                  <dd className="font-semibold text-[#252B35]">
                    {notification.recipientDepartment}
                  </dd>
                </div>
              </dl>
            </div>

            <DialogFooter>
              {!notification.read && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onMarkRead(notification.id)}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Mark Read
                </Button>
              )}
              {notification.viewRecordHref ? (
                <Button
                  asChild
                  className="bg-[#102541] text-white hover:bg-[#19355B]"
                >
                  <Link href={notification.viewRecordHref}>
                    Open Record
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="bg-[#102541] text-white hover:bg-[#19355B]"
                >
                  Close
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
