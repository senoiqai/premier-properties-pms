import { requireAuth } from "@/server/auth/session";
import { ok, withApiHandler } from "@/server/http/response";
import { openDocument } from "@/server/modules/documents/documents.service";

export const GET = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const access = await openDocument(ctx, id, requestId);
    return ok(access);
  }
);
