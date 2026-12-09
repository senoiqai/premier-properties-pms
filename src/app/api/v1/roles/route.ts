import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  listRolesAndPermissions,
  updateRolePermissions,
  updateRolePermissionsSchema,
} from "@/server/modules/admin/admin.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const data = await listRolesAndPermissions(ctx);
  return ok(data);
});

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, updateRolePermissionsSchema);
  const updated = await updateRolePermissions(ctx, body, requestId);
  return ok(updated);
});
