import { requireAuth } from "@/server/auth/session";
import { created, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  recordPayment,
  recordPaymentSchema,
} from "@/server/modules/finance/finance.service";

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, recordPaymentSchema);
  const idempotencyHeader = request.headers.get("idempotency-key") ?? undefined;
  const res = await recordPayment(
    ctx,
    { ...body, idempotencyKey: body.idempotencyKey ?? idempotencyHeader },
    requestId
  );
  return created(res);
});
