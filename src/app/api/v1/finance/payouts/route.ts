import { requireAuth } from "@/server/auth/session";
import { ok, withApiHandler } from "@/server/http/response";
import { listLandlordPayouts } from "@/server/modules/finance/finance.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const branchId = request.nextUrl.searchParams.get("branchId") ?? undefined;
  const payouts = await listLandlordPayouts(ctx, { branchId });
  return ok(payouts);
});
