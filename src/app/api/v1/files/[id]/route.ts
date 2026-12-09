import { requireAuth } from "@/server/auth/session";
import { noContent, withApiHandler } from "@/server/http/response";
import { deleteDocument } from "@/server/modules/documents/documents.service";

export const DELETE = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    await deleteDocument(ctx, id, requestId);
    return noContent();
  }
);
