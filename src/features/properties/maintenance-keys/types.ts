export type PropertyKeyStatus = "In Office" | "Signed Out" | "Overdue";
export type PropertyInspectionStatus = "Completed" | "Scheduled" | "Due";

export interface PropertyKeyInfo {
  keyTagNumber: string;
  keyStatus: PropertyKeyStatus;
  currentlyWith: string | null;
  signedOutDate: string | null;
  expectedReturnDate: string | null;
  notes?: string;
}

export interface PropertyInspectionRecord {
  id: string;
  inspectionDate: string; // ISO YYYY-MM-DD
  inspector: string;
  status: PropertyInspectionStatus;
  type: string;
  notes: string;
}

export function getInitialMaintenanceKeysData(propertyId: string): {
  keyInfo: PropertyKeyInfo;
  inspections: PropertyInspectionRecord[];
} {
  if (propertyId === "prop-001") {
    return {
      keyInfo: {
        keyTagNumber: "KEY-001",
        keyStatus: "In Office",
        currentlyWith: null,
        signedOutDate: null,
        expectedReturnDate: null,
        notes: "Master set stored in East London branch cabinet.",
      },
      inspections: [
        {
          id: "pins-01",
          inspectionDate: "2026-11-15",
          inspector: "John Smith",
          status: "Completed",
          type: "Routine Quarterly Inspection",
          notes: "Smoke alarms tested and passed. General condition satisfactory.",
        },
        {
          id: "pins-02",
          inspectionDate: "2026-11-25",
          inspector: "Sarah Jones",
          status: "Scheduled",
          type: "Mid-Term Property Check",
          notes: "Tenant access confirmed for 14:00 slot.",
        },
        {
          id: "pins-03",
          inspectionDate: "2026-11-15",
          inspector: "John Smith",
          status: "Due",
          type: "Safety Follow-Up Check",
          notes: "Follow-up visit required to confirm radiator valve repair.",
        },
      ],
    };
  }

  return {
    keyInfo: {
      keyTagNumber: `KEY-${propertyId.slice(-3).toUpperCase()}`,
      keyStatus: "In Office",
      currentlyWith: null,
      signedOutDate: null,
      expectedReturnDate: null,
    },
    inspections: [
      {
        id: `pins-${propertyId}-1`,
        inspectionDate: "2026-11-15",
        inspector: "John Smith",
        status: "Completed",
        type: "Routine Inspection",
        notes: "Completed without major issues.",
      },
    ],
  };
}
