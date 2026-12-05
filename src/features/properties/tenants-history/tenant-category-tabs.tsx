"use client";

import React from "react";
import type { TenantCategoryTab } from "@/features/properties/tenants-history/types";
import { cn } from "@/lib/utils";

interface TenantCategoryTabsProps {
  activeCategory: TenantCategoryTab;
  onChange: (tab: TenantCategoryTab) => void;
}

const CATEGORY_TABS: { id: TenantCategoryTab; label: string }[] = [
  { id: "current", label: "Current Tenants" },
  { id: "previous", label: "Previous Tenants" },
  { id: "council", label: "Council Placements" },
];

export function TenantCategoryTabs({
  activeCategory,
  onChange,
}: TenantCategoryTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Tenant category filter"
      className="tabs-scroll-row gap-2.5 pb-0.5"
    >
      {CATEGORY_TABS.map((tab) => {
        const selected = activeCategory === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={(e) => {
              onChange(tab.id);
              e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
            }}
            className={cn(
              "h-9 shrink-0 rounded-md border px-4 text-xs font-medium transition-colors snap-start whitespace-nowrap cursor-pointer sm:text-sm",
              selected
                ? "border-[#0B1F3B] bg-[#0B1F3B] text-white"
                : "border-[#E5E0D8] bg-white text-[#2F2F2F] hover:border-[#C9C1B4] hover:bg-[#FAF8F4]"
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
