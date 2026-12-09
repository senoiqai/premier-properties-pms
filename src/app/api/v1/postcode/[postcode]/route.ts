import { requireAuth } from "@/server/auth/session";
import { ok, withApiHandler } from "@/server/http/response";
import { lookupUkPostcode } from "@/server/integrations/postcode/postcode.service";
import { NotFoundError } from "@/server/http/errors";

export const GET = withApiHandler(
  async (request, context: { params: Promise<{ postcode: string }> }) => {
    await requireAuth(request);
    const { postcode } = await context.params;
    try {
      const result = await lookupUkPostcode(decodeURIComponent(postcode));
      return ok(result);
    } catch {
      throw new NotFoundError(`Postcode ${postcode}`);
    }
  }
);
