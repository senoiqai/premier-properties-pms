import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  getMaintenanceJobDetail,
  updateMaintenanceJob,
  updateMaintenanceJobSchema,
} from "@/server/modules/maintenance/maintenance.service";

export const GET = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const detail = await getMaintenanceJobDetail(ctx, id);
    return ok(detail);
  }
);

export const PATCH = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(request, updateMaintenanceJobSchema);
    const updated = await updateMaintenanceJob(ctx, id, body, requestId);
    return ok(updated);
  }
);
