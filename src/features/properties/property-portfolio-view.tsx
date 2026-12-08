"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, Eye, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { PermissionGate } from "@/components/shared/permission-gate";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBranch } from "@/hooks/use-branch";
import { landlordsService, propertiesService } from "@/services/api";
import type {
  Landlord,
  Property,
  PropertyPortfolioTabStatus,
  PropertyType,
} from "@/types/entities";
import { cn } from "@/lib/utils";

const addPropertySchema = z.object({
  addressLine1: z.string().min(3, "Address is required"),
  city: z.string().min(2, "City / town is required"),
  postcode: z.string().min(4, "Valid UK postcode is required"),
  uprn: z.string().min(6, "UPRN must be at least 6 digits"),
  type: z.enum(["Flat", "House", "HMO", "Studio", "Commercial"]),
  bedrooms: z.coerce.number().min(0).max(20),
  bathrooms: z.coerce.number().min(1).max(10),
  branchId: z.string().min(1, "Branch is required"),
  area: z.string().min(2, "Area is required"),
  landlordId: z.string().min(1, "Landlord is required"),
  monthlyRentTarget: z.coerce.number().min(100, "Enter target monthly rent"),
  note: z.string().optional(),
});

type AddPropertyInput = z.input<typeof addPropertySchema>;
type AddPropertyValues = z.output<typeof addPropertySchema>;

interface FiltersState {
  addressQuery: string;
  documentType: string;
  propertyType: string;
  occupancyStatus: string;
  hasRepair: boolean;
  hasComplaint: boolean;
  uprn: string;
}

const DEFAULT_FILTERS: FiltersState = {
  addressQuery: "",
  documentType: "any",
  propertyType: "any",
  occupancyStatus: "any",
  hasRepair: false,
  hasComplaint: false,
  uprn: "",
};

