import { requireAuth } from "@/server/auth/session";
import { created, ok, parseJsonBody, withApiHandler } from "@/server/http/response";
import {
  createUnit,
  createUnitSchema,
  listUnits,
} from "@/server/modules/units/units.service";

export const GET = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const units = await listUnits(ctx, { propertyId: id });
    return ok(units);
  }
);

export const POST = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }, requestId) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const body = await parseJsonBody(request, createUnitSchema.omit({ propertyId: true }));
    const unit = await createUnit(ctx, { ...body, propertyId: id }, requestId);
    return created(unit);
  }
);
