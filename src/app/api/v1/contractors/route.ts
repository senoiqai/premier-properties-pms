import { requireAuth } from "@/server/auth/session";
import { created, ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  createContractor,
  createContractorSchema,
  listContractors,
} from "@/server/modules/maintenance/maintenance.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const items = await listContractors(ctx);
  return ok(items);
});

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, createContractorSchema);
  const createdContractor = await createContractor(ctx, body, requestId);
  return created(createdContractor);
});
