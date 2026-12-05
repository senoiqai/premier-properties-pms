"use client";

import React from "react";
import { FileText, Home, PhoneCall, User } from "lucide-react";
import { useTenantsStore } from "@/features/tenants/context/tenants-store-context";
import { formatGbpAmount } from "@/features/tenants/data/tenants-module-data";

export function TenantOverviewView({ tenantId }: { tenantId: string }) {
  const { getTenantById } = useTenantsStore();
  const tenant = getTenantById(tenantId);

  if (!tenant) return null;

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      {/* Left Column: Personal Information + Emergency Contact */}
      <div className="space-y-5">
        <InfoCard
          icon={<User className="h-5 w-5 text-[#1E242E]" aria-hidden="true" />}
          title="Personal Information"
          rows={[
            { label: "Full Name", value: tenant.profile.fullName },
            { label: "Date of Birth", value: tenant.profile.dateOfBirth },
            { label: "Phone", value: tenant.profile.phone },
            { label: "Email", value: tenant.profile.email },
          ]}
        />

        <InfoCard
          icon={<PhoneCall className="h-5 w-5 text-[#1E242E]" aria-hidden="true" />}
          title="Emergency Contact"
          rows={[
            { label: "Contact Name", value: tenant.profile.emergencyContact.name },
            {
              label: "Relationship",
              value: tenant.profile.emergencyContact.relationship,
            },
            { label: "Phone", value: tenant.profile.emergencyContact.phone },
          ]}
        />
      </div>

      {/* Right Column: Current Tenancy + Rent & Agreement */}
      <div className="space-y-5">
        <InfoCard
          icon={<Home className="h-5 w-5 text-[#1E242E]" aria-hidden="true" />}
          title="Current Tenancy"
          rows={[
            { label: "Tenant Type", value: tenant.placement.tenantType },
            ...(tenant.placement.tenantType === "Council" &&
            tenant.placement.councilAuthority
              ? [{ label: "Council Authority", value: tenant.placement.councilAuthority }]
              : []),
            { label: "Property", value: tenant.placement.propertyName },
            { label: "Unit", value: tenant.placement.unitName },
            { label: "Move-in Date", value: tenant.placement.moveInDate },
            { label: "Lease End Date", value: tenant.placement.leaseEndDate },
            { label: "Status", value: tenant.status },
          ]}
        />

        <InfoCard
          icon={<FileText className="h-5 w-5 text-[#1E242E]" aria-hidden="true" />}
          title="Rent & Agreement"
          rows={[
            {
              label: "Monthly Rent",
              value: formatGbpAmount(tenant.placement.monthlyRent),
            },
            { label: "Rent Frequency", value: tenant.placement.rentFrequency },
            {
              label: "Current Balance",
              value: formatGbpAmount(tenant.placement.currentBalance),
            },
            {
              label: "E-Signature Status",
              value: tenant.placement.eSignatureStatus,
            },
            { label: "Lease ID", value: tenant.placement.leaseId || "—" },
          ]}
        />
      </div>
    </div>
  );
}

function InfoCard({
  icon,
  title,
  rows,
}: {
  icon: React.ReactNode;
  title: string;
  rows: { label: string; value: string }[];
}) {
  return (
    <section className="rounded-xl border border-[#E5E0D8] bg-white px-6 py-5 shadow-xs">
      <div className="mb-3 flex items-center gap-2.5 text-[#111827]">
        {icon}
        <h2 className="text-sm font-bold">{title}</h2>
      </div>
      <dl className="divide-y divide-[#EEF0F4]">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4 py-3 text-sm"
          >
            <dt className="font-medium text-[#1E242E]">{row.label}</dt>
            <dd className="text-right text-[#4B5563]">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
