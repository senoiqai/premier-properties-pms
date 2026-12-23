import type { UserRole } from "@/types/entities";

export const PRIVILEGED_MFA_ROLES: ReadonlySet<UserRole> = new Set([
  "director",
  "finance_accountant",
]);

export const MFA_FAILURE_LIMIT = 5;
export const MFA_FAILURE_WINDOW_MS = 15 * 60_000;
export const LOGIN_FAILURE_LIMIT = 5;
export const LOGIN_FAILURE_WINDOW_MS = 15 * 60_000;

export function isPrivilegedMfaRole(role: string): boolean {
  return PRIVILEGED_MFA_ROLES.has(role as UserRole);
}

export function isMfaExemptEmail(email?: string | null): boolean {
  if (!email) return false;
  const exempt = (process.env.MFA_EXEMPT_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return exempt.includes(email.trim().toLowerCase());
}

export function mfaChallengeRequired(input: {
  role: string;
  email?: string | null;
  twoFactorEnabled: boolean;
  mfaVerified: boolean;
}): boolean {
  if (isMfaExemptEmail(input.email)) return false;
  if (input.mfaVerified) return false;
  if (input.twoFactorEnabled) return true;
  return isPrivilegedMfaRole(input.role);
}

export function mfaSetupRequired(input: {
  role: string;
  email?: string | null;
  twoFactorEnabled: boolean;
}): boolean {
  if (isMfaExemptEmail(input.email)) return false;
  return isPrivilegedMfaRole(input.role) && !input.twoFactorEnabled;
}
