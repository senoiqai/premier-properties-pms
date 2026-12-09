import { requireAuth } from "@/server/auth/session";
import { toAuthUserDto } from "@/server/auth/auth.service";
import { ok, withApiHandler } from "@/server/http/response";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request, { allowUnverifiedMfa: true });
  return ok({
    user: toAuthUserDto(ctx),
    permissions: Array.from(ctx.permissions),
    allowedBranchIds: ctx.allowedBranchIds,
    isAllBranches: ctx.isAllBranches,
    mfaVerified: ctx.mfaVerified,
    twoFactorEnabled: ctx.twoFactorEnabled,
  });
});
