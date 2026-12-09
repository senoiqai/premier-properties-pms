import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "light" | "dark";
  /** "navbar" sizes the monogram for the application header; "stacked" sizes it for auth and full-page cards */
  layout?: "navbar" | "stacked";
  /** Backwards-compatible flag: when true and layout is omitted, renders the larger stacked size */
  showWordmark?: boolean;
  className?: string;
}

const OFFICIAL_LOGO_SRC = "/images/premier-properties-logo.png";
const OFFICIAL_LOGO_WIDTH = 1024;
const OFFICIAL_LOGO_HEIGHT = 935;

/**
 * Official Premier Properties brand logo using the single transparent PNG house-shaped P monogram
 * without any additional text beside or below it.
 */
export function BrandLogo({
  variant = "light",
  layout,
  showWordmark = false,
  className,
}: BrandLogoProps) {
  const resolvedLayout = layout ?? (showWordmark ? "stacked" : "navbar");
  const isDarkVariant = variant === "dark";

  return (
    <span className={cn("inline-flex items-center justify-center select-none", className)}>
      <Image
        src={OFFICIAL_LOGO_SRC}
        alt="Premier Properties"
        width={OFFICIAL_LOGO_WIDTH}
        height={OFFICIAL_LOGO_HEIGHT}
        priority
        className={cn(
          "w-auto shrink-0 object-contain",
          resolvedLayout === "stacked" ? "h-16" : "h-10",
          isDarkVariant &&
            "[filter:brightness(0)_saturate(100%)_invert(11%)_sepia(37%)_saturate(1866%)_hue-rotate(192deg)_brightness(92%)_contrast(96%)]"
        )}
      />
    </span>
  );
}
