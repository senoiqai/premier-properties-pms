"use client";

import React, { useState } from "react";
import type { ComputedBranchMetrics } from "@/features/administration/data/admin-module-data";

interface DonutSegment {
  id: string;
  label: string;
  value: number;
  percent: number;
  color: string;
  detailText: string;
}

interface InteractiveDonutCardProps {
  title: string;
  centerPrimary: string;
  centerSecondary?: string;
  segments: DonutSegment[];
  ariaLabel: string;
}

function InteractiveDonutCard({
  title,
  centerPrimary,
  centerSecondary,
  segments,
  ariaLabel,
}: InteractiveDonutCardProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const size = 156;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const total = segments.reduce((sum, seg) => sum + Math.max(0, seg.value), 0);
  const activeSegment = segments.find((s) => s.id === hoveredId) ?? null;

  const arcs = segments.reduce<{
    offset: number;
    items: (DonutSegment & { dashLength: number; dashOffset: number })[];
  }>(
    (acc, seg) => {
      const ratio = total > 0 ? Math.max(0, seg.value) / total : 0;
      const dashLength = ratio * circumference;
      const item = {
        ...seg,
        dashLength,
        dashOffset: -acc.offset,
      };
      return {
        offset: acc.offset + dashLength,
        items: [...acc.items, item],
      };
    },
    { offset: 0, items: [] }
  ).items;

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-2xs">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-bold text-[#102541]">{title}</h3>
        {activeSegment && (
          <span
            role="status"
            className="rounded-md border border-[#E5E7EB] bg-[#FAF8F4] px-2.5 py-1 text-xs font-medium text-[#102541]"
          >
            {activeSegment.detailText}
          </span>
        )}
      </div>

      <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
        {/* Donut SVG */}
        <div className="relative flex items-center justify-center shrink-0">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={ariaLabel}
            className="-rotate-90 overflow-visible"
          >
            {/* Empty track */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#ECEFF3"
              strokeWidth={strokeWidth}
            />
            {arcs.map((arc) => {
              if (arc.dashLength <= 0) return null;
              const isHovered = hoveredId === arc.id;
              return (
                <circle
                  key={arc.id}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth={isHovered ? strokeWidth + 3 : strokeWidth}
                  strokeDasharray={`${arc.dashLength} ${circumference}`}
                  strokeDashoffset={arc.dashOffset}
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHoveredId(arc.id)}
                  onMouseLeave={() => setHoveredId(null)}
                >
                  <title>{arc.detailText}</title>
                </circle>
              );
            })}
          </svg>

          {/* Center text */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <span
              className={
                centerSecondary
                  ? "text-xl font-bold leading-tight text-[#102541]"
                  : "text-sm font-semibold text-[#102541]"
              }
            >
              {activeSegment ? `${activeSegment.percent}%` : centerPrimary}
            </span>
            {(activeSegment || centerSecondary) && (
              <span className="mt-0.5 text-[11px] font-medium text-[#667085] leading-tight">
                {activeSegment ? activeSegment.label : centerSecondary}
              </span>
            )}
          </div>
        </div>

        {/* Accessible Legend */}
        <ul className="space-y-3 min-w-[175px]">
          {segments.map((seg) => {
            const isHovered = hoveredId === seg.id;
            return (
              <li key={seg.id}>
                <button
                  type="button"
                  onMouseEnter={() => setHoveredId(seg.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(seg.id)}
                  onBlur={() => setHoveredId(null)}
                  className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                    isHovered ? "bg-[#FAF8F4]" : "hover:bg-[#FAF8F4]"
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-[3px]"
                    style={{ backgroundColor: seg.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#102541] leading-snug">
                      {seg.label}: {seg.percent}%
                    </p>
                    <p className="text-xs text-[#667085]">{seg.detailText}</p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export function BranchPerformanceCharts({
  branchName,
  metrics,
}: {
  branchName: string;
  metrics: ComputedBranchMetrics;
}) {
  const vacantUnits = Math.max(0, metrics.totalUnits - metrics.occupiedUnits);

  const occupancySegments: DonutSegment[] = [
    {
      id: "occupied",
      label: "Occupied",
      value: metrics.occupiedUnits,
      percent: metrics.occupancyPercent,
      color: "#157347",
      detailText: `${metrics.occupiedUnits} of ${metrics.totalUnits} units occupied (${metrics.occupancyPercent}%)`,
    },
    {
      id: "vacant",
      label: "Vacant",
      value: vacantUnits,
      percent: metrics.vacantPercent,
      color: "#D1D5DB",
      detailText: `${vacantUnits} of ${metrics.totalUnits} units vacant (${metrics.vacantPercent}%)`,
    },
  ];

  const portfolioSegments: DonutSegment[] = [
    {
      id: "private",
      label: "Private Properties",
      value: metrics.privateProperties,
      percent: metrics.privatePercent,
      color: "#102541",
      detailText: `${metrics.privateProperties} private properties (${metrics.privatePercent}%)`,
    },
    {
      id: "council",
      label: "Council Properties",
      value: metrics.councilProperties,
      percent: metrics.councilPercent,
      color: "#C8942E",
      detailText: `${metrics.councilProperties} council properties (${metrics.councilPercent}%)`,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <InteractiveDonutCard
        title="Occupancy Breakdown"
        centerPrimary={`${metrics.occupancyPercent}%`}
        centerSecondary="Occupied"
        segments={occupancySegments}
        ariaLabel={`${branchName} occupancy breakdown: ${metrics.occupancyPercent}% occupied and ${metrics.vacantPercent}% vacant`}
      />
      <InteractiveDonutCard
        title="Property Portfolio Type"
        centerPrimary="Properties"
        segments={portfolioSegments}
        ariaLabel={`${branchName} property portfolio type: ${metrics.privateProperties} private and ${metrics.councilProperties} council properties`}
      />
    </div>
  );
}
