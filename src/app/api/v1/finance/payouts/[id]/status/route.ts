import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  updatePayoutStatus,
  updatePayoutStatusSchema,
} from "@/server/modules/finance/finance.service";

export const PATCH = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(request, updatePayoutStatusSchema);
    const updated = await updatePayoutStatus(ctx, id, body, requestId);
    return ok(updated);
  }
);
