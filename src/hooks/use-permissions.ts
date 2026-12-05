"use client";

import { useMemo } from "react";
import { hasRolePermission, ROLE_DEFINITIONS } from "@/config/permissions";
import { useAuth } from "@/hooks/use-auth";
import type { Permission, UserRole } from "@/types/entities";

/**
 * Presentation-level permission helper.
 * NOTE: The backend team enforces authoritative authorization on every API endpoint.
 */
export function usePermissions() {
  const { user } = useAuth();

  return useMemo(() => {
    const role: UserRole | null = user?.role ?? null;
    const permissions: Permission[] = role
      ? ROLE_DEFINITIONS[role]?.permissions ?? []
      : [];

    const can = (permission: Permission): boolean => {
      if (!role) return false;
      return hasRolePermission(role, permission);
    };

    const canAny = (required: Permission[]): boolean =>
      required.some((permission) => can(permission));

    const canAll = (required: Permission[]): boolean =>
      required.every((permission) => can(permission));

    const hasRole = (allowedRoles: UserRole[]): boolean =>
      role !== null && allowedRoles.includes(role);

    return {
      role,
      permissions,
      can,
      canAny,
      canAll,
      hasRole,
    };
  }, [user]);
}
