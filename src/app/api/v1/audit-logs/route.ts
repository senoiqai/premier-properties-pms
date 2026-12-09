import { requireAuth } from "@/server/auth/session";
import { parsePagination } from "@/server/http/pagination";
import { ok, withApiHandler } from "@/server/http/response";
import { listAuditLogs } from "@/server/modules/admin/admin.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const pagination = parsePagination(request);
  const sp = request.nextUrl.searchParams;
  const { items, total } = await listAuditLogs(ctx, {
    userId: sp.get("userId") ?? undefined,
    branchId: sp.get("branchId") ?? undefined,
    entityType: sp.get("entityType") ?? undefined,
    page: pagination.page,
    pageSize: pagination.pageSize,
  });
  return ok(items, {
    page: pagination.page,
    pageSize: pagination.pageSize,
    total,
  });
});
