import { requireAuth } from "@/server/auth/session";
import { assertPermission } from "@/server/authorization/policy";
import { ok, withApiHandler } from "@/server/http/response";
import { runComplianceReminderSweep } from "@/server/modules/compliance/compliance.service";

export const POST = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  assertPermission(ctx, "compliance:write");
  const result = await runComplianceReminderSweep(ctx.companyId);
  return ok(result);
});
