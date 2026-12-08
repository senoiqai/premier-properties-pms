import { requireAuth } from "@/server/auth/session";
import { created, ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  createLandlord,
  createLandlordSchema,
  listLandlords,
} from "@/server/modules/landlords/landlords.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const sp = request.nextUrl.searchParams;
  const items = await listLandlords(ctx, {
    branchId: sp.get("branchId") ?? undefined,
    search: sp.get("search") ?? sp.get("q") ?? undefined,
  });
  return ok(items);
});

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, createLandlordSchema);
  const createdLl = await createLandlord(ctx, body, requestId);
  return created(createdLl);
});
