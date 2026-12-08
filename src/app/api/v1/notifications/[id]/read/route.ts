import { requireAuth } from "@/server/auth/session";
import { ok, withApiHandler } from "@/server/http/response";
import { markNotificationRead } from "@/server/modules/reports/reports.service";

export const POST = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const items = await markNotificationRead(ctx, id);
    return ok(items);
  }
);
