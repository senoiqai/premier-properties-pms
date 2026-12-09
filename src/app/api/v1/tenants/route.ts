import { requireAuth } from "@/server/auth/session";
import { created, ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  createTenant,
  createTenantSchema,
  listTenants,
} from "@/server/modules/tenants/tenants.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const sp = request.nextUrl.searchParams;
  const items = await listTenants(ctx, {
    branchId: sp.get("branchId") ?? undefined,
    search: sp.get("search") ?? sp.get("q") ?? undefined,
    type: sp.get("type") ?? undefined,
  });
  return ok(items);
});

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, createTenantSchema);
  const createdTenant = await createTenant(ctx, body, requestId);
  return created(createdTenant);
});
