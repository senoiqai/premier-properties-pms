import { requireAuth } from "@/server/auth/session";
import { ok, withApiHandler } from "@/server/http/response";
import { markAllNotificationsRead } from "@/server/modules/reports/reports.service";

export const POST = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const items = await markAllNotificationsRead(ctx);
  return ok(items);
});
