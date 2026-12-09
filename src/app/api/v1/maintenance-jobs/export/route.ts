import { NextResponse } from "next/server";
import { requireAuth } from "@/server/auth/session";
import { withApiHandler } from "@/server/http/response";
import { exportMaintenanceJobsXlsx } from "@/server/modules/maintenance/maintenance.service";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireAuth(request);
  const sp = request.nextUrl.searchParams;
  const buffer = await exportMaintenanceJobsXlsx(ctx, {
    branchId: sp.get("branchId") ?? undefined,
    status: sp.get("status") ?? undefined,
  });

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="maintenance-tasks.xlsx"',
    },
  });
});
