"use client";

import React from "react";
import { cn } from "@/lib/utils";
import type {
  AuditActionType,
  BranchPropertyStatus,
  BranchStatus,
  EmployeeStatus,
} from "@/features/administration/data/admin-module-data";

export function EmployeeStatusBadge({
  status,
  className,
}: {
  status: EmployeeStatus;
  className?: string;
}) {
  const styles: Record<EmployeeStatus, { pill: string; dot: string }> = {
    Active: {
      pill: "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]",
      dot: "bg-[#16A34A]",
    },
    Invited: {
      pill: "bg-[#DBEAFE] text-[#2563EB] border-[#BFDBFE]",
      dot: "bg-[#2563EB]",
    },
    Suspended: {
      pill: "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]",
      dot: "bg-[#DC2626]",
    },
  };

  const s = styles[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        s.pill,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} aria-hidden="true" />
      {status}
    </span>
  );
}

export function BranchStatusBadge({
  status,
  className,
}: {
  status: BranchStatus;
  className?: string;
}) {
  const active = status === "Active";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        active
          ? "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]"
          : "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]",
        className
      )}
    >
      <span
        className={cn("h-1.5 w-1.5 rounded-full", active ? "bg-[#16A34A]" : "bg-[#DC2626]")}
        aria-hidden="true"
      />
      {status}
    </span>
  );
}

export function PropertyStatusBadge({
  status,
  className,
}: {
  status: BranchPropertyStatus;
  className?: string;
}) {
  const map: Record<BranchPropertyStatus, { pill: string; dot: string }> = {
    Active: {
      pill: "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]",
      dot: "bg-[#16A34A]",
    },
    Vacant: {
      pill: "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]",
      dot: "bg-[#D97706]",
    },
    Maintenance: {
      pill: "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]",
      dot: "bg-[#DC2626]",
    },
  };

  const s = map[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        s.pill,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} aria-hidden="true" />
      {status}
    </span>
  );
}

export function AuditActionBadge({ action }: { action: AuditActionType }) {
  const styles: Record<AuditActionType, string> = {
    Created: "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]",
    Updated: "bg-[#DBEAFE] text-[#2563EB] border-[#BFDBFE]",
    Deleted: "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]",
    Uploaded: "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]",
    "Permission Changed": "bg-[#F4EFE6] text-[#8E6F3E] border-[#E2D6C1]",
    "Employee Activated": "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]",
    "Employee Suspended": "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]",
    "Branch Updated": "bg-[#DBEAFE] text-[#2563EB] border-[#BFDBFE]",
    Assigned: "bg-[#E0E7FF] text-[#4338CA] border-[#C7D2FE]",
    Reassigned: "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]",
    Removed: "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]",
    "Password Reset": "bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        styles[action]
      )}
    >
      {action}
    </span>
  );
}
