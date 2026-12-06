import React from "react";
import { EmployeeDetailsView } from "@/features/administration/employee-details-view";

export default async function EmployeeDetailsPage({
  params,
}: {
  params: Promise<{ employeeId: string }>;
}) {
  const { employeeId } = await params;
  return <EmployeeDetailsView employeeId={employeeId} />;
}
