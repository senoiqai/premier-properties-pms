import { requireAuth } from "@/server/auth/session";
import { created, ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  createInvoice,
  createInvoiceSchema,
  listRentIncome,
} from "@/server/modules/finance/finance.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const sp = request.nextUrl.searchParams;
  const items = await listRentIncome(ctx, {
    branchId: sp.get("branchId") ?? undefined,
    propertyId: sp.get("propertyId") ?? undefined,
    status: sp.get("status") ?? undefined,
  });
  return ok(items);
});

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, createInvoiceSchema);
  const invoice = await createInvoice(ctx, body, requestId);
  return created(invoice);
});
