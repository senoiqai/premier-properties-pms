import { requireAuth } from "@/server/auth/session";
import { created, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  createDocumentMetadata,
  linkExistingDriveFileSchema,
} from "@/server/modules/documents/documents.service";

export const POST = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(
      request,
      linkExistingDriveFileSchema.omit({ providerFileId: true }).extend({
        providerFileId: linkExistingDriveFileSchema.shape.providerFileId.optional(),
      })
    );
    const linked = await createDocumentMetadata(
      ctx,
      { ...body, providerFileId: body.providerFileId ?? id },
      requestId
    );
    return created(linked);
  }
);
