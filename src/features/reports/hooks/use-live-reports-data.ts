"use client";

import { useEffect, useMemo, useState } from "react";
import { IS_MOCK_MODE } from "@/lib/api-client";
import {
  adminService,
  complianceService,
  financeService,
  inspectionsService,
  maintenanceService,
  propertiesService,
  unitsService,
} from "@/services/api";
import {
  COMPLIANCE_AUDIT_ROWS,
  MAINTENANCE_SPEND_ROWS,
  PROFITABILITY_ROWS,
  PROPERTY_INSPECTION_ROWS,
  RENT_COLLECTION_ROWS,
  REPORT_BRANCH_OPTIONS,
  calcPctNumber,
  computePortfolioKpis,
  matchesDateAndBranch,
  type ComplianceAuditRow,
  type MaintenanceSpendRow,
  type PortfolioPropertyReportRow,
  type ProfitabilityPropertyRow,
  type PropertyInspectionRow,
  type RentCollectionReportRow,
  type ReportBranch,
  type ReportFilterState,
} from "@/features/reports/data/reports-module-data";
import type {
  Branch,
  ComplianceItem,
  ExpenseRecord,
  Inspection,
  MaintenanceJob,
  Property,
  RentIncomeRecord,
  Unit,
} from "@/types/entities";

type NonAllBranch = Exclude<ReportBranch, "All Branches">;

function toReportBranch(branchName?: string | null): NonAllBranch {
  if (!branchName) return "Premier Properties Stratford";
  if (branchName === "Premier Properties Woodford" || branchName.includes("Woodford")) {
    return "Premier Properties Woodford";
  }
  if (branchName === "Aymont Property" || branchName.includes("Aymont")) {
    return "Aymont Property";
  }
  return "Premier Properties Stratford";
}

function matchesBranchName(
  branchName: string | undefined | null,
  selected: ReportBranch
): boolean {
  if (selected === "All Branches") return true;
  return (branchName ?? "") === selected || toReportBranch(branchName) === selected;
}

