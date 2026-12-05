"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface RouteTabItem {
  label: string;
  href: string;
  badge?: number;
}

export function ModuleRouteTabs({
  items,
  ariaLabel,
}: {
  items: RouteTabItem[];
  ariaLabel: string;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label={ariaLabel} className="tabs-scroll-row gap-2 pb-1">
      {items.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors snap-start whitespace-nowrap",
              isActive
                ? "border-[#0B1F3B] bg-[#0B1F3B] text-white shadow-xs"
                : "border-[#DCD6CC] bg-white text-[#2F2F2F] hover:border-[#B08D57] hover:text-[#0B1F3B]"
            )}
          >
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none",
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-[#F4EFE6] text-[#0B1F3B]"
                )}
              >
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
