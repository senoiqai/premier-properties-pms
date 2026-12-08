import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  recordSingleInvoicePayment,
  recordSingleInvoicePaymentSchema,
} from "@/server/modules/finance/finance.service";

export const POST = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(request, recordSingleInvoicePaymentSchema);
    const idempotencyHeader = request.headers.get("idempotency-key") ?? undefined;
    const updated = await recordSingleInvoicePayment(
      ctx,
      id,
      { ...body, idempotencyKey: body.idempotencyKey ?? idempotencyHeader },
      requestId
    );
    return ok(updated);
  }
);
