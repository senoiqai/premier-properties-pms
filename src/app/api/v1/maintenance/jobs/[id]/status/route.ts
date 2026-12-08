import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  updateMaintenanceJob,
  updateMaintenanceJobSchema,
} from "@/server/modules/maintenance/maintenance.service";

export const PATCH = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(
      request,
      updateMaintenanceJobSchema.pick({ status: true })
    );
    const updated = await updateMaintenanceJob(ctx, id, body, requestId);
    return ok(updated);
  }
);
