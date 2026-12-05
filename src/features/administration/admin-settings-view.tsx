"use client";

import React, { useEffect, useState } from "react";
import { Settings } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ModuleRouteTabs } from "@/components/navigation/module-tabs";
import { RoleGuard } from "@/components/shared/role-guard";
import { PermissionGate } from "@/components/shared/permission-gate";
import { LoadingSkeleton } from "@/components/shared/state-views";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { adminService } from "@/services/api";
import type { SystemSettings } from "@/types/entities";

export const ADMIN_TABS = [
  { label: "Admin Settings", href: "/admin" },
  { label: "Branches", href: "/branches" },
  { label: "Employees", href: "/employees" },
  { label: "Roles & Permissions", href: "/admin/roles" },
];

export function AdminSettingsView() {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminService.getSettings().then(setSettings);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const updated = await adminService.updateSettings(settings);
      setSettings(updated);
      toast.success("Admin settings saved (Mock preview — not persisted to backend)");
    } finally {
      setSaving(false);
    }
  };

  return (
    <RoleGuard requiredPermission="admin:view">
      <div className="space-y-6">
        <PageHeader
          title="Admin Settings"
          subtitle="Configure agency defaults, statutory reminder lead times, and notification preferences."
          icon={<Settings className="h-5 w-5" aria-hidden="true" />}
        />

        <ModuleRouteTabs items={ADMIN_TABS} ariaLabel="Administration sections" />

        {!settings ? (
          <Card>
            <LoadingSkeleton rows={5} />
          </Card>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Organisation Profile</CardTitle>
                  <CardDescription>Displayed on landlord statements and notices</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="org-name">Legal Organisation Name</Label>
                    <Input
                      id="org-name"
                      value={settings.organisationName}
                      onChange={(e) => setSettings({ ...settings, organisationName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="trade-name">Trading Name</Label>
                    <Input
                      id="trade-name"
                      value={settings.tradingName}
                      onChange={(e) => setSettings({ ...settings, tradingName: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-no">Company Reg No.</Label>
                      <Input
                        id="reg-no"
                        value={settings.companyRegistrationNo}
                        onChange={(e) =>
                          setSettings({ ...settings, companyRegistrationNo: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="date-fmt">Date Format</Label>
                      <select
                        id="date-fmt"
                        className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                        value={settings.dateFormat}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            dateFormat: e.target.value as SystemSettings["dateFormat"],
                          })
                        }
                      >
                        <option value="DD/MM/YYYY">DD/MM/YYYY (UK)</option>
                        <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
                      </select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Operational Defaults &amp; Alerts</CardTitle>
                  <CardDescription>Thresholds used for renewals and management contracts</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="comp-days">Compliance Alert (days)</Label>
                      <Input
                        id="comp-days"
                        type="number"
                        value={settings.complianceAlertDays}
                        onChange={(e) =>
                          setSettings({ ...settings, complianceAlertDays: Number(e.target.value) })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="lease-days">Lease Renewal (days)</Label>
                      <Input
                        id="lease-days"
                        type="number"
                        value={settings.leaseRenewalNoticeDays}
                        onChange={(e) =>
                          setSettings({ ...settings, leaseRenewalNoticeDays: Number(e.target.value) })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="fee-pct">Default Mgmt Fee (%)</Label>
                      <Input
                        id="fee-pct"
                        type="number"
                        step="0.5"
                        value={settings.defaultManagementFeePercent}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            defaultManagementFeePercent: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between rounded-lg border border-[#E5E0D8] px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-[#0B1F3B]">Daily Email Digest</p>
                        <p className="text-xs text-[#8A8F98]">Send morning summary of expiring certificates &amp; arrears</p>
                      </div>
                      <Switch
                        checked={settings.emailDigestEnabled}
                        onCheckedChange={(checked) =>
                          setSettings({ ...settings, emailDigestEnabled: checked })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-[#E5E0D8] px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-[#0B1F3B]">Urgent Maintenance SMS</p>
                        <p className="text-xs text-[#8A8F98]">Escalate emergency heating/water issues immediately</p>
                      </div>
                      <Switch
                        checked={settings.smsUrgentAlertsEnabled}
                        onCheckedChange={(checked) =>
                          setSettings({ ...settings, smsUrgentAlertsEnabled: checked })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-[#E5E0D8] px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-[#0B1F3B]">Auto-Suggest Preferred Contractors</p>
                        <p className="text-xs text-[#8A8F98]">Pre-select branch trade vendor when logging repairs</p>
                      </div>
                      <Switch
                        checked={settings.autoAssignMaintenance}
                        onCheckedChange={(checked) =>
                          setSettings({ ...settings, autoAssignMaintenance: checked })
                        }
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <PermissionGate permission="admin:write">
              <div className="flex justify-end">
                <Button type="submit" variant="gold" disabled={saving}>
                  {saving ? "Saving..." : "Save Settings"}
                </Button>
              </div>
            </PermissionGate>
          </form>
        )}
      </div>
    </RoleGuard>
  );
}
