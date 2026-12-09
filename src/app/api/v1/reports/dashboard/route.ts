import { requireAuth } from "@/server/auth/session";
import { ok, withApiHandler } from "@/server/http/response";
import {
  getDashboardSummary,
  getPortfolioAndFinancialReport,
} from "@/server/modules/reports/reports.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const branchId = request.nextUrl.searchParams.get("branchId") ?? undefined;
  const [summary, report] = await Promise.all([
    getDashboardSummary(ctx, branchId),
    getPortfolioAndFinancialReport(ctx, branchId),
  ]);
  return ok({ summary, report });
});
