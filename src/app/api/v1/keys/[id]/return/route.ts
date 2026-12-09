import { requireAuth } from "@/server/auth/session";
import { ok, withApiHandler } from "@/server/http/response";
import { returnKey } from "@/server/modules/compliance/compliance.service";

export const POST = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const updated = await returnKey(ctx, id, requestId);
    return ok(updated);
  }
);
