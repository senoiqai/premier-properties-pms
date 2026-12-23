import { z } from "zod";
import {
  confirmTwoFactorSetup,
  initiateTwoFactorSetup,
  verifySessionTwoFactor,
} from "@/server/auth/auth.service";
import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import { assertRateLimit } from "@/server/utils/rate-limit";

const codeSchema = z.object({
  code: z.string().trim().min(6).max(16),
});

function noStore<T extends Response>(response: T): T {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request, { allowUnverifiedMfa: true });
  assertRateLimit(`2fa-setup:${ctx.userId}`, 10, 15 * 60_000);
  const setup = await initiateTwoFactorSetup(ctx);
  return noStore(ok(setup));
});

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const action = request.nextUrl.searchParams.get("action") ?? "verify";
  const body = await parseJsonBody(request, codeSchema);

  if (action === "confirm") {
    const ctx = await requireAuth(request, { allowUnverifiedMfa: true });
    const result = await confirmTwoFactorSetup(ctx, body.code, requestId);
    return noStore(ok(result));
  }

  const ctx = await requireAuth(request, { allowUnverifiedMfa: true });
  const result = await verifySessionTwoFactor(ctx, body.code, requestId);
  return noStore(ok(result));
});
