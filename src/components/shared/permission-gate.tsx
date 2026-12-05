"use client";

import React from "react";
import { usePermissions } from "@/hooks/use-permissions";
import type { Permission } from "@/types/entities";

interface PermissionGateProps {
  permission?: Permission;
  anyOf?: Permission[];
  allOf?: Permission[];
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Presentation-only permission wrapper.
 * Hides UI actions when the current user lacks the required permission.
 */
export function PermissionGate({
  permission,
  anyOf,
  allOf,
  fallback = null,
  children,
}: PermissionGateProps) {
  const { can, canAny, canAll } = usePermissions();

  const allowed =
    (permission ? can(permission) : true) &&
    (anyOf ? canAny(anyOf) : true) &&
    (allOf ? canAll(allOf) : true);

  if (!allowed) return <>{fallback}</>;
  return <>{children}</>;
}
