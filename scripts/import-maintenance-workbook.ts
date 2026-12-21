/**
 * Premier Properties — Maintenance Workbook Migration Script (Blueprint Section 15)
 * Usage: npx tsx scripts/import-maintenance-workbook.ts <path-to-workbook.xlsx> [--dry-run]
 */
import fs from "node:fs";
import * as XLSX from "xlsx";
import {
  LandlordSignoffStatus,
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceStatus,
  OrganisedBy,
  PaymentResponsibility,
  PrismaClient,
} from "@prisma/client";

const prisma = new PrismaClient();

function normalizeWhitespace(val: unknown): string {
  return String(val ?? "").replace(/\s+/g, " ").trim();
}

function parseDateSafe(raw: unknown): Date | null {
  const s = normalizeWhitespace(raw);
  if (!s || /^\d{4}-\d{2}-\d{2} to \d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const dt = new Date(s);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function parseScheduledRange(raw: unknown): { start: Date | null; end: Date | null } {
  const s = normalizeWhitespace(raw);
  if (!s) return { start: null, end: null };
  const parts = s.split(/\s+-\s+/);
  const start = parseDateSafe(parts[0]);
  const end = parts[1] ? parseDateSafe(parts[1]) : start;
  return { start, end };
}

function mapCategory(raw: string): MaintenanceCategory {
  const lower = raw.toLowerCase();
  if (lower.includes("plumb")) return MaintenanceCategory.PLUMBING;
  if (lower.includes("electr")) return MaintenanceCategory.ELECTRICAL;
  if (lower.includes("boiler")) return MaintenanceCategory.BOILER_REPAIRS;
  if (lower.includes("heat")) return MaintenanceCategory.HEATING_GAS;
  if (lower.includes("pest")) return MaintenanceCategory.PEST_CONTROL;
  if (lower.includes("roof")) return MaintenanceCategory.ROOFING;
  if (lower.includes("window")) return MaintenanceCategory.WINDOW_REPAIRS;
  if (lower.includes("block")) return MaintenanceCategory.BLOCKAGE;
  return MaintenanceCategory.GENERAL_REPAIRS;
}

function mapPriority(raw: string): MaintenancePriority {
  const lower = raw.toLowerCase();
  if (lower.includes("critical")) return MaintenancePriority.CRITICAL;
  if (lower.includes("high")) return MaintenancePriority.HIGH;
  if (lower.includes("medium")) return MaintenancePriority.MEDIUM;
  if (lower.includes("low")) return MaintenancePriority.LOW;
  return MaintenancePriority.ROUTINE;
}

function mapSignoff(raw: string): LandlordSignoffStatus {
  const lower = raw.toLowerCase();
  if (lower.includes("approved")) return LandlordSignoffStatus.APPROVED;
  if (lower.includes("awaiting")) return LandlordSignoffStatus.AWAITING_LL;
  if (lower.includes("reject")) return LandlordSignoffStatus.REJECTED;
  return LandlordSignoffStatus.NOT_REQUIRED;
}

function mapOrganisedBy(raw: string): OrganisedBy {
  const lower = raw.toLowerCase();
  if (lower.includes("pp")) return OrganisedBy.PP;
  if (lower.includes("ll")) return OrganisedBy.LL;
  return OrganisedBy.UNASSIGNED;
}

function mapPaymentResponsibility(raw: string): PaymentResponsibility {
  const lower = raw.toLowerCase();
  if (lower.includes("deduct")) return PaymentResponsibility.DEDUCT_FROM_LL;
  if (lower.includes("pp pays")) return PaymentResponsibility.PP_PAYS;
  if (lower.includes("ll pays")) return PaymentResponsibility.LL_PAYS;
  if (lower.includes("team")) return PaymentResponsibility.TEAM_SORTED;
  return PaymentResponsibility.TBC;
}

function mapCompletionStatus(raw: string): MaintenanceStatus {
  const lower = raw.toLowerCase();
  if (lower.includes("completed")) return MaintenanceStatus.COMPLETED;
  if (lower.includes("working")) return MaintenanceStatus.IN_PROGRESS;
  return MaintenanceStatus.OPEN;
}

async function main() {
  const args = process.argv.slice(2);
  const filePath = args.find((a) => !a.startsWith("--"));
  const isDryRun = args.includes("--dry-run");

  if (!filePath || !fs.existsSync(filePath)) {
    console.error("Usage: npx tsx scripts/import-maintenance-workbook.ts <workbook.xlsx> [--dry-run]");
    process.exit(1);
  }

  const wb = XLSX.readFile(filePath);
  const boardSheet = wb.Sheets["maintenance board"];
  const updatesSheet = wb.Sheets["updates"];

  if (!boardSheet) {
    throw new Error("Worksheet 'maintenance board' not found in workbook");
  }

  const boardRows = XLSX.utils.sheet_to_json<unknown[]>(boardSheet, { header: 1 });
  const updateRows = updatesSheet
    ? XLSX.utils.sheet_to_json<unknown[]>(updatesSheet, { header: 1 })
    : [];

  const company = await prisma.company.findFirst();
  const defaultBranch = await prisma.branch.findFirst();
  if (!company || !defaultBranch) {
    throw new Error("Run database seed first before importing workbook.");
  }

  let skippedHeaders = 0;
  let validJobs = 0;
  let rejectedJobs = 0;
  const importedItemIds = new Set<string>();

  for (let idx = 0; idx < boardRows.length; idx += 1) {
    const row = boardRows[idx] as unknown[];
    if (!row || row.length === 0) continue;

    const name = normalizeWhitespace(row[0]);
    const itemId = normalizeWhitespace(row[19]);

    // Skip section titles, repeated header rows, and summary footer rows
    if (
      !itemId ||
      name === "Name" ||
      name === "Maintenance Board" ||
      name === "Maintenance Requests Log" ||
      name === "Organised" ||
      name === "Completed Maintenance" ||
      !/^\d+$/.test(itemId)
    ) {
      skippedHeaders += 1;
      continue;
    }

    if (!name) {
      rejectedJobs += 1;
      continue;
    }

    const reportedDate = parseDateSafe(row[2]);
    const propertyAddr = normalizeWhitespace(row[3]);
    const landlordName = normalizeWhitespace(row[4]);
    const contactEmail = normalizeWhitespace(row[5]);
    const priorityRaw = normalizeWhitespace(row[7]);
    const reportedToLlRaw = normalizeWhitespace(row[8]);
    const quoteRaw = normalizeWhitespace(row[9]);
    const signoffRaw = normalizeWhitespace(row[10]);
    const repairRaw = normalizeWhitespace(row[11]);
    const scheduled = parseScheduledRange(row[13]);
    const organisedRaw = normalizeWhitespace(row[14]);
    const completionDate = parseDateSafe(row[15]);
    const paymentRespRaw = normalizeWhitespace(row[16]);
    const completionStatusRaw = normalizeWhitespace(row[17]);

    const quoteNumeric = quoteRaw && /^\d+(\.\d+)?$/.test(quoteRaw) ? Number(quoteRaw) : null;

    if (!isDryRun) {
      await prisma.maintenanceJob.upsert({
        where: {
          externalSource_externalItemId: {
            externalSource: "monday_workbook",
            externalItemId: itemId,
          },
        },
        update: {
          title: name,
          status: mapCompletionStatus(completionStatusRaw),
          completedAt: completionDate,
        },
        create: {
          companyId: company.id,
          branchId: defaultBranch.id,
          jobNumber: `MON-${itemId}`,
          externalSource: "monday_workbook",
          externalItemId: itemId,
          title: name,
          description: `Property: ${propertyAddr}${landlordName ? ` | Landlord: ${landlordName}` : ""}`,
          reportedBy: landlordName || "Workbook Import",
          reportedContactEmail: contactEmail || null,
          reportedAt: reportedDate,
          reportedToLandlordRaw: reportedToLlRaw || null,
          reportedToLandlord: reportedToLlRaw.toLowerCase() === "v",
          quoteAmountRaw: quoteRaw || null,
          quoteAmount: quoteNumeric,
          landlordSignoffStatus: mapSignoff(signoffRaw),
          category: mapCategory(repairRaw),
          priority: mapPriority(priorityRaw),
          status: mapCompletionStatus(completionStatusRaw),
          completionStatusRaw: completionStatusRaw || null,
          scheduledStart: scheduled.start,
          scheduledEnd: scheduled.end,
          organisedBy: mapOrganisedBy(organisedRaw),
          completedAt: completionDate,
          paymentResponsibility: mapPaymentResponsibility(paymentRespRaw),
          paymentResponsibilityRaw: paymentRespRaw || null,
          estimatedCost: quoteNumeric ?? 0,
        },
      });
    }

    importedItemIds.add(itemId);
    validJobs += 1;
  }

  let validUpdates = 0;
  let orphanUpdates = 0;
  for (let idx = 2; idx < updateRows.length; idx += 1) {
    const row = updateRows[idx] as unknown[];
    if (!row || row.length === 0) continue;
    const itemId = normalizeWhitespace(row[0]);
    const postId = normalizeWhitespace(row[9]);
    const parentPostId = normalizeWhitespace(row[10]);
    const contentType = normalizeWhitespace(row[3]) === "Reply" ? "Reply" : "Update";
    const user = normalizeWhitespace(row[4]);
    const content = String(row[6] ?? "").trim();
    const likes = Number(row[7] ?? 0) || 0;

    if (!itemId || !postId) continue;
    if (!importedItemIds.has(itemId)) {
      orphanUpdates += 1;
      continue;
    }

    if (!isDryRun) {
      const job = await prisma.maintenanceJob.findUnique({
        where: {
          externalSource_externalItemId: {
            externalSource: "monday_workbook",
            externalItemId: itemId,
          },
        },
      });
      if (job) {
        await prisma.maintenanceUpdate.upsert({
          where: { sourcePostId: postId },
          update: {},
          create: {
            maintenanceJobId: job.id,
            authorNameSnapshot: user || "Imported User",
            contentType,
            content: content || "[Attachment / Media Update]",
            likesCount: likes,
            sourcePostId: postId,
            parentPostId: parentPostId || null,
          },
        });
      }
    }
    validUpdates += 1;
  }

  console.log(
    JSON.stringify(
      {
        mode: isDryRun ? "DRY_RUN" : "LIVE_IMPORT",
        validJobs,
        skippedHeaders,
        rejectedJobs,
        validUpdates,
        orphanUpdates,
      },
      null,
      2
    )
  );
}

main()
  .catch((err) => {
    console.error("Import failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
