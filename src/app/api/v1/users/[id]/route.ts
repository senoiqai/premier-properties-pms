import { requireAuth } from "@/server/auth/session";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  listEmployees,
  updateEmployee,
  updateEmployeeSchema,
} from "@/server/modules/admin/admin.service";
import { NotFoundError } from "@/server/http/errors";

export const GET = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const all = await listEmployees(ctx);
    const emp = all.find((e) => e.id === id);
    if (!emp) throw new NotFoundError("Employee");
    return ok(emp);
  }
);

export const PATCH = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(request, updateEmployeeSchema);
    const updated = await updateEmployee(ctx, id, body, requestId);
    return ok(updated);
  }
);
