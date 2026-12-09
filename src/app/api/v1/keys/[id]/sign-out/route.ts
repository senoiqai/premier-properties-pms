import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  signOutKey,
  signOutKeySchema,
} from "@/server/modules/compliance/compliance.service";

export const POST = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(request, signOutKeySchema);
    const updated = await signOutKey(ctx, id, body, requestId);
    return ok(updated);
  }
);
