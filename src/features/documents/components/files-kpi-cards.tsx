"use client";

import React from "react";
import {
  Building2,
  FileText,
  Folder,
  User,
  Users,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type KpiQuickFilter =
  | "all"
  | "template"
  | "property"
  | "tenant"
  | "landlord"
  | "maintenance";

export function FilesKpiCards({
  kpis,
  activeFilter,
  onSelectFilter,
}: {
  kpis: {
    allFiles: number;
    templates: number;
    propertyFiles: number;
    tenantFiles: number;
    landlordFiles: number;
    maintenanceFiles: number;
  };
  activeFilter: KpiQuickFilter;
  onSelectFilter: (next: KpiQuickFilter) => void;
}) {
  const cards: {
    id: KpiQuickFilter;
    label: string;
    value: number;
    icon: React.ReactNode;
  }[] = [
    {
      id: "all",
      label: "All Files",
      value: kpis.allFiles,
      icon: <FileText className="h-6 w-6 text-[#2563EB]" aria-hidden="true" />,
    },
    {
      id: "template",
      label: "Templates",
      value: kpis.templates,
      icon: <Folder className="h-6 w-6 text-[#B8955C]" aria-hidden="true" />,
    },
    {
      id: "property",
      label: "Property Files",
      value: kpis.propertyFiles,
      icon: <Building2 className="h-6 w-6 text-[#102541]" aria-hidden="true" />,
    },
    {
      id: "tenant",
      label: "Tenant Files",
      value: kpis.tenantFiles,
      icon: <User className="h-6 w-6 text-[#7C3AED]" aria-hidden="true" />,
    },
    {
      id: "landlord",
      label: "Landlord Files",
      value: kpis.landlordFiles,
      icon: <Users className="h-6 w-6 text-[#B8955C]" aria-hidden="true" />,
    },
    {
      id: "maintenance",
      label: "Maintenance Files",
      value: kpis.maintenanceFiles,
      icon: <Wrench className="h-6 w-6 text-[#D97706]" aria-hidden="true" />,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => {
        const selected = activeFilter === card.id;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectFilter(card.id)}
            className={cn(
              "flex items-center gap-3 rounded-xl border bg-white px-4 py-3.5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#102541]",
              selected
                ? "border-[#102541] ring-1 ring-[#102541]/20 shadow-xs"
                : "border-[#E5E7EB] hover:border-[#C9C1B4]"
            )}
          >
            <div className="shrink-0">{card.icon}</div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#667085]">
                {card.label}
              </p>
              <p className="mt-0.5 text-xl font-bold leading-tight text-[#252B35]">
                {card.value}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