export function useLiveReportsData(filter: ReportFilterState) {
  const [loading, setLoading] = useState(!IS_MOCK_MODE);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [rentIncome, setRentIncome] = useState<RentIncomeRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [compliance, setCompliance] = useState<ComplianceItem[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceJob[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);

  useEffect(() => {
    if (IS_MOCK_MODE) return;
    let active = true;
    setLoading(true);
    Promise.allSettled([
      adminService.listBranches(),
      propertiesService.list(),
      unitsService.list(),
      financeService.listRentIncome(),
      financeService.listExpenses(),
      complianceService.list(),
      maintenanceService.list(),
      inspectionsService.list(),
    ])
      .then(([b, p, u, r, e, c, m, i]) => {
        if (!active) return;
        if (b.status === "fulfilled") setBranches(b.value);
        if (p.status === "fulfilled") setProperties(p.value);
        if (u.status === "fulfilled") setUnits(u.value);
        if (r.status === "fulfilled") setRentIncome(r.value);
        if (e.status === "fulfilled") setExpenses(e.value);
        if (c.status === "fulfilled") setCompliance(c.value);
        if (m.status === "fulfilled") setMaintenance(m.value);
        if (i.status === "fulfilled") setInspections(i.value);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const branchOptions = useMemo<readonly string[]>(() => {
    if (IS_MOCK_MODE || branches.length === 0) return REPORT_BRANCH_OPTIONS;
    return ["All Branches", ...branches.map((b) => b.name)];
  }, [branches]);

  const portfolio = useMemo(() => {
    if (IS_MOCK_MODE) return computePortfolioKpis(filter);
    const scopedProps = properties.filter((p) =>
      matchesBranchName(p.branchName, filter.branch)
    );
    const rows: PortfolioPropertyReportRow[] = scopedProps.map((p) => {
      const propUnits = units.filter((u) => u.propertyId === p.id);
      const totalUnits = propUnits.length > 0 ? propUnits.length : 1;
      const occupiedUnits =
        propUnits.length > 0
          ? propUnits.filter((u) => u.status === "Occupied").length
          : p.occupancyStatus === "Booked"
          ? 1
          : 0;
      const status: PortfolioPropertyReportRow["status"] =
        occupiedUnits >= totalUnits
          ? "Fully Occupied"
          : occupiedUnits > 0
          ? "Partially Vacant"
          : "Available";
      return {
        id: p.id,
        propertyId: p.id,
        propertyName: p.title || p.addressLine1,
        postcode: p.postcode,
        branch: toReportBranch(p.branchName),
        landlordName: p.landlordName ?? "Unassigned",
        propertyCountWeight: 1,
        totalUnits,
        occupiedUnits,
        status,
        lastUpdated: new Date().toISOString().slice(0, 10),
      };
    });
    const totalProperties = rows.length;
    const totalUnits = rows.reduce((s, r) => s + r.totalUnits, 0);
    const occupiedUnits = rows.reduce(
      (s, r) => s + Math.min(r.occupiedUnits, r.totalUnits),
      0
    );
    const availableUnits = Math.max(0, totalUnits - occupiedUnits);
    const occupancyRate = calcPctNumber(occupiedUnits, totalUnits);
    return {
      rows,
      totalProperties,
      totalUnits,
      occupiedUnits,
      availableUnits,
      occupancyRate,
    };
  }, [filter, properties, units]);

  const rentRows = useMemo<RentCollectionReportRow[]>(() => {
    if (IS_MOCK_MODE) {
      return RENT_COLLECTION_ROWS.filter((r) =>
        matchesDateAndBranch(r.dueDate, r.branch, filter)
      );
    }
    return rentIncome
      .filter((r) => {
        const propBranch =
          properties.find((p) => p.id === r.propertyId)?.branchName ?? "";
        return matchesBranchName(propBranch, filter.branch);
      })
      .map((r) => {
        const propBranch =
          properties.find((p) => p.id === r.propertyId)?.branchName ?? "";
        return {
          id: r.id,
          invoiceNumber: r.invoiceNumber,
          tenantOrCouncil: r.tenantName,
          payerType: r.payerType === "Council" ? "Council" : "Tenant",
          propertyName: r.propertyTitle,
          unitName: r.unitCode ?? "Whole Property",
          branch: toReportBranch(propBranch),
          landlordName: "—",
          dueDate: r.dueDate,
          rentDue: r.amountDue,
          rentCollected: r.amountPaid,
          status:
            r.status === "Paid"
              ? "Paid"
              : r.status === "Partial"
              ? "Part-paid"
              : r.status === "Overdue"
              ? "Overdue"
              : "Awaiting Council",
        };
      });
  }, [filter, properties, rentIncome]);

  const profitabilityRows = useMemo<ProfitabilityPropertyRow[]>(() => {
    if (IS_MOCK_MODE) {
      return PROFITABILITY_ROWS.filter((r) =>
        matchesDateAndBranch(r.periodDate, r.branch, filter)
      );
    }
    const scopedProps = properties.filter((p) =>
      matchesBranchName(p.branchName, filter.branch)
    );
    return scopedProps.map((p) => {
      const propIncome = rentIncome
        .filter((r) => r.propertyId === p.id)
        .reduce((s, r) => s + r.amountPaid, 0);
      const propExpenses = expenses
        .filter((e) => e.propertyId === p.id && e.status !== "Rejected")
        .reduce((s, e) => s + e.amount, 0);
      const propMaint = maintenance
        .filter((m) => m.propertyId === p.id)
        .reduce((s, m) => s + (m.finalInvoiceAmount ?? m.estimatedCost), 0);
      return {
        id: p.id,
        propertyId: p.id,
        propertyName: p.title || p.addressLine1,
        branch: toReportBranch(p.branchName),
        landlordName: p.landlordName ?? "Unassigned",
        periodDate: new Date().toISOString().slice(0, 10),
        grossIncome: propIncome,
        operatingExpenses: propExpenses,
        maintenanceExpenses: propMaint,
      };
    });
  }, [expenses, filter, maintenance, properties, rentIncome]);

  const complianceRows = useMemo<ComplianceAuditRow[]>(() => {
    if (IS_MOCK_MODE) {
      return COMPLIANCE_AUDIT_ROWS.filter((r) =>
        filter.branch === "All Branches" ? true : r.branch === filter.branch
      );
    }
    return compliance
      .filter((c) => matchesBranchName(c.branchName, filter.branch))
      .map((c) => ({
        id: c.id,
        recordCode: c.certificateNumber,
        certificateType: c.certificateType,
        propertyName: c.propertyTitle,
        unitName: "Whole Property",
        branch: toReportBranch(c.branchName),
        relatedParty: c.contractorName ?? c.provider ?? "—",
        issueDate: c.issuedDate ?? "—",
        expiryDate: c.expiryDate ?? "—",
      }));
  }, [compliance, filter.branch]);

  const maintenanceRows = useMemo<MaintenanceSpendRow[]>(() => {
    if (IS_MOCK_MODE) {
      return MAINTENANCE_SPEND_ROWS.filter((r) =>
        matchesDateAndBranch(r.reportedDate, r.branch, filter)
      );
    }
    return maintenance
      .filter((m) => matchesBranchName(m.branchName, filter.branch))
      .map((m) => ({
        id: m.id,
        ticketId: m.jobNumber,
        issueTitle: m.title,
        propertyName: m.propertyTitle,
        unitName: m.unitCode ?? "Whole Property",
        branch: toReportBranch(m.branchName),
        contractorName: m.contractorName ?? m.assignedUserName ?? "Internal",
        category: m.category,
        reportedDate: m.reportedDate,
        status:
          m.status === "Completed"
            ? "Completed"
            : m.status === "In Progress" || m.status === "Assigned"
            ? "In Progress"
            : "Open",
        cost: m.finalInvoiceAmount ?? m.estimatedCost,
      }));
  }, [filter, maintenance]);

  const inspectionRows = useMemo<PropertyInspectionRow[]>(() => {
    if (IS_MOCK_MODE) {
      return PROPERTY_INSPECTION_ROWS.filter((r) =>
        matchesDateAndBranch(r.scheduledDate, r.branch, filter)
      );
    }
    return inspections
      .filter((i) => matchesBranchName(i.branchName, filter.branch))
      .map((i) => ({
        id: i.id,
        inspectionCode: i.reference,
        propertyName: i.propertyTitle,
        unitName: i.unitCode ?? "Whole Property",
        branch: toReportBranch(i.branchName),
        inspector: i.inspectorName,
        inspectionType:
          i.type === "Move-In Inventory"
            ? "Move-In"
            : i.type === "Move-Out Check"
            ? "Move-Out"
            : i.type === "HMO Safety"
            ? "HMO Safety"
            : "Routine",
        scheduledDate: i.scheduledDate,
        completedDate: i.completedDate ?? undefined,
        actionsRequired: i.reportedIssues?.length ?? 0,
      }));
  }, [filter, inspections]);

  return {
    loading,
    branchOptions,
    portfolio,
    rentRows,
    profitabilityRows,
    complianceRows,
    maintenanceRows,
    inspectionRows,
  };
}