export function PropertyPortfolioView() {
  const searchParams = useSearchParams();
  const { activeBranchId, branches } = useBranch();

  const [properties, setProperties] = useState<Property[]>([]);
  const [landlords, setLandlords] = useState<Landlord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"All" | PropertyPortfolioTabStatus>(() => {
    const statusParam = searchParams.get("status");
    if (statusParam === "Active" || statusParam === "Incomplete" || statusParam === "Archived") {
      return statusParam;
    }
    return "All";
  });
  const [sortBy, setSortBy] = useState<string>("code-asc");
  const [draftFilters, setDraftFilters] = useState<FiltersState>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<FiltersState>(DEFAULT_FILTERS);
  const [addOpen, setAddOpen] = useState(() => searchParams.get("action") === "new");

  const loadData = () => {
    setError(null);
    Promise.all([propertiesService.list(activeBranchId), landlordsService.list(activeBranchId)])
      .then(([propsData, landlordsData]) => {
        setProperties(propsData);
        setLandlords(landlordsData);
      })
      .catch(() => setError("Failed to load properties."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    Promise.all([propertiesService.list(activeBranchId), landlordsService.list(activeBranchId)])
      .then(([propsData, landlordsData]) => {
        if (!active) return;
        setProperties(propsData);
        setLandlords(landlordsData);
        setError(null);
      })
      .catch(() => {
        if (active) setError("Failed to load properties.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeBranchId]);

  const form = useForm<AddPropertyInput, unknown, AddPropertyValues>({
    resolver: zodResolver(addPropertySchema),
    defaultValues: {
      addressLine1: "",
      city: "London",
      postcode: "",
      uprn: "",
      type: "Flat",
      bedrooms: 2,
      bathrooms: 1,
      branchId: activeBranchId !== "all" ? activeBranchId : "",
      area: "East London",
      landlordId: "",
      monthlyRentTarget: 1850,
      note: "",
    },
  });

  useEffect(() => {
    const currentBranchId = form.getValues("branchId");
    if (branches.length > 0 && !branches.some((b) => b.id === currentBranchId)) {
      const preferred =
        (activeBranchId !== "all" && branches.find((b) => b.id === activeBranchId)) ||
        branches[0];
      if (preferred) {
        form.setValue("branchId", preferred.id, { shouldValidate: true });
        form.setValue("area", preferred.area || preferred.name);
      }
    }
  }, [branches, activeBranchId, form]);

  useEffect(() => {
    const currentLandlordId = form.getValues("landlordId");
    if (landlords.length > 0 && !landlords.some((l) => l.id === currentLandlordId)) {
      form.setValue("landlordId", landlords[0].id);
    }
  }, [landlords, form]);

  const handleAddProperty = async (values: AddPropertyValues) => {
    try {
      const branch = branches.find((b) => b.id === values.branchId);
      const landlord = landlords.find((l) => l.id === values.landlordId);
      const created = await propertiesService.create({
        title: `${values.addressLine1}, ${values.city} ${values.postcode}`,
        addressLine1: values.addressLine1,
        city: values.city,
        postcode: values.postcode.toUpperCase(),
        uprn: values.uprn,
        type: values.type as PropertyType,
        bedrooms: values.bedrooms,
        bathrooms: values.bathrooms,
        branchId: values.branchId,
        branchName: branch?.name ?? "East London",
        area: values.area,
        note: values.note || "Residential property",
        portfolioStatus: "Active",
        occupancyStatus: "Available",
        unitCount: 1,
        openMaintenanceCount: 0,
        activeTenantName: null,
        landlordId: values.landlordId || "",
        landlordName: landlord?.name ?? "Unassigned",
        hasRepair: false,
        hasComplaint: false,
        documentTypes: ["EPC Rating"],
        monthlyRentTarget: values.monthlyRentTarget,
        heroImage: "/images/property-exterior.svg",
        images: [
          {
            id: `img-${properties.length + 1}`,
            url: "/images/property-exterior.svg",
            caption: "Front Exterior",
            uploadedAt: new Date().toISOString().slice(0, 10),
          },
        ],
      });
      setProperties((prev) => [created, ...prev]);
      setAddOpen(false);
      form.reset({
        addressLine1: "",
        city: "London",
        postcode: "",
        uprn: "",
        type: "Flat",
        bedrooms: 2,
        bathrooms: 1,
        branchId: branches[0]?.id ?? "",
        area: branches[0]?.area ?? "East London",
        landlordId: landlords[0]?.id ?? "",
        monthlyRentTarget: 1850,
        note: "",
      });
      toast.success(`${created.code} added to portfolio`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create property.");
    }
  };

  const tabCounts = useMemo(
    () => ({
      All: properties.length,
      Active: properties.filter((p) => p.portfolioStatus === "Active").length,
      Incomplete: properties.filter((p) => p.portfolioStatus === "Incomplete").length,
      Archived: properties.filter((p) => p.portfolioStatus === "Archived").length,
    }),
    [properties]
  );

  const filteredProperties = useMemo(() => {
    const list = properties.filter((p) => {
      if (activeTab !== "All" && p.portfolioStatus !== activeTab) return false;
      if (appliedFilters.addressQuery.trim()) {
        const q = appliedFilters.addressQuery.toLowerCase();
        if (
          !p.title.toLowerCase().includes(q) &&
          !p.postcode.toLowerCase().includes(q) &&
          !p.code.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (
        appliedFilters.documentType !== "any" &&
        !p.documentTypes.includes(appliedFilters.documentType)
      ) {
        return false;
      }
      if (appliedFilters.propertyType !== "any" && p.type !== appliedFilters.propertyType) {
        return false;
      }
      if (
        appliedFilters.occupancyStatus !== "any" &&
        p.occupancyStatus !== appliedFilters.occupancyStatus
      ) {
        return false;
      }
      if (appliedFilters.hasRepair && !p.hasRepair) return false;
      if (appliedFilters.hasComplaint && !p.hasComplaint) return false;
      if (
        appliedFilters.uprn.trim() &&
        !p.uprn.toLowerCase().includes(appliedFilters.uprn.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "title-asc":
          return a.title.localeCompare(b.title);
        case "rent-desc":
          return b.monthlyRentTarget - a.monthlyRentTarget;
        case "updated-desc":
          return b.updatedAt.localeCompare(a.updatedAt);
        default:
          return a.code.localeCompare(b.code);
      }
    });
  }, [properties, activeTab, appliedFilters, sortBy]);

  const hasActiveFilters =
    appliedFilters.addressQuery !== "" ||
    appliedFilters.documentType !== "any" ||
    appliedFilters.propertyType !== "any" ||
    appliedFilters.occupancyStatus !== "any" ||
    appliedFilters.hasRepair ||
    appliedFilters.hasComplaint ||
    appliedFilters.uprn !== "";

  const columns = useMemo<DataTableColumn<Property>[]>(
    () => [
      {
        accessorKey: "code",
        header: "ID",
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-[#102541] whitespace-nowrap">
            {row.original.code}
          </span>
        ),
      },
      {
        accessorKey: "title",
        header: "Property",
        cell: ({ row }) => (
          <Link
            href={`/properties/${row.original.id}`}
            className="block max-w-[260px] truncate font-semibold text-[#102541] transition-colors hover:text-[#B8955C]"
            title={row.original.title}
          >
            {row.original.title}
          </Link>
        ),
      },
      {
        accessorKey: "type",
        header: "Type",
        cell: ({ row }) => (
          <span className="text-sm font-medium text-[#252B35] whitespace-nowrap">
            {row.original.type}
          </span>
        ),
      },
      {
        accessorKey: "unitCount",
        header: "Units",
        cell: ({ row }) => (
          <span className="inline-block min-w-[2rem] text-center text-sm font-medium text-[#6B7280] tabular-nums">
            {row.original.unitCount > 0 ? row.original.unitCount : "—"}
          </span>
        ),
      },
      {
        accessorKey: "openMaintenanceCount",
        header: "Maintenance",
        cell: ({ row }) => (
          <span
            className={cn(
              "text-sm whitespace-nowrap",
              row.original.openMaintenanceCount > 0
                ? "font-medium text-[#B45309]"
                : "text-[#6B7280]"
            )}
          >
            {row.original.openMaintenanceCount > 0
              ? `${row.original.openMaintenanceCount} open`
              : "—"}
          </span>
        ),
      },
      {
        accessorKey: "activeTenantName",
        header: "Tenant",
        cell: ({ row }) => (
          <span className="block max-w-[160px] truncate text-sm text-[#252B35]">
            {row.original.activeTenantName ?? (
              <span className="text-[#6B7280]">—</span>
            )}
          </span>
        ),
      },
      {
        accessorKey: "occupancyStatus",
        header: "Status",
        cell: ({ row }) => {
          const displayStatus =
            row.original.portfolioStatus === "Archived"
              ? "Archived"
              : row.original.portfolioStatus === "Incomplete"
                ? "Incomplete"
                : row.original.occupancyStatus;
          return (
            <StatusBadge
              status={displayStatus}
              variant="pill"
              showDot
              className={
                displayStatus === "Archived"
                  ? "bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]"
                  : undefined
              }
            />
          );
        },
      },
      {
        id: "actions",
        header: "Action",
        enableSorting: false,
        cell: ({ row }) => (
          <Link
            href={`/properties/${row.original.id}`}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#102541] transition-colors hover:border-[#B8955C] hover:bg-[#FAF8F4] hover:text-[#102541] whitespace-nowrap"
          >
            <Eye className="h-3.5 w-3.5 text-[#6B7280]" aria-hidden="true" />
            View
          </Link>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Properties"
        subtitle="Manage and view all properties across your portfolio."
        icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
        actions={
          <PermissionGate permission="properties:write">
            <Button variant="gold" onClick={() => setAddOpen(true)} className="h-10 px-4 font-semibold">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Property
            </Button>
          </PermissionGate>
        }
      />

      {/* Two-column layout: consistent filter sidebar + aligned properties panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[290px_minmax(0,1fr)] items-start">
        {/* Left Filter Panel */}
        <Card className="border-[#E5E7EB] bg-white p-5 shadow-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAppliedFilters({ ...draftFilters });
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="filter-address" className="text-sm font-semibold text-[#252B35]">
                Address / Postcode
              </Label>
              <Input
                id="filter-address"
                placeholder="Search address or postcode..."
                value={draftFilters.addressQuery}
                onChange={(e) =>
                  setDraftFilters((f) => ({ ...f, addressQuery: e.target.value }))
                }
                className="border-[#E5E7EB] bg-white text-[#252B35]"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-semibold text-[#252B35]">Document Type</Label>
              <Select
                value={draftFilters.documentType}
                onValueChange={(v) => setDraftFilters((f) => ({ ...f, documentType: v }))}
              >
                <SelectTrigger aria-label="Filter by document type" className="border-[#E5E7EB]">
                  <SelectValue placeholder="Any" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any</SelectItem>
                  <SelectItem value="Gas Safety (CP12)">Gas Safety (CP12)</SelectItem>
                  <SelectItem value="EICR Electrical">EICR Electrical</SelectItem>
                  <SelectItem value="EPC Rating">EPC Rating</SelectItem>
                  <SelectItem value="HMO Licence">HMO Licence</SelectItem>
                  <SelectItem value="Fire Risk Assessment">Fire Risk Assessment</SelectItem>
                  <SelectItem value="Lease Agreement">Lease Agreement</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-semibold text-[#252B35]">Property Type</Label>
              <Select
                value={draftFilters.propertyType}
                onValueChange={(v) => setDraftFilters((f) => ({ ...f, propertyType: v }))}
              >
                <SelectTrigger aria-label="Filter by property type" className="border-[#E5E7EB]">
                  <SelectValue placeholder="Any" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any</SelectItem>
                  <SelectItem value="Flat">Flat</SelectItem>
                  <SelectItem value="House">House</SelectItem>
                  <SelectItem value="HMO">HMO</SelectItem>
                  <SelectItem value="Studio">Studio</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-semibold text-[#252B35]">Status</Label>
              <Select
                value={draftFilters.occupancyStatus}
                onValueChange={(v) =>
                  setDraftFilters((f) => ({ ...f, occupancyStatus: v }))
                }
              >
                <SelectTrigger aria-label="Filter by status" className="border-[#E5E7EB]">
                  <SelectValue placeholder="Any (Active, Incomplete, etc.)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any (Booked, Unavailable, etc.)</SelectItem>
                  <SelectItem value="Booked">Booked</SelectItem>
                  <SelectItem value="Unavailable">Unavailable</SelectItem>
                  <SelectItem value="Incomplete">Incomplete</SelectItem>
                  <SelectItem value="Available">Available</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center gap-2.5 text-sm font-medium text-[#252B35] cursor-pointer">
                <Checkbox
                  checked={draftFilters.hasRepair}
                  onCheckedChange={(checked) =>
                    setDraftFilters((f) => ({ ...f, hasRepair: Boolean(checked) }))
                  }
                />
                <span>Has Repair</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm font-medium text-[#252B35] cursor-pointer">
                <Checkbox
                  checked={draftFilters.hasComplaint}
                  onCheckedChange={(checked) =>
                    setDraftFilters((f) => ({ ...f, hasComplaint: Boolean(checked) }))
                  }
                />
                <span>Has Complaint</span>
              </label>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="filter-uprn" className="text-sm font-semibold text-[#252B35]">
                UDPRN / UPRN
              </Label>
              <Input
                id="filter-uprn"
                placeholder="Enter UPRN..."
                value={draftFilters.uprn}
                onChange={(e) => setDraftFilters((f) => ({ ...f, uprn: e.target.value }))}
                className="border-[#E5E7EB] bg-white text-[#252B35]"
              />
            </div>

            <div className="space-y-2 pt-2">
              <Button type="submit" variant="gold" className="w-full h-10 font-semibold">
                Update Results
              </Button>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full h-9 text-xs font-medium"
                  onClick={() => {
                    setDraftFilters(DEFAULT_FILTERS);
                    setAppliedFilters(DEFAULT_FILTERS);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear Filters
                </Button>
              )}
            </div>
          </form>
        </Card>

        {/* Right Portfolio Table Card */}
        <Card className="min-w-0 border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-xs">
          <div className="mb-4 flex flex-col gap-3 border-b border-[#E5E7EB] pb-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Portfolio Status Tabs */}
            <div
              role="tablist"
              aria-label="Property portfolio status"
              className="tabs-scroll-row gap-2"
            >
              {(
                [
                  { id: "All", label: `All Properties (${tabCounts.All})` },
                  { id: "Active", label: `Active (${tabCounts.Active})` },
                  { id: "Incomplete", label: `Incomplete (${tabCounts.Incomplete})` },
                  { id: "Archived", label: `Archived (${tabCounts.Archived})` },
                ] as const
              ).map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap",
                      selected
                        ? "bg-[#102541] text-white shadow-xs"
                        : "bg-[#F5F1E9] text-[#252B35] hover:bg-[#EAE2D3]"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="w-full sm:w-48 shrink-0">
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger aria-label="Sort properties" className="border-[#E5E7EB] bg-white">
                  <SelectValue placeholder="Sort By" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="code-asc">Sort: ID (A–Z)</SelectItem>
                  <SelectItem value="title-asc">Sort: Address</SelectItem>
                  <SelectItem value="rent-desc">Sort: Highest Rent</SelectItem>
                  <SelectItem value="updated-desc">Sort: Recently Updated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
            <span>
              Showing <strong className="font-semibold text-[#252B35]">{filteredProperties.length}</strong> of{" "}
              <strong className="font-semibold text-[#252B35]">{properties.length}</strong>{" "}
              {properties.length === 1 ? "property" : "properties"}
            </span>
            {hasActiveFilters && (
              <span className="rounded-full bg-[#F7EFE1] px-2.5 py-0.5 font-medium text-[#8E6F3E]">
                Filters active
              </span>
            )}
          </div>

          <DataTable
            data={filteredProperties}
            columns={columns}
            caption="Property portfolio list"
            pageSize={10}
            isLoading={loading}
            error={error}
            onRetry={loadData}
            emptyTitle="No matching properties"
            emptyDescription="Adjust the left filter panel or switch status tabs to see properties."
          />
        </Card>
      </div>

      {/* Add Property Modal */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Add New Property</DialogTitle>
            <DialogDescription>
              Register a property into the Premier Properties portfolio.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleAddProperty)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prop-address">Street Address</Label>
                <Input id="prop-address" placeholder="e.g. 44 Clemence Road" {...form.register("addressLine1")} />
                {form.formState.errors.addressLine1 && (
                  <p className="text-xs text-red-600">{form.formState.errors.addressLine1.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prop-city">City / Borough</Label>
                <Input id="prop-city" {...form.register("city")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prop-postcode">Postcode</Label>
                <Input id="prop-postcode" placeholder="RM10 9YN" {...form.register("postcode")} />
                {form.formState.errors.postcode && (
                  <p className="text-xs text-red-600">{form.formState.errors.postcode.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prop-uprn">UDPRN / UPRN</Label>
                <Input id="prop-uprn" placeholder="100021549900" {...form.register("uprn")} />
                {form.formState.errors.uprn && (
                  <p className="text-xs text-red-600">{form.formState.errors.uprn.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prop-type">Property Type</Label>
                <select
                  id="prop-type"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...form.register("type")}
                >
                  <option value="Flat">Flat</option>
                  <option value="House">House</option>
                  <option value="HMO">HMO</option>
                  <option value="Studio">Studio</option>
                  <option value="Commercial">Commercial</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prop-beds">Bedrooms</Label>
                <Input id="prop-beds" type="number" min={0} {...form.register("bedrooms")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prop-baths">Bathrooms</Label>
                <Input id="prop-baths" type="number" min={1} {...form.register("bathrooms")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prop-branch">Branch</Label>
                <select
                  id="prop-branch"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...form.register("branchId")}
                >
                  {branches.length === 0 && <option value="">Loading branches...</option>}
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </select>
                {form.formState.errors.branchId && (
                  <p className="text-xs text-red-600">{form.formState.errors.branchId.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prop-area">Area</Label>
                <Input id="prop-area" {...form.register("area")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prop-landlord">Landlord</Label>
                <select
                  id="prop-landlord"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...form.register("landlordId")}
                >
                  <option value="">Unassigned / Direct</option>
                  {landlords.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prop-rent">Monthly Rent Target (£)</Label>
                <Input id="prop-rent" type="number" {...form.register("monthlyRentTarget")} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prop-note">Property Note</Label>
                <Textarea id="prop-note" placeholder="Key characteristics or onboarding notes..." {...form.register("note")} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="gold" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Adding..." : "Save Property"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
