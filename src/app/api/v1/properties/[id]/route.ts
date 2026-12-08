import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  archiveProperty,
  getPropertyById,
  updateProperty,
  updatePropertySchema,
} from "@/server/modules/properties/properties.service";

export const GET = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const prop = await getPropertyById(ctx, id);
    return ok(prop);
  }
);

export const PATCH = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(request, updatePropertySchema);
    const updated = await updateProperty(ctx, id, body, requestId);
    return ok(updated);
  }
);

export const DELETE = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const archived = await archiveProperty(ctx, id, requestId);
    return ok(archived);
  }
);
