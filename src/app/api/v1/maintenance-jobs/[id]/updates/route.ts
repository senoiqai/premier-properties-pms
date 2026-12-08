import { requireAuth } from "@/server/auth/session";
import { created, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  addMaintenanceUpdate,
  addMaintenanceUpdateSchema,
} from "@/server/modules/maintenance/maintenance.service";

export const POST = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(request, addMaintenanceUpdateSchema);
    const update = await addMaintenanceUpdate(ctx, id, body, requestId);
    return created(update);
  }
);
