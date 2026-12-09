import { requireAuth } from "@/server/auth/session";
import { created, ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  createCompliance,
  createComplianceSchema,
  listCompliance,
} from "@/server/modules/compliance/compliance.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const sp = request.nextUrl.searchParams;
  const items = await listCompliance(ctx, {
    branchId: sp.get("branchId") ?? undefined,
    propertyId: sp.get("propertyId") ?? undefined,
  });
  return ok(items);
});

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, createComplianceSchema);
  const item = await createCompliance(ctx, body, requestId);
  return created(item);
});
