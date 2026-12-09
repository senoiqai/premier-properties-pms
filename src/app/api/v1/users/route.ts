import { requireAuth } from "@/server/auth/session";
import { created, ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  createEmployee,
  createEmployeeSchema,
  listEmployees,
} from "@/server/modules/admin/admin.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const branchId = request.nextUrl.searchParams.get("branchId") ?? undefined;
  const employees = await listEmployees(ctx, branchId);
  return ok(employees);
});

export const POST = withApiHandler(async (request, _ctx, requestId) => {
  const ctx = await requireAuth(request);
  const body = await parseJsonBody(request, createEmployeeSchema);
  const employee = await createEmployee(ctx, body, requestId);
  return created(employee);
});
