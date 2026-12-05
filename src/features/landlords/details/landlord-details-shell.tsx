"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PermissionGate } from "@/components/shared/permission-gate";
import { useLandlordsStore } from "@/features/landlords/context/landlords-store-context";
import {
  LANDLORD_BRANCHES,
  type LandlordBranch,
  type LandlordEntityType,
  type LandlordRecordStatus,
} from "@/features/landlords/data/landlords-module-data";
import { cn } from "@/lib/utils";

export function LandlordDetailsShell({ landlordId }: { landlordId: string }) {
  const pathname = usePathname();
  const { getLandlordById, updateLandlord } = useLandlordsStore();
  const landlord = getLandlordById(landlordId);

  const [editOpen, setEditOpen] = useState(false);
  const [formState, setFormState] = useState({
    landlordType: (landlord?.profile.landlordType ?? "Individual") as LandlordEntityType,
    fullName: landlord?.profile.fullName ?? "",
    companyRegistrationNumber: landlord?.profile.companyRegistrationNumber ?? "",
    primaryContactName: landlord?.profile.primaryContactName ?? "",
    email: landlord?.profile.email ?? "",
    phone: landlord?.profile.phone ?? "",
    addressLine1: landlord?.profile.address.line1 ?? "",
    addressLine2: landlord?.profile.address.line2 ?? "",
    townCity: landlord?.profile.address.townCity ?? "",
    postcode: landlord?.profile.address.postcode ?? "",
    branch: (landlord?.branch ?? "London") as LandlordBranch,
    status: (landlord?.status ?? "Active") as LandlordRecordStatus,
    bankName: landlord?.bankDetails.bankName ?? "",
    accountHolder: landlord?.bankDetails.accountHolder ?? "",
  });

  if (!landlord) return null;

  const baseHref = `/landlords/${landlord.id}`;
  const tabs = [
    { label: "Overview", href: baseHref, exact: true },
    { label: "Documents", href: `${baseHref}/documents`, exact: false },
  ];

  const handleOpenEdit = () => {
    setFormState({
      landlordType: landlord.profile.landlordType,
      fullName: landlord.profile.fullName,
      companyRegistrationNumber: landlord.profile.companyRegistrationNumber ?? "",
      primaryContactName: landlord.profile.primaryContactName ?? "",
      email: landlord.profile.email,
      phone: landlord.profile.phone,
      addressLine1: landlord.profile.address.line1,
      addressLine2: landlord.profile.address.line2 ?? "",
      townCity: landlord.profile.address.townCity,
      postcode: landlord.profile.address.postcode,
      branch: landlord.branch,
      status: landlord.status,
      bankName: landlord.bankDetails.bankName,
      accountHolder: landlord.bankDetails.accountHolder,
    });
    setEditOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.fullName.trim() || !formState.email.trim()) {
      toast.error("Name and email address are required");
      return;
    }
    updateLandlord(landlord.id, formState);
    setEditOpen(false);
    toast.success("Landlord profile updated (Mock preview)");
  };

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
        <Link
          href="/landlords"
          className="inline-flex items-center gap-1 text-[#6B7280] transition-colors hover:text-[#102541]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Landlords
        </Link>
        <span className="text-[#9CA3AF]">/</span>
        <span className="font-semibold text-[#1E242E]">Landlord Details</span>
      </nav>

      {/* Landlord Identity Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[#1E242E]">
            {landlord.profile.fullName}
          </h1>
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#4B5563]">
            <span>Landlord ID: {landlord.landlordCode}</span>
            <span className="h-4 w-px bg-[#C9C1B4]" aria-hidden="true" />
            <span
              className={cn(
                "inline-flex items-center gap-1.5 font-medium",
                landlord.status === "Active" ? "text-[#15803D]" : "text-[#6B7280]"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  landlord.status === "Active" ? "bg-[#15803D]" : "bg-[#6B7280]"
                )}
                aria-hidden="true"
              />
              {landlord.status}
            </span>
          </div>
        </div>

        <PermissionGate permission="landlords:write">
          <Button
            type="button"
            onClick={handleOpenEdit}
            className="h-10 rounded-lg bg-[#B8955C] px-4 text-sm font-medium text-white shadow-xs hover:bg-[#A6834B]"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit Landlord
          </Button>
        </PermissionGate>
      </div>

      {/* Section Tabs */}
      <nav
        aria-label="Landlord detail sections"
        className="flex flex-wrap items-center gap-2.5 pt-1"
      >
        {tabs.map((tab) => {
          const isActive = tab.exact
            ? pathname === tab.href || pathname === `/landlords/${landlordId}`
            : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.label}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "rounded-md border px-4 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "border-[#102541] bg-[#102541] text-white shadow-xs"
                  : "border-[#94A3B8]/60 bg-white text-[#1E242E] hover:bg-[#FAF8F4]"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {/* Edit Landlord Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Landlord</DialogTitle>
            <DialogDescription>
              Update contact details, address, status, or payout bank name for{" "}
              {landlord.landlordCode}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="edit-ll-name">
                  {formState.landlordType === "Company" ? "Company Name" : "Full Name"}
                </Label>
                <Input
                  id="edit-ll-name"
                  required
                  value={formState.fullName}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, fullName: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-ll-email">Email</Label>
                <Input
                  id="edit-ll-email"
                  type="email"
                  required
                  value={formState.email}
                  onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-ll-phone">Phone</Label>
                <Input
                  id="edit-ll-phone"
                  required
                  value={formState.phone}
                  onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="edit-ll-addr1">Address Line 1</Label>
                <Input
                  id="edit-ll-addr1"
                  required
                  value={formState.addressLine1}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, addressLine1: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-ll-town">Town / City</Label>
                <Input
                  id="edit-ll-town"
                  value={formState.townCity}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, townCity: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-ll-postcode">Postcode</Label>
                <Input
                  id="edit-ll-postcode"
                  value={formState.postcode}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, postcode: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-ll-branch">Branch</Label>
                <select
                  id="edit-ll-branch"
                  value={formState.branch}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      branch: e.target.value as LandlordBranch,
                    }))
                  }
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                >
                  {LANDLORD_BRANCHES.map((branch) => (
                    <option key={branch} value={branch}>
                      {branch}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-ll-status">Status</Label>
                <select
                  id="edit-ll-status"
                  value={formState.status}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      status: e.target.value as LandlordRecordStatus,
                    }))
                  }
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                >
                  <option value="Active">Active</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-ll-bank">Bank Name</Label>
                <Input
                  id="edit-ll-bank"
                  value={formState.bankName}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, bankName: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-ll-holder">Account Holder</Label>
                <Input
                  id="edit-ll-holder"
                  value={formState.accountHolder}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, accountHolder: e.target.value }))
                  }
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#102541] text-white hover:bg-[#19355B]"
              >
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
