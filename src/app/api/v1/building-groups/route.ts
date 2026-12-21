import { requireAuth } from "@/server/auth/session";
import { assertPermission } from "@/server/authorization/policy";
import { ok, withApiHandler } from "@/server/http/response";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  assertPermission(ctx, "properties:view");
  return ok([]);
});
