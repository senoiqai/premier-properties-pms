import { z } from "zod";
import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/server/modules/reports/reports.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const items = await listNotifications(ctx);
  return ok(items);
});

export const PATCH = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(
    request,
    z.object({ id: z.string().uuid().optional(), markAll: z.boolean().optional() })
  );
  if (body.markAll || !body.id) {
    return ok(await markAllNotificationsRead(ctx));
  }
  return ok(await markNotificationRead(ctx, body.id));
});
