import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  createDriveUploadSession,
  driveUploadSessionSchema,
} from "@/server/modules/documents/documents.service";

export const POST = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, driveUploadSessionSchema);
  const session = await createDriveUploadSession(ctx, body);
  return ok(session);
});
