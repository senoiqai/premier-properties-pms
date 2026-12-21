import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  updateCompliance,
  updateComplianceSchema,
} from "@/server/modules/compliance/compliance.service";

export const PATCH = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(request, updateComplianceSchema);
    const updated = await updateCompliance(ctx, id, body, requestId);
    return ok(updated);
  }
);
