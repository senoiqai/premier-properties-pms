import {
  extractSessionToken,
  resolveAuthContextFromToken,
  SESSION_COOKIE_NAME,
} from "@/server/auth/session";
import { signOutSession } from "@/server/auth/auth.service";
import { ok, withApiHandler } from "@/server/http/response";

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const token = await extractSessionToken(request);
  const ctx = token ? await resolveAuthContextFromToken(token) : null;
  await signOutSession(token, ctx, requestId);

  const response = ok({ signedOut: true });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
});
