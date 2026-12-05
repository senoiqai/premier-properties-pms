"use client";

import React from "react";
import { History, Landmark, Users } from "lucide-react";
import type { TenantCategoryTab } from "@/features/properties/tenants-history/types";
import { cn } from "@/lib/utils";

interface TenantSummaryCardsProps {
  currentCount: number;
  previousCount: number;
  councilCount: number;
  activeCategory: TenantCategoryTab;
  onSelectCategory: (tab: TenantCategoryTab) => void;
}

export function TenantSummaryCards({
  currentCount,
  previousCount,
  councilCount,
  activeCategory,
  onSelectCategory,
}: TenantSummaryCardsProps) {
  const cards: {
    id: TenantCategoryTab;
    count: number;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "current",
      count: currentCount,
      label: "Current Tenants",
      icon: <Users className="h-7 w-7 text-[#111827]" strokeWidth={1.8} aria-hidden="true" />,
    },
    {
      id: "previous",
      count: previousCount,
      label: "Previous Tenants",
      icon: <History className="h-7 w-7 text-[#111827]" strokeWidth={1.8} aria-hidden="true" />,
    },
    {
      id: "council",
      count: councilCount,
      label: "Council Placement",
      icon: <Landmark className="h-7 w-7 text-[#111827]" strokeWidth={1.8} aria-hidden="true" />,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {cards.map((card) => {
        const isActive = activeCategory === card.id;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectCategory(card.id)}
            className={cn(
              "flex items-center justify-center gap-4 rounded-xl bg-[#F5F5F5] px-6 py-5 text-left transition-colors hover:bg-[#ECECEC] cursor-pointer",
              isActive && "ring-1 ring-[#0B1F3B]/15"
            )}
          >
            <span className="shrink-0">{card.icon}</span>
            <span className="text-2xl font-bold tracking-tight text-[#111827]">
              {card.count}
            </span>
            <span className="text-base font-medium text-[#1F2937] whitespace-nowrap">
              {card.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
