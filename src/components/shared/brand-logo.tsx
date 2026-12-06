import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "light" | "dark";
  /** "navbar" uses the compact official emblem + horizontal PREMIER PROPERTIES lockup; "stacked" uses the full official emblem + wordmark artwork */
  layout?: "navbar" | "stacked";
  /** Backwards-compatible flag: when true and layout is omitted, renders the full stacked official logo */
  showWordmark?: boolean;
  className?: string;
}

/**
 * Official Premier Properties brand logo using the original transparent artwork assets.
 */
export function BrandLogo({
  variant = "light",
  layout,
  showWordmark = false,
  className,
}: BrandLogoProps) {
  const resolvedLayout = layout ?? (showWordmark ? "stacked" : "navbar");

  if (resolvedLayout === "stacked") {
    const src =
      variant === "light"
        ? "/images/premier-properties-logo-light.png"
        : "/images/premier-properties-logo-dark.png";

    return (
      <span className={cn("inline-flex items-center justify-center", className)}>
        <Image
          src={src}
          alt="Premier Properties"
          width={290}
          height={265}
          priority
          className="h-24 w-auto object-contain select-none"
        />
      </span>
    );
  }

  const emblemSrc =
    variant === "light"
      ? "/images/premier-properties-emblem-light.png"
      : "/images/premier-properties-emblem-dark.png";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <Image
        src={emblemSrc}
        alt="Premier Properties emblem"
        width={154}
        height={166}
        priority
        className="h-9 w-auto shrink-0 object-contain"
      />
      <span className="hidden sm:flex flex-col justify-center leading-none">
        <span
          className={cn(
            "font-serif text-[13px] font-semibold uppercase tracking-[0.16em] leading-none",
            variant === "light" ? "text-white" : "text-[#102541]"
          )}
        >
          PREMIER
        </span>
        <span
          className={cn(
            "mt-1 font-serif text-[8.5px] font-medium uppercase tracking-[0.26em] leading-none",
            variant === "light" ? "text-white/75" : "text-[#6B7280]"
          )}
        >
          PROPERTIES
        </span>
      </span>
    </span>
  );
}
