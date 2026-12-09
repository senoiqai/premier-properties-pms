import { requireAuth } from "@/server/auth/session";
import { ok, withApiHandler } from "@/server/http/response";
import { archiveBranch, getBranchById } from "@/server/modules/admin/admin.service";

export const GET = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const branch = await getBranchById(ctx, id);
    return ok(branch);
  }
);

export const DELETE = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const branch = await archiveBranch(ctx, id, requestId);
    return ok(branch);
  }
);
