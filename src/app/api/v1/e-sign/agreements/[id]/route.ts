import { requireAuth } from "@/server/auth/session";
import { ok, withApiHandler } from "@/server/http/response";
import { getAgreementById } from "@/server/integrations/adobe-sign/adobe-sign.service";

export const GET = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const agreement = await getAgreementById(ctx, id);
    return ok(agreement);
  }
);
