import crypto from "node:crypto";
import { requireAuth } from "@/server/auth/session";
import { assertDirector } from "@/server/authorization/policy";
import { ok, withApiHandler } from "@/server/http/response";
import { buildGoogleOAuthUrl } from "@/server/integrations/storage/google-drive.provider";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  assertDirector(ctx);
  const state = crypto.randomBytes(16).toString("hex");
  return ok({
    configured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_REDIRECT_URI),
    authUrl: buildGoogleOAuthUrl(state),
    state,
  });
});
