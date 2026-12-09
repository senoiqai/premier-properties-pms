import { requireAuth } from "@/server/auth/session";
import { created, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  addMaintenanceQuote,
  addMaintenanceQuoteSchema,
} from "@/server/modules/maintenance/maintenance.service";

export const POST = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(request, addMaintenanceQuoteSchema);
    const quote = await addMaintenanceQuote(ctx, id, body, requestId);
    return created(quote);
  }
);
