"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useBranch } from "@/hooks/use-branch";
import { usePermissions } from "@/hooks/use-permissions";
import {
  resolveCrossModulePropertyLink,
  type CrossModulePropertyReference,
} from "@/features/properties/shared/resolve-property-link";
import { cn } from "@/lib/utils";

interface SafePropertyLinkProps {
  reference: CrossModulePropertyReference;
  children: ReactNode;
  className?: string;
  unresolvedClassName?: string;
  /** When true, appends a subtle non-interactive indicator when no verified canonical link exists. */
  showUnlinkedBadge?: boolean;
  /** Optional custom fallback when the property cannot be safely linked (e.g. an Actions column). */
  unresolvedFallback?: ReactNode;
  onClick?: () => void;
}

/**
 * Safely renders a cross-module link to a canonical `/properties/...` route.
 *
 * - Navigates ONLY when `resolveCrossModulePropertyLink` confirms an exact
 *   physical address + postcode match AND the user holds `properties:view`.
 * - When unresolved, preserves the original property label as non-navigating
 *   text so colliding legacy IDs never open an unrelated canonical property.
 */
export function SafePropertyLink({
  reference,
  children,
  className,
  unresolvedClassName,
  showUnlinkedBadge = false,
  unresolvedFallback,
  onClick,
}: SafePropertyLinkProps) {
  const { can } = usePermissions();
  const { canAccessBranch } = useBranch();
  const resolution = resolveCrossModulePropertyLink(reference);

  if (resolution.resolved) {
    if (!can("properties:view") || !canAccessBranch(resolution.canonicalBranchId)) {
      return (
        <span className={cn("text-[#252B35]", unresolvedClassName)}>
          {children}
        </span>
      );
    }

    return (
      <Link
        href={resolution.href}
        onClick={onClick}
        className={className}
      >
        {children}
      </Link>
    );
  }

  if (unresolvedFallback !== undefined) {
    return (
      <span title={resolution.detail} className="inline-flex items-center">
        {unresolvedFallback}
      </span>
    );
  }

  return (
    <span
      title={resolution.detail}
      className={cn(
        "inline-flex flex-wrap items-center gap-1.5 text-[#252B35]",
        unresolvedClassName
      )}
    >
      <span>{children}</span>
      {showUnlinkedBadge && (
        <span className="inline-flex items-center rounded border border-[#E5E7EB] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
          Not linked
        </span>
      )}
    </span>
  );
}
