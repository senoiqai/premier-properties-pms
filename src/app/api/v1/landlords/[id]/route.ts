import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import { updateLandlord, updateLandlordSchema } from "@/server/modules/landlords/landlords.service";

export const PATCH = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(request, updateLandlordSchema);
    const updated = await updateLandlord(ctx, id, body, requestId);
    return ok(updated);
  }
);
