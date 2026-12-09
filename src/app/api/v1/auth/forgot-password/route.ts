import { z } from "zod";
import { createPasswordResetRequest } from "@/server/auth/auth.service";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import { assertRateLimit } from "@/server/utils/rate-limit";
import { getClientIp } from "@/server/http/response";

const schema = z.object({
  email: z.string().trim().email(),
});

export const POST = withApiHandler(async (request) => {
  assertRateLimit(`forgot:${getClientIp(request)}`, 10, 60_000);
  const body = await parseJsonBody(request, schema);
  const res = await createPasswordResetRequest(body.email);
  return ok(res);
});
