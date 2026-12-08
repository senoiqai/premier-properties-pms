import { prisma } from "@/server/db/prisma";
import { ok, withApiHandler } from "@/server/http/response";

export const GET = withApiHandler(async () => {
  await prisma.$queryRaw`SELECT 1`;
  return ok({
    status: "healthy",
    service: "premier-properties-pms-api",
    database: "postgresql",
    timestamp: new Date().toISOString(),
  });
});
