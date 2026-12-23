import { requireAuth } from "@/server/auth/session";
import { assertPermission } from "@/server/authorization/policy";
import { NotFoundError } from "@/server/http/errors";
import { withApiHandler } from "@/server/http/response";

export const GET = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }) => {
    const ctx = await requireAuth(request);
    assertPermission(ctx, "properties:view");
    const { id } = await context.params;
    throw new NotFoundError(`Building group ${id}`);
  }
);
