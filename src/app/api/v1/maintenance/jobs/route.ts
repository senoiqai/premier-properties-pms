import { requireAuth } from "@/server/auth/session";
import { created, ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  createMaintenanceJob,
  createMaintenanceJobSchema,
  listMaintenanceJobs,
} from "@/server/modules/maintenance/maintenance.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const sp = request.nextUrl.searchParams;
  const jobs = await listMaintenanceJobs(ctx, {
    branchId: sp.get("branchId") ?? undefined,
    propertyId: sp.get("propertyId") ?? undefined,
    status: sp.get("status") ?? undefined,
    priority: sp.get("priority") ?? undefined,
  });
  return ok(jobs);
});

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, createMaintenanceJobSchema);
  const job = await createMaintenanceJob(ctx, body, requestId);
  return created(job);
});
