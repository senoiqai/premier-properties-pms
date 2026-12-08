import { Prisma } from "@prisma/client";
import { prisma, type DbClient } from "@/server/db/prisma";

export interface AuditLogInput {
  companyId: string;
  branchId?: string | null;
  actorUserId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  beforeJson?: unknown;
  afterJson?: unknown;
  metadataJson?: unknown;
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

function toJsonValue(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === undefined || value === null) return undefined;
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

export async function recordAuditLog(
  input: AuditLogInput,
  db: DbClient = prisma
): Promise<void> {
  await db.auditLog.create({
    data: {
      companyId: input.companyId,
      branchId: input.branchId ?? null,
      actorUserId: input.actorUserId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      beforeJson: toJsonValue(input.beforeJson),
      afterJson: toJsonValue(input.afterJson),
      metadataJson: toJsonValue(input.metadataJson),
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
      requestId: input.requestId ?? null,
    },
  });
}
