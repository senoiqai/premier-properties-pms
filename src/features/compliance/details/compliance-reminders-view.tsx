"use client";

import React, { useState } from "react";
import { Bell, CheckCircle2, Mail, Send, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useComplianceStore } from "@/features/compliance/context/compliance-store-context";
import {
  REMINDER_RECIPIENT_PRESETS,
  type ReminderRule,
} from "@/features/compliance/data/compliance-module-data";
import { usePermissions } from "@/hooks/use-permissions";

export function ComplianceRemindersView({ recordId }: { recordId: string }) {
  const {
    getRecordById,
    toggleReminderRule,
    updateReminderRecipients,
    sendReminderNow,
  } = useComplianceStore();
  const { can } = usePermissions();
  const canManageReminders = can("compliance:write");

  const record = getRecordById(recordId);
  const [editingRule, setEditingRule] = useState<ReminderRule | null>(null);
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [customRecipient, setCustomRecipient] = useState("");

  if (!record) return null;

  const openRecipientModal = (rule: ReminderRule) => {
    setEditingRule(rule);
    setSelectedRecipients(rule.recipients);
    setCustomRecipient("");
  };

  const togglePresetRecipient = (label: string) => {
    setSelectedRecipients((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handleAddCustomRecipient = () => {
    const trimmed = customRecipient.trim();
    if (!trimmed) return;
    if (!selectedRecipients.includes(trimmed)) {
      setSelectedRecipients((prev) => [...prev, trimmed]);
    }
    setCustomRecipient("");
  };

  const handleSaveRecipients = () => {
    if (!editingRule) return;
    updateReminderRecipients(record.id, editingRule.offsetDays, selectedRecipients);
    toast.success(`Updated recipients for "${editingRule.label}" (Mock preview)`);
    setEditingRule(null);
  };

  return (
    <div className="space-y-5">
      {/* Reminder Schedule Configuration */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs space-y-4">
        <div>
          <div className="flex items-center gap-2.5 text-[#222222]">
            <Bell className="h-5 w-5 text-[#222222]" aria-hidden="true" />
            <h2 className="text-base font-bold">Expiry Reminder Schedule</h2>
          </div>
          <p className="mt-0.5 text-sm text-[#666666]">
            Configure automated renewal reminders and recipient lists before expiry.
          </p>
        </div>

        <div className="divide-y divide-[#EEF0F4] rounded-lg border border-[#EEF0F4]">
          {record.reminders.map((rule) => (
            <div
              key={rule.id}
              className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <Switch
                  checked={rule.enabled}
                  disabled={!canManageReminders}
                  aria-label={`Toggle reminder ${rule.label}`}
                  onCheckedChange={(checked) => {
                    toggleReminderRule(record.id, rule.offsetDays, checked);
                    toast.success(
                      `${rule.label} ${checked ? "enabled" : "disabled"} (Mock preview)`
                    );
                  }}
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#222222]">{rule.label}</p>
                    {rule.sent ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#16A34A]/10 px-2 py-0.5 text-[11px] font-semibold text-[#16A34A]">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Sent {rule.sentAt ? `(${rule.sentAt})` : ""}
                      </span>
                    ) : rule.enabled ? (
                      <span className="rounded-full bg-[#2563EB]/10 px-2 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                        Scheduled
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                        Disabled
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#666666]">
                    <span>Recipients:</span>
                    {rule.recipients.length === 0 ? (
                      <span className="italic text-[#9CA3AF]">None selected</span>
                    ) : (
                      rule.recipients.map((rec) => (
                        <span
                          key={rec}
                          className="rounded border border-[#E5E0D8] bg-[#FAF8F4] px-2 py-0.5 text-[11px] font-medium text-[#222222]"
                        >
                          {rec}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {canManageReminders && (
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openRecipientModal(rule)}
                    className="h-8 border-[#DCD6CC] text-xs text-[#222222]"
                  >
                    <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Recipients
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!rule.enabled || rule.recipients.length === 0}
                    onClick={() => {
                      sendReminderNow(record.id, rule.offsetDays);
                      toast.success(
                        `Reminder "${rule.label}" sent and recorded in Reminder History (Mock preview)`
                      );
                    }}
                    className="h-8 bg-[#0D203B] text-xs text-white hover:bg-[#17335C]"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    {rule.sent ? "Resend" : "Send Now"}
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Reminder History Card */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 text-[#222222]">
          <Mail className="h-5 w-5 text-[#222222]" aria-hidden="true" />
          <h2 className="text-base font-bold">Reminder History</h2>
        </div>

        {record.reminderHistory.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#DCD6CC] bg-[#FAF8F4] px-4 py-6 text-center text-sm text-[#666666]">
            No reminders have been sent for this certificate yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#EEF0F4]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EDF3] bg-[#F7F8FA] text-[#222222]">
                  <th className="px-4 py-3 font-semibold">Reminder Schedule</th>
                  <th className="px-4 py-3 font-semibold">Recipients</th>
                  <th className="px-4 py-3 text-center font-semibold">Channel</th>
                  <th className="px-4 py-3 text-center font-semibold">Sent Date</th>
                  <th className="px-4 py-3 text-center font-semibold">Sent By</th>
                  <th className="px-4 py-3 text-center font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {record.reminderHistory.map((log) => (
                  <tr key={log.id} className="transition-colors hover:bg-[#FAF8F4]">
                    <td className="px-4 py-3.5 font-medium text-[#222222]">
                      {log.offsetLabel}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#666666]">
                      {log.recipients.join(", ")}
                    </td>
                    <td className="px-4 py-3.5 text-center text-[#222222]">
                      {log.channel}
                    </td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap text-[#222222]">
                      {log.sentAt}
                    </td>
                    <td className="px-4 py-3.5 text-center text-[#666666]">
                      {log.sentBy}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span className="rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-xs font-semibold text-[#16A34A]">
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Configure Recipients Modal */}
      <Dialog
        open={editingRule !== null}
        onOpenChange={(open) => !open && setEditingRule(null)}
      >
        <DialogContent className="max-w-md">
          {editingRule && (
            <>
              <DialogHeader>
                <DialogTitle>Configure Reminder Recipients</DialogTitle>
                <DialogDescription>
                  Select who receives notifications for &ldquo;{editingRule.label}&rdquo;.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#666666]">
                    Standard Roles
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {REMINDER_RECIPIENT_PRESETS.map((preset) => {
                      const active = selectedRecipients.includes(preset);
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => togglePresetRecipient(preset)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? "border-[#0D203B] bg-[#0D203B] text-white"
                              : "border-[#DCD6CC] bg-white text-[#222222] hover:bg-[#FAF8F4]"
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#666666]">
                    Add Custom Email Recipient
                  </p>
                  <div className="flex gap-2">
                    <Input
                      type="email"
                      value={customRecipient}
                      onChange={(e) => setCustomRecipient(e.target.value)}
                      placeholder="e.g. compliance@agency.co.uk"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAddCustomRecipient}
                    >
                      Add
                    </Button>
                  </div>
                </div>

                {selectedRecipients.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 rounded-lg border border-[#EEF0F4] bg-[#FAF8F4] p-3">
                    {selectedRecipients.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DCD6CC] bg-white px-2.5 py-0.5 text-xs text-[#222222]"
                      >
                        {item}
                        <button
                          type="button"
                          aria-label={`Remove ${item}`}
                          onClick={() =>
                            setSelectedRecipients((prev) =>
                              prev.filter((r) => r !== item)
                            )
                          }
                          className="ml-0.5 text-[#666666] hover:text-[#DC2626] cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setEditingRule(null)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleSaveRecipients}
                  className="bg-[#0D203B] text-white hover:bg-[#17335C]"
                >
                  Save Recipients
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
