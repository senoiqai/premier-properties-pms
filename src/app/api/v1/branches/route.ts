import { requireAuth } from "@/server/auth/session";
import { created, ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  createBranch,
  createBranchSchema,
  listBranches,
} from "@/server/modules/admin/admin.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const branches = await listBranches(ctx);
  return ok(branches);
});

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, createBranchSchema);
  const branch = await createBranch(ctx, body, requestId);
  return created(branch);
});
