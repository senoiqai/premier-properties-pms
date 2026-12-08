import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  changeDocumentConfidentiality,
  changeConfidentialitySchema,
} from "@/server/modules/documents/documents.service";

export const PATCH = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(request, changeConfidentialitySchema);
    const updated = await changeDocumentConfidentiality(
      ctx,
      id,
      body.isConfidential,
      requestId
    );
    return ok(updated);
  }
);
