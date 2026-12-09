import { requireAuth } from "@/server/auth/session";
import { created, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  createAdobeAgreement,
  createAgreementSchema,
} from "@/server/integrations/adobe-sign/adobe-sign.service";

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, createAgreementSchema);
  const idempotencyHeader = request.headers.get("idempotency-key") ?? undefined;
  const agreement = await createAdobeAgreement(
    ctx,
    { ...body, idempotencyKey: body.idempotencyKey ?? idempotencyHeader },
    requestId
  );
  return created(agreement);
});
