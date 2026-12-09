import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  getSystemSettings,
  updateSettingsSchema,
  updateSystemSettings,
} from "@/server/modules/admin/admin.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const settings = await getSystemSettings(ctx);
  return ok(settings);
});

export const PATCH = withApiHandler(async (request, _ctx, requestId) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, updateSettingsSchema);
  const settings = await updateSystemSettings(ctx, body, requestId);
  return ok(settings);
});
