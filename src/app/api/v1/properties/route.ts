import { requireAuth } from "@/server/auth/session";
import { created, ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  createProperty,
  createPropertySchema,
  listProperties,
} from "@/server/modules/properties/properties.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const sp = request.nextUrl.searchParams;
  const items = await listProperties(ctx, {
    branchId: sp.get("branchId") ?? undefined,
    classification: sp.get("classification") ?? undefined,
    portfolioStatus: sp.get("portfolioStatus") ?? undefined,
    postcode: sp.get("postcode") ?? undefined,
    search: sp.get("search") ?? sp.get("q") ?? undefined,
  });
  return ok(items);
});

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, createPropertySchema);
  const createdProp = await createProperty(ctx, body, requestId);
  return created(createdProp);
});
