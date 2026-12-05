import React from "react";
import { cn } from "@/lib/utils";

type Tone = "success" | "danger" | "warning" | "info" | "neutral" | "gold";

const STATUS_TONE_MAP: Record<string, Tone> = {
  // Positive / Active
  Active: "success",
  Booked: "success",
  Occupied: "success",
  Valid: "success",
  Paid: "success",
  Completed: "success",
  Approved: "success",
  "In Office": "success",
  Available: "success",
  // Negative / Urgent
  Unavailable: "danger",
  Expired: "danger",
  Overdue: "danger",
  Arrears: "danger",
  Emergency: "danger",
  Missing: "danger",
  Rejected: "danger",
  Lost: "danger",
  Suspended: "danger",
  Terminated: "danger",
  // Warning / Pending
  "Expiring Soon": "warning",
  "Action Required": "warning",
  "Pending Renewal": "warning",
  "Pending Approval": "warning",
  Pending: "warning",
  Partial: "warning",
  Urgent: "warning",
  "Awaiting Parts": "warning",
  "Notice Given": "warning",
  "On Hold": "warning",
  "Expiring Insurance": "warning",
  "Under Maintenance": "warning",
  "On Leave": "warning",
  Onboarding: "warning",
  // Info / In Progress
  "In Progress": "info",
  Scheduled: "info",
  Assigned: "info",
  Processing: "info",
  "Signed Out": "info",
  Reserved: "gold",
  Open: "info",
  Routine: "info",
  // Neutral
  Incomplete: "neutral",
  Archived: "neutral",
  Vacant: "neutral",
  Inactive: "neutral",
  Former: "neutral",
  Cancelled: "neutral",
  Low: "neutral",
};

const TONE_STYLES: Record<Tone, string> = {
  success: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  danger: "bg-red-50 text-red-700 border-red-200/80",
  warning: "bg-amber-50 text-amber-800 border-amber-200/80",
  info: "bg-sky-50 text-sky-800 border-sky-200/80",
  gold: "bg-[#F4EFE6] text-[#8E6F3E] border-[#B08D57]/35",
  neutral: "bg-slate-100 text-slate-600 border-slate-200/80",
};

const DOT_STYLES: Record<Tone, string> = {
  success: "bg-emerald-500",
  danger: "bg-red-500",
  warning: "bg-amber-500",
  info: "bg-sky-500",
  gold: "bg-[#B08D57]",
  neutral: "bg-slate-400",
};

interface StatusBadgeProps {
  status: string;
  variant?: "pill" | "text";
  showDot?: boolean;
  className?: string;
}

export function StatusBadge({
  status,
  variant = "pill",
  showDot = false,
  className,
}: StatusBadgeProps) {
  const tone: Tone = STATUS_TONE_MAP[status] ?? "neutral";

  if (variant === "text") {
    const textColors: Record<Tone, string> = {
      success: "text-emerald-700",
      danger: "text-red-700",
      warning: "text-amber-700",
      info: "text-sky-700",
      gold: "text-[#8E6F3E]",
      neutral: "text-[#6B7280]",
    };
    return (
      <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium", textColors[tone], className)}>
        {showDot && <span className={cn("h-1.5 w-1.5 rounded-full", DOT_STYLES[tone])} aria-hidden="true" />}
        {status}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        TONE_STYLES[tone],
        className
      )}
    >
      {showDot && <span className={cn("h-1.5 w-1.5 rounded-full", DOT_STYLES[tone])} aria-hidden="true" />}
      {status}
    </span>
  );
}
