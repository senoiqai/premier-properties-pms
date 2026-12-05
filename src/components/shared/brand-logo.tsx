import React from "react";
import { cn } from "@/lib/utils";

/**
 * Geometric Premier Properties house/P mark matching the approved Figma screens.
 */
export function BrandLogo({
  variant = "light",
  showWordmark = false,
  className,
}: {
  variant?: "light" | "dark";
  showWordmark?: boolean;
  className?: string;
}) {
  const strokeColor = variant === "light" ? "#D8DEE9" : "#2F2F2F";
  const accentColor = variant === "light" ? "#B08D57" : "#0B1F3B";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M5 17L20 5L35 17"
          stroke={strokeColor}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10 15V35M14.5 14V35"
          stroke={strokeColor}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M14.5 14H24.5C27.5 14 29.5 15.8 29.5 18.6C29.5 21.4 27.5 23.2 24.5 23.2H14.5"
          stroke={strokeColor}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="M18.5 17.5H23.5C24.9 17.5 25.8 18.2 25.8 19.3C25.8 20.4 24.9 21 23.5 21H18.5V28.5"
          stroke={accentColor}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span
          className={cn(
            "text-xl font-semibold tracking-tight",
            variant === "light" ? "text-white" : "text-[#0B1F3B]"
          )}
        >
          Premier Properties
        </span>
      )}
    </span>
  );
}
