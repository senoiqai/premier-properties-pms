import React from "react";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon?: React.ReactNode;
  accent?: "navy" | "gold" | "emerald" | "red";
  className?: string;
}

export function KpiCard({
  label,
  value,
  helper,
  icon,
  accent = "navy",
  className,
}: KpiCardProps) {
  const iconTone = {
    navy: "bg-[#0B1F3B]/8 text-[#0B1F3B]",
    gold: "bg-[#B08D57]/14 text-[#9C7B48]",
    emerald: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-700",
  }[accent];

  return (
    <div
      className={cn(
        "rounded-xl border border-[#E5E0D8] bg-white p-5 shadow-[0_1px_3px_rgba(11,31,59,0.04)]",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-[#8A8F98]">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#0B1F3B]">
            {value}
          </p>
          {helper && <p className="mt-1 text-xs text-[#6B7280]">{helper}</p>}
        </div>
        {icon && (
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              iconTone
            )}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
