import { requireAuth } from "@/server/auth/session";
import { accepted, parseJsonBody, withApiHandler } from "@/server/http/response";
import { queueExportSchema, queueReportExport } from "@/server/modules/reports/reports.service";
import { assertRateLimit } from "@/server/utils/rate-limit";

export const POST = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  assertRateLimit(`export:${ctx.userId}`, 15, 60_000);
  const body = await parseJsonBody(request, queueExportSchema);
  const job = await queueReportExport(ctx, body);
  return accepted(job);
});
