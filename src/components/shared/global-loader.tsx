"use client";

import React from "react";
import { useGlobalLoader } from "@/lib/global-loader";

const DOTS = [
  { cx: 50, cy: 14, r: 7.5, opacity: 1, delay: "0s" },
  { cx: 75.5, cy: 24.5, r: 6.8, opacity: 0.88, delay: "-0.125s" },
  { cx: 86, cy: 50, r: 6.1, opacity: 0.76, delay: "-0.25s" },
  { cx: 75.5, cy: 75.5, r: 5.4, opacity: 0.64, delay: "-0.375s" },
  { cx: 50, cy: 86, r: 4.7, opacity: 0.52, delay: "-0.5s" },
  { cx: 24.5, cy: 75.5, r: 4.0, opacity: 0.4, delay: "-0.625s" },
  { cx: 14, cy: 50, r: 3.4, opacity: 0.28, delay: "-0.75s" },
  { cx: 24.5, cy: 24.5, r: 2.8, opacity: 0.16, delay: "-0.875s" },
];

export function GlobalLoader() {
  const { isLoading } = useGlobalLoader();

  if (!isLoading) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0B1F3B]/15 backdrop-blur-[1px]"
    >
      <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-[#E5E0D8] bg-white/95 px-6 py-5 shadow-lg">
        <svg
          viewBox="0 0 100 100"
          className="h-11 w-11 animate-spin"
          style={{ animationDuration: "0.9s" }}
          aria-hidden="true"
        >
          {DOTS.map((dot, idx) => (
            <circle
              key={idx}
              cx={dot.cx}
              cy={dot.cy}
              r={dot.r}
              fill="#374151"
              fillOpacity={dot.opacity}
            />
          ))}
        </svg>
        <span className="text-xs font-medium tracking-wide text-[#374151]">
          Please wait...
        </span>
      </div>
    </div>
  );
}

