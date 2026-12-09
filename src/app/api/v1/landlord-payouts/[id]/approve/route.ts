import { requireAuth } from "@/server/auth/session";
import { ok, withApiHandler } from "@/server/http/response";
import { updatePayoutStatus } from "@/server/modules/finance/finance.service";

export const POST = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const updated = await updatePayoutStatus(
      ctx,
      id,
      { status: "Processing" },
      requestId
    );
    return ok(updated);
  }
);
