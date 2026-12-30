"use client";

import { useMemo, useRef, useState } from "react";
import {
  RiAddLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiKey2Line,
  RiPauseCircleLine,
  RiSave3Line,
  RiShieldUserLine,
  RiUserAddLine,
} from "@remixicon/react";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Divider } from "@/components/base/divider/divider";
import { Input } from "@/components/base/input/input";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { Switch } from "@/components/base/switch/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import { toast } from "@/components/base/toast/toast";
import {
  DEFAULT_PROJECT_NAMES,
  type FollowUpReminder,
  type Lead,
  type PlotProject,
  type SalesRep,
} from "@/data/crm-data";
import { cx } from "@/utils/cx";
import { RepActionsMenu } from "./rep-actions-menu";
import { RepDetailSheet } from "./rep-detail-sheet";
import {
  RepsDesktopTable,
  RepsMobileList,
  type RepStatusFilter,
} from "./reps-v2-directory";
import {
  computeInitials,
  computeRepsSummary,
  type ComputedRepRow,
} from "./reps-v2-helpers";
import {
  AutoAssignMobileCard,
  RepsMobileSummary,
  RepsRightRail,
  RepsStatStrip,
} from "./reps-v2-widgets";

const AVATAR_COLORS: ("blue" | "lime" | "pink" | "neutral")[] = [
  "blue",
  "lime",
  "pink",
  "neutral",
];

export function AdminRepsPanel({
  salesReps,
  leads,
  reminders,
  projectNames = DEFAULT_PROJECT_NAMES,
  onAddRep,
  onUpdateRep,
  onToggleRepActive,
  onToggleRepRoundRobin,
  onResetRepPassword,
  onRemoveRep,
  onDeleteRep,
  onViewRepLeads,
  autoAssignEnabled,
  onToggleAutoAssign,
  compact = false,
}: {
  salesReps: SalesRep[];
  leads: Lead[];
  reminders: FollowUpReminder[];
  projectNames?: PlotProject[];
  onAddRep: (input: {
    name: string;
    email: string;
    password: string;
    initials: string;
    avatarColor: SalesRep["avatarColor"];
    assignedProjects: string[];
  }) => Promise<unknown>;
  onUpdateRep: (input: {
    id: string;
    name: string;
    email: string;
    initials?: string;
    assignedProjects?: string[];
  }) => Promise<unknown>;
  onToggleRepActive: (repId: string, isActive: boolean) => Promise<unknown>;
  onToggleRepRoundRobin: (repId: string, roundRobinEnabled: boolean) => Promise<unknown>;
  onResetRepPassword: (repId: string, newPassword: string) => Promise<void>;
  onRemoveRep: (repId: string) => Promise<void>;
  onDeleteRep?: (repId: string, keepRepName: boolean) => Promise<void>;
  onViewRepLeads: (repId: string) => void;
  autoAssignEnabled?: boolean;
  onToggleAutoAssign?: (enabled: boolean) => Promise<void>;
  compact?: boolean;
}) {
  const [statusFilter, setStatusFilter] = useState<RepStatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [togglingRepId, setTogglingRepId] = useState<string | null>(null);
  const [togglingRoundRobinId, setTogglingRoundRobinId] = useState<string | null>(null);
  const [togglingRouting, setTogglingRouting] = useState(false);

  // Mobile detail sheet state + focus return ref
  const [selectedSheetRepId, setSelectedSheetRepId] = useState<string | null>(null);
  const sheetTriggerRef = useRef<HTMLButtonElement | null>(null);

  // Add Rep modal state
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("aloka@2026");
  const [projects, setProjects] = useState<PlotProject[]>([
    projectNames[0] ?? DEFAULT_PROJECT_NAMES[0],
  ]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Edit Rep / Reset Password modal state
  const [editingRep, setEditingRep] = useState<SalesRep | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editProjects, setEditProjects] = useState<PlotProject[]>([]);
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [newRepPassword, setNewRepPassword] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);
  const [confirmUnassign, setConfirmUnassign] = useState(false);
  const [pausingRep, setPausingRep] = useState(false);

  // Permanent DB delete modal state
  const [deleteTarget, setDeleteTarget] = useState<SalesRep | null>(null);
  const [deleteKeepName, setDeleteKeepName] = useState(true);
  const [deletingRep, setDeletingRep] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const summary = useMemo(
    () => computeRepsSummary(salesReps, leads, reminders),
    [salesReps, leads, reminders],
  );

  const effectiveStatusFilter: RepStatusFilter =
    compact && statusFilter === "inactive" && summary.inactiveCount === 0
      ? "all"
      : statusFilter;

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return summary.rows.filter((row) => {
      if (effectiveStatusFilter === "active" && !row.rep.isActive) return false;
      if (effectiveStatusFilter === "inactive" && row.rep.isActive) return false;
      if (q && !compact) {
        return (
          row.rep.name.toLowerCase().includes(q) ||
          row.rep.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [summary.rows, effectiveStatusFilter, searchQuery, compact]);

  const selectedSheetRow: ComputedRepRow | null = useMemo(() => {
    if (!selectedSheetRepId) return null;
    return summary.rows.find((r) => r.rep.id === selectedSheetRepId) ?? null;
  }, [summary.rows, selectedSheetRepId]);

  const toggleProject = (project: PlotProject) => {
    setProjects((prev) =>
      prev.includes(project) ? prev.filter((p) => p !== project) : [...prev, project],
    );
  };

  const toggleEditProject = (project: PlotProject) => {
    setEditProjects((prev) =>
      prev.includes(project) ? prev.filter((p) => p !== project) : [...prev, project],
    );
  };

  const openEditModal = (
    rep: SalesRep,
    options?: { focusSection?: "password" | "pause" },
  ) => {
    setEditingRep(rep);
    setEditName(rep.name);
    setEditEmail(rep.email);
    setEditProjects(
      rep.assignedProjects.length > 0
        ? rep.assignedProjects
        : [projectNames[0] ?? DEFAULT_PROJECT_NAMES[0]],
    );
    setEditError(null);
    setNewRepPassword("");
    setConfirmUnassign(options?.focusSection === "pause");
    if (options?.focusSection) {
      const targetId =
        options.focusSection === "password"
          ? "rep-reset-password-section"
          : "rep-pause-unassign-section";
      setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 150);
    }
  };

  const handleToggleRoundRobin = async (
    rep: SalesRep,
    nextEnabled: boolean,
  ): Promise<boolean> => {
    setTogglingRoundRobinId(rep.id);
    try {
      await onToggleRepRoundRobin(rep.id, nextEnabled);
      return true;
    } catch (err) {
      toast.error("Round-robin update failed", {
        description:
          err instanceof Error
            ? err.message
            : "Could not change round-robin setting.",
      });
      return false;
    } finally {
      setTogglingRoundRobinId(null);
    }
  };

  const handleToggleActive = async (
    rep: SalesRep,
    nextActive: boolean,
  ): Promise<boolean> => {
    setTogglingRepId(rep.id);
    try {
      await onToggleRepActive(rep.id, nextActive);
      return true;
    } catch (err) {
      toast.error("Status update failed", {
        description:
          err instanceof Error ? err.message : "Could not change rep status.",
      });
      return false;
    } finally {
      setTogglingRepId(null);
    }
  };

  const handleToggleAutoAssign = async (enabled: boolean) => {
    if (!onToggleAutoAssign) return;
    setTogglingRouting(true);
    try {
      await onToggleAutoAssign(enabled);
    } catch (err) {
      toast.error("Routing update failed", {
        description:
          err instanceof Error ? err.message : "Could not change auto-assign setting.",
      });
    } finally {
      setTogglingRouting(false);
    }
  };

  const handleCreateRep = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedName || !trimmedEmail || password.trim().length < 6) {
      setFormError("Name, work email, and a password (min 6 characters) are required.");
      return;
    }
    if (salesReps.some((r) => r.email.toLowerCase() === trimmedEmail)) {
      setFormError("A sales representative with this email already exists.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      await onAddRep({
        name: trimmedName,
        email: trimmedEmail,
        password: password.trim(),
        initials: computeInitials(trimmedName),
        avatarColor: AVATAR_COLORS[salesReps.length % AVATAR_COLORS.length],
        assignedProjects: projects.length > 0 ? projects : [DEFAULT_PROJECT_NAMES[0]],
      });
      setName("");
      setEmail("");
      setPassword("aloka@2026");
      setProjects([projectNames[0] ?? DEFAULT_PROJECT_NAMES[0]]);
      setAddOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to create sales representative.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingRep) return;
    const trimmedName = editName.trim();
    const trimmedEmail = editEmail.trim().toLowerCase();
    if (!trimmedName || !trimmedEmail || !trimmedEmail.includes("@")) {
      setEditError("Please enter a valid full name and work email address.");
      return;
    }
    if (
      salesReps.some(
        (r) => r.id !== editingRep.id && r.email.toLowerCase() === trimmedEmail,
      )
    ) {
      setEditError("Another sales representative already uses this email address.");
      return;
    }

    setSavingEdit(true);
    setEditError(null);
    try {
      const updated = (await onUpdateRep({
        id: editingRep.id,
        name: trimmedName,
        email: trimmedEmail,
        initials: computeInitials(trimmedName),
        assignedProjects:
          editProjects.length > 0 ? editProjects : [DEFAULT_PROJECT_NAMES[0]],
      })) as SalesRep;
      setEditingRep(updated);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Failed to update sales representative.",
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleResetPassword = async () => {
    if (!editingRep) return;
    const trimmed = newRepPassword.trim();
    if (trimmed.length < 6) {
      setEditError("Reset password must be at least 6 characters.");
      return;
    }
    setResettingPassword(true);
    setEditError(null);
    try {
      await onResetRepPassword(editingRep.id, trimmed);
      setNewRepPassword("");
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Failed to reset password.",
      );
    } finally {
      setResettingPassword(false);
    }
  };

  const showMobileAutoAssign =
    Boolean(onToggleAutoAssign) && typeof autoAssignEnabled === "boolean";

  const sharedModals = (
    <>
      {/* Add Rep Modal */}
      <Modal
        isOpen={addOpen}
        onOpenChange={setAddOpen}
        size="md"
        aria-label="Add sales representative"
      >
        {({ close }) => (
          <>
            <ModalHeader
              title="Assign New Sales Representative"
              description="Create sales rep credentials and assign plot projects. They can sign in immediately."
            />
            <ModalBody className="flex flex-col gap-4">
              <Input
                label="Full Name"
                isRequired
                placeholder="e.g., Priya Nair"
                value={name}
                onChange={(v) => {
                  setName(v);
                  if (formError) setFormError(null);
                }}
              />
              <Input
                label="Work Email"
                type="email"
                isRequired
                placeholder="priya@alokadevelopers.com"
                value={email}
                onChange={(v) => {
                  setEmail(v);
                  if (formError) setFormError(null);
                }}
              />
              <Input
                label="Temporary Password"
                type="text"
                isRequired
                value={password}
                onChange={(v) => {
                  setPassword(v);
                  if (formError) setFormError(null);
                }}
              />

              <div className="flex flex-col gap-2">
                <span className="flex items-center gap-1.5 text-caption-1-medium text-text-secondary">
                  <RiShieldUserLine className="size-4 text-foreground-icon-secondary" aria-hidden />
                  <span>Assigned Projects</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {projectNames.map((proj) => {
                    const active = projects.includes(proj);
                    return (
                      <button
                        key={proj}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleProject(proj)}
                        className={cx(
                          "cursor-pointer rounded-full border px-3 py-1 text-caption-1-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                          active
                            ? "border-accent-500 bg-accent-50 text-accent-700"
                            : "border-border-button-default bg-background-primary-default text-text-secondary hover:bg-background-primary-hover",
                        )}
                      >
                        {proj}
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-caption-1-medium text-text-error-primary">
                  {formError}
                </p>
              )}
            </ModalBody>
            <ModalFooter>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button
                variant="primary"
                leadingIcon={RiAddLine}
                disabled={saving}
                onClick={handleCreateRep}
              >
                {saving ? "Creating…" : "Create"}
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>

      {/* Edit Rep & Reset Password Modal */}
      <Modal
        isOpen={Boolean(editingRep)}
        onOpenChange={(open) => {
          if (!open) setEditingRep(null);
        }}
        size="md"
        aria-label="Edit sales representative"
      >
        {({ close }) =>
          editingRep && (
            <>
              <ModalHeader
                title={`Manage ${editingRep.name}`}
                description="Update account name, login email, project access, or issue a new password."
              />
              <ModalBody className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar
                      size="md"
                      src={editingRep.avatarUrl}
                      color={editingRep.avatarColor}
                      initials={editingRep.initials}
                    />
                    <div className="min-w-0">
                      <p className="text-body-medium text-text-primary">Account Status</p>
                      <p className="text-caption-1-regular text-text-secondary">
                        {editingRep.isActive
                          ? "Can sign in to Aloka CRM"
                          : "Login blocked"}
                      </p>
                    </div>
                  </div>
                  <Switch
                    className="shrink-0"
                    isSelected={editingRep.isActive}
                    isDisabled={togglingRepId === editingRep.id}
                    onChange={async (selected) => {
                      const ok = await handleToggleActive(editingRep, selected);
                      if (ok) {
                        setEditingRep((prev) =>
                          prev ? { ...prev, isActive: selected } : null,
                        );
                      }
                    }}
                  >
                    {editingRep.isActive ? "Active" : "Inactive"}
                  </Switch>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-body-medium text-text-primary">Round-Robin Leads</p>
                    <p className="text-caption-1-regular text-text-secondary">
                      {!editingRep.isActive
                        ? "Saved preference — account must be Active to receive leads"
                        : editingRep.roundRobinEnabled
                          ? "Included in automatic round-robin lead distribution"
                          : "Excluded from auto-assign (can still log in and work existing leads)"}
                    </p>
                  </div>
                  <Switch
                    className="shrink-0"
                    aria-label={`${editingRep.name} round-robin lead assignment`}
                    isSelected={editingRep.roundRobinEnabled}
                    isDisabled={togglingRoundRobinId === editingRep.id}
                    onChange={async (selected) => {
                      const ok = await handleToggleRoundRobin(editingRep, selected);
                      if (ok) {
                        setEditingRep((prev) =>
                          prev ? { ...prev, roundRobinEnabled: selected } : null,
                        );
                      }
                    }}
                  >
                    {editingRep.roundRobinEnabled ? "On" : "Off"}
                  </Switch>
                </div>

                <Input
                  label="Full Name"
                  isRequired
                  value={editName}
                  onChange={(v) => {
                    setEditName(v);
                    if (editError) setEditError(null);
                  }}
                />
                <Input
                  label="Work Email (Login ID)"
                  type="email"
                  isRequired
                  value={editEmail}
                  onChange={(v) => {
                    setEditEmail(v);
                    if (editError) setEditError(null);
                  }}
                />

                <div className="flex flex-col gap-2">
                  <span className="flex items-center gap-1.5 text-caption-1-medium text-text-secondary">
                    <RiShieldUserLine className="size-4 text-foreground-icon-secondary" aria-hidden />
                    <span>Assigned Projects</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {projectNames.map((proj) => {
                      const active = editProjects.includes(proj);
                      return (
                        <button
                          key={proj}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleEditProject(proj)}
                          className={cx(
                            "inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-caption-1-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                            active
                              ? "border-status-blue-text/45 bg-status-blue-background/30 text-status-blue-text"
                              : "border-border-button-default bg-background-primary-default text-text-secondary hover:bg-background-primary-hover",
                          )}
                        >
                          {active && <RiCheckLine className="size-3.5 shrink-0" aria-hidden />}
                          <span>{proj}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    variant="primary"
                    size="small"
                    leadingIcon={RiSave3Line}
                    disabled={savingEdit}
                    onClick={handleSaveEdit}
                  >
                    {savingEdit ? "Saving…" : "Save"}
                  </Button>
                </div>

                <Divider />

                <div
                  id="rep-reset-password-section"
                  className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-3"
                >
                  <div className="flex items-center gap-2">
                    <RiKey2Line className="size-4 text-foreground-icon-secondary" aria-hidden />
                    <span className="text-body-medium text-text-primary">
                      Reset Rep Password
                    </span>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="min-w-0 flex-1">
                      <Input
                        label="New Password (min 6 characters)"
                        type="text"
                        placeholder="e.g., aloka@2026"
                        value={newRepPassword}
                        onChange={(v) => {
                          setNewRepPassword(v);
                          if (editError) setEditError(null);
                        }}
                      />
                    </div>
                    <Button
                      variant="secondary"
                      size="small"
                      leadingIcon={RiKey2Line}
                      disabled={resettingPassword || newRepPassword.trim().length < 6}
                      onClick={handleResetPassword}
                    >
                      {resettingPassword ? "Resetting…" : "Reset"}
                    </Button>
                  </div>
                </div>

                <div
                  id="rep-pause-unassign-section"
                  className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-caption-1-semibold text-text-primary">
                      Deactivate &amp; Unassign All Leads
                    </p>
                    <p className="text-caption-1-regular text-text-secondary">
                      Moves all leads owned by {editingRep.name} to Unassigned and pauses access.
                    </p>
                  </div>
                  {confirmUnassign ? (
                    <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                      <Button
                        variant="secondary"
                        size="small"
                        disabled={pausingRep}
                        onClick={() => setConfirmUnassign(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="danger"
                        size="small"
                        leadingIcon={RiPauseCircleLine}
                        disabled={pausingRep}
                        onClick={async () => {
                          setPausingRep(true);
                          setEditError(null);
                          try {
                            await onRemoveRep(editingRep.id);
                            setEditingRep(null);
                          } catch (err) {
                            setEditError(
                              err instanceof Error ? err.message : "Could not pause rep.",
                            );
                          } finally {
                            setPausingRep(false);
                          }
                        }}
                      >
                        {pausingRep ? "Pausing…" : "Confirm"}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="secondary"
                      size="small"
                      leadingIcon={RiPauseCircleLine}
                      className="self-start sm:self-center"
                      onClick={() => setConfirmUnassign(true)}
                    >
                      Pause
                    </Button>
                  )}
                </div>

                {onDeleteRep && (
                  <div className="flex flex-col gap-3 rounded-2xl border border-status-rose-text/25 bg-status-rose-background/20 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="text-caption-1-semibold text-status-rose-text">
                        Delete Sales Rep Permanently
                      </p>
                      <p className="text-caption-1-regular text-text-secondary">
                        Removes {editingRep.name}&apos;s login and profile from the database. You&apos;ll choose whether to keep their name on existing leads.
                      </p>
                    </div>
                    <Button
                      variant="danger"
                      size="small"
                      leadingIcon={RiDeleteBinLine}
                      className="self-start sm:self-center"
                      onClick={() => {
                        setDeleteTarget(editingRep);
                        setDeleteKeepName(true);
                        setDeleteError(null);
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                )}

                {editError && (
                  <p role="alert" className="text-caption-1-medium text-text-error-primary">
                    {editError}
                  </p>
                )}
              </ModalBody>
              <ModalFooter>
                <Button variant="secondary" onClick={close}>
                  Close
                </Button>
              </ModalFooter>
            </>
          )
        }
      </Modal>

      {/* Permanent Delete Sales Rep Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        role="alertdialog"
        isDismissable={false}
        isKeyboardDismissDisabled={deletingRep}
        onOpenChange={(open) => {
          if (!open && !deletingRep) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        size="md"
      >
        {({ close }) => {
          if (!deleteTarget) return null;
          const ownedLeadsCount = leads.filter(
            (l) => l.assignedTo === deleteTarget.id,
          ).length;

          const confirmPermanentDelete = async () => {
            if (!onDeleteRep) return;
            setDeletingRep(true);
            setDeleteError(null);
            try {
              await onDeleteRep(deleteTarget.id, deleteKeepName);
              setDeleteTarget(null);
              setEditingRep(null);
              close();
            } catch (err) {
              setDeleteError(
                err instanceof Error
                  ? err.message
                  : "Failed to delete sales representative.",
              );
            } finally {
              setDeletingRep(false);
            }
          };

          return (
            <>
              <ModalHeader
                title={`Delete ${deleteTarget.name} from Database?`}
                description={`This permanently removes ${deleteTarget.name} (${deleteTarget.email}) and revokes CRM login access. ${ownedLeadsCount} ${ownedLeadsCount === 1 ? "lead is" : "leads are"} currently assigned.`}
              />
              <ModalBody className="flex flex-col gap-3">
                <p
                  id="delete-rep-leads-choice-label"
                  className="text-caption-1-semibold text-text-secondary"
                >
                  What should happen to their {ownedLeadsCount}{" "}
                  {ownedLeadsCount === 1 ? "lead" : "leads"}?
                </p>

                <div
                  role="radiogroup"
                  aria-labelledby="delete-rep-leads-choice-label"
                  className="flex flex-col gap-2.5"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={deleteKeepName}
                    onClick={() => setDeleteKeepName(true)}
                    className={cx(
                      "flex cursor-pointer items-start gap-3 rounded-2xl border p-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                      deleteKeepName
                        ? "border-status-blue-text/45 bg-status-blue-background/30"
                        : "border-separator-border bg-background-primary-default hover:bg-background-primary-hover",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cx(
                        "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border-2",
                        deleteKeepName
                          ? "border-status-blue-text"
                          : "border-border-button-hover",
                      )}
                    >
                      {deleteKeepName && (
                        <span className="size-2 rounded-full bg-status-blue-text" />
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-body-medium text-text-primary">
                          Keep assigned rep name on leads
                        </span>
                        <Chip variant="caption" color="lime" className="shrink-0">
                          Recommended
                        </Chip>
                      </span>
                      <span className="text-caption-1-regular text-text-secondary">
                        Existing leads keep showing &ldquo;{deleteTarget.name} (Former)&rdquo; for historical tracking while the rep account is deleted.
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={!deleteKeepName}
                    onClick={() => setDeleteKeepName(false)}
                    className={cx(
                      "flex cursor-pointer items-start gap-3 rounded-2xl border p-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                      !deleteKeepName
                        ? "border-status-orange-text/55 bg-status-orange-background/30"
                        : "border-separator-border bg-background-primary-default hover:bg-background-primary-hover",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cx(
                        "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border-2",
                        !deleteKeepName
                          ? "border-status-orange-text"
                          : "border-border-button-hover",
                      )}
                    >
                      {!deleteKeepName && (
                        <span className="size-2 rounded-full bg-status-orange-text" />
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="text-body-medium text-text-primary">
                        Remove name &amp; mark leads Unassigned
                      </span>
                      <span className="text-caption-1-regular text-text-secondary">
                        Clears {deleteTarget.name}&apos;s name from all {ownedLeadsCount}{" "}
                        {ownedLeadsCount === 1 ? "lead" : "leads"} and places them in the Unassigned queue.
                      </span>
                    </span>
                  </button>
                </div>

                {deleteError && (
                  <p role="alert" className="text-caption-1-medium text-text-error-primary">
                    {deleteError}
                  </p>
                )}
              </ModalBody>
              <ModalFooter>
                <Button
                  variant="secondary"
                  autoFocus
                  disabled={deletingRep}
                  onClick={() => {
                    setDeleteTarget(null);
                    close();
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  leadingIcon={RiDeleteBinLine}
                  disabled={deletingRep}
                  onClick={confirmPermanentDelete}
                >
                  {deletingRep ? "Deleting…" : "Delete Permanently"}
                </Button>
              </ModalFooter>
            </>
          );
        }}
      </Modal>
    </>
  );

  /* ─────────────── Compact Mode (Overview Leaderboard) ─────────────── */
  if (compact) {
    return (
      <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-title-3-semibold text-text-primary">
                Sales Representatives &amp; Progress
              </h2>
              <Chip variant="subtle" color="blue">
                {summary.activeCount} Active
              </Chip>
              {summary.inactiveCount > 0 && (
                <Chip variant="subtle" color="neutral">
                  {summary.inactiveCount} Inactive
                </Chip>
              )}
              {summary.unassignedCount > 0 && (
                <Chip variant="subtle" color="orange">
                  {summary.unassignedCount} Unassigned Leads
                </Chip>
              )}
            </div>
            <p className="text-caption-1-regular text-text-tertiary">
              Toggle active/inactive reps, edit rep email or name, reset passwords, and inspect lead pipelines.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {summary.inactiveCount > 0 && (
              <SegmentedControl
                aria-label="Filter sales reps by status"
                selectedKeys={[effectiveStatusFilter]}
                onSelectionChange={(keys) => {
                  const first = Array.from(keys)[0];
                  if (first) setStatusFilter(String(first) as RepStatusFilter);
                }}
              >
                <SegmentedControlItem key="all" id="all">
                  All ({summary.totalReps})
                </SegmentedControlItem>
                <SegmentedControlItem key="active" id="active">
                  Active ({summary.activeCount})
                </SegmentedControlItem>
                <SegmentedControlItem key="inactive" id="inactive">
                  Inactive ({summary.inactiveCount})
                </SegmentedControlItem>
              </SegmentedControl>
            )}

            <Button
              variant="primary"
              size="small"
              leadingIcon={RiUserAddLine}
              onClick={() => setAddOpen(true)}
            >
              Add Rep
            </Button>
          </div>
        </div>

        <Table aria-label="Sales representatives overview leaderboard" className="text-body-regular">
          <TableHeader>
            <TableColumn isRowHeader>Sales Rep</TableColumn>
            <TableColumn>Active</TableColumn>
            <TableColumn>Round-Robin</TableColumn>
            <TableColumn>Assigned</TableColumn>
            <TableColumn>Hot / Qual.</TableColumn>
            <TableColumn>Visits</TableColumn>
            <TableColumn>Booked</TableColumn>
            <TableColumn>Actions</TableColumn>
          </TableHeader>
          <TableBody>
            {filteredRows.map((row) => (
              <TableRow key={row.rep.id} id={row.rep.id} className={cx(!row.rep.isActive && "opacity-70")}>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <Avatar
                      size="sm"
                      src={row.rep.avatarUrl}
                      color={row.rep.avatarColor}
                      initials={row.rep.initials}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-body-medium text-text-primary">{row.rep.name}</p>
                      <p className="truncate text-caption-1-regular text-text-tertiary">{row.rep.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Switch
                    aria-label={`${row.rep.name} active account status`}
                    isSelected={row.rep.isActive}
                    isDisabled={togglingRepId === row.rep.id}
                    onChange={(selected) => void handleToggleActive(row.rep, selected)}
                  />
                </TableCell>
                <TableCell>
                  <div
                    className={cx("inline-flex", !row.rep.isActive && "opacity-55")}
                    title={
                      row.rep.isActive
                        ? row.rep.roundRobinEnabled
                          ? "Receiving round-robin leads"
                          : "Excluded from round-robin leads"
                        : "Account inactive — won't receive leads until activated"
                    }
                  >
                    <Switch
                      aria-label={`${row.rep.name} round-robin lead assignment`}
                      isSelected={row.rep.roundRobinEnabled}
                      isDisabled={togglingRoundRobinId === row.rep.id}
                      onChange={(selected) => void handleToggleRoundRobin(row.rep, selected)}
                    />
                  </div>
                </TableCell>
                <TableCell className="tabular-nums text-text-primary">{row.assigned}</TableCell>
                <TableCell className="tabular-nums text-text-secondary">{row.hotQualified}</TableCell>
                <TableCell className="tabular-nums text-text-secondary">{row.visitsText}</TableCell>
                <TableCell className="tabular-nums text-text-primary">{row.booked}</TableCell>
                <TableCell>
                  <RepActionsMenu
                    row={row}
                    busy={
                      togglingRepId === row.rep.id ||
                      togglingRoundRobinId === row.rep.id
                    }
                    onViewLeads={onViewRepLeads}
                    onEditRep={(r) => openEditModal(r.rep)}
                    onResetPassword={(r) =>
                      openEditModal(r.rep, { focusSection: "password" })
                    }
                    onToggleActive={(r, next) => void handleToggleActive(r.rep, next)}
                    onToggleRoundRobin={(r, next) =>
                      void handleToggleRoundRobin(r.rep, next)
                    }
                    onPauseUnassign={(r) =>
                      openEditModal(r.rep, { focusSection: "pause" })
                    }
                    onDeleteRep={
                      onDeleteRep
                        ? (r) => {
                            setDeleteTarget(r.rep);
                            setDeleteKeepName(true);
                            setDeleteError(null);
                          }
                        : undefined
                    }
                    triggerClassName="size-8 rounded-lg"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {sharedModals}
      </section>
    );
  }

  /* ─────────────── Full V2 Mode (#reps) ─────────────── */
  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      {/* Unified Header Row */}
      <div className="flex items-center justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <h1 className="text-title-2-bold text-text-primary lg:text-[28px] lg:leading-[34px]">
            <span className="lg:hidden">Sales reps</span>
            <span className="hidden lg:inline">Sales representatives</span>
          </h1>
          <p className="mt-0.5 hidden text-body-regular text-text-secondary lg:block">
            Control rep active status, project assignments, and pipeline load.
          </p>
        </div>

        {/* Desktop Add rep button */}
        <Button
          variant="primary"
          size="medium"
          leadingIcon={RiUserAddLine}
          onClick={() => setAddOpen(true)}
          className="hidden h-11 shrink-0 rounded-xl px-4 lg:inline-flex"
        >
          Add rep
        </Button>

        {/* Mobile 44px icon button */}
        <Button
          variant="primary"
          size="medium"
          iconOnly
          leadingIcon={RiUserAddLine}
          aria-label="Add rep"
          title="Add rep"
          onClick={() => setAddOpen(true)}
          className="size-11 shrink-0 rounded-xl p-0 lg:hidden"
        />
      </div>

      {/* Stat Strip (Desktop BoardUI StatCards / Mobile 3-tile) */}
      <RepsStatStrip
        summary={summary}
        onFilterActive={() => setStatusFilter("active")}
        onViewUnassigned={() => onViewRepLeads("unassigned")}
      />
      <RepsMobileSummary summary={summary} />

      {/* Mobile Auto-assign Card (keeps toggle reachable below 1024px) */}
      {showMobileAutoAssign && (
        <AutoAssignMobileCard
          enabled={autoAssignEnabled}
          disabled={togglingRouting}
          roundRobinCount={summary.roundRobinCount}
          onToggle={handleToggleAutoAssign}
        />
      )}

      {/* Main Body: Table + 280px Right Column (stacks 3-col below 1360px so 1280px never clips Actions) */}
      <div className="grid grid-cols-1 items-start gap-4 min-[1360px]:grid-cols-[minmax(0,1fr)_280px]">
        <RepsDesktopTable
          summary={summary}
          rows={filteredRows}
          statusFilter={effectiveStatusFilter}
          onStatusFilterChange={setStatusFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          togglingRepId={togglingRepId}
          togglingRoundRobinId={togglingRoundRobinId}
          onToggleActive={(row, next) => handleToggleActive(row.rep, next)}
          onToggleRoundRobin={(row, next) => handleToggleRoundRobin(row.rep, next)}
          onViewLeads={onViewRepLeads}
          onEditRep={(row) => openEditModal(row.rep)}
          onResetPassword={(row) => openEditModal(row.rep, { focusSection: "password" })}
          onPauseUnassign={(row) => openEditModal(row.rep, { focusSection: "pause" })}
          onDeleteRep={
            onDeleteRep
              ? (row) => {
                  setDeleteTarget(row.rep);
                  setDeleteKeepName(true);
                  setDeleteError(null);
                }
              : undefined
          }
        />

        <RepsMobileList
          summary={summary}
          rows={filteredRows}
          statusFilter={effectiveStatusFilter}
          onStatusFilterChange={setStatusFilter}
          onSelectRep={(row, triggerEl) => {
            sheetTriggerRef.current = triggerEl;
            setSelectedSheetRepId(row.rep.id);
          }}
        />

        <RepsRightRail
          summary={summary}
          autoAssignEnabled={autoAssignEnabled}
          togglingRouting={togglingRouting}
          onToggleAutoAssign={onToggleAutoAssign ? handleToggleAutoAssign : undefined}
        />
      </div>

      {/* Mobile Bottom Detail Sheet */}
      <RepDetailSheet
        row={selectedSheetRow}
        isOpen={Boolean(selectedSheetRow)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedSheetRepId(null);
            // Return focus to triggering row button for keyboard/SR users
            requestAnimationFrame(() => sheetTriggerRef.current?.focus());
          }
        }}
        togglingRepId={togglingRepId}
        togglingRoundRobinId={togglingRoundRobinId}
        onToggleActive={(row, next) => handleToggleActive(row.rep, next)}
        onToggleRoundRobin={(row, next) => handleToggleRoundRobin(row.rep, next)}
        onViewLeads={onViewRepLeads}
        onEditRep={(row) => openEditModal(row.rep)}
        onResetPassword={(row) => openEditModal(row.rep, { focusSection: "password" })}
        onPauseUnassign={(row) => openEditModal(row.rep, { focusSection: "pause" })}
        onDeleteRep={
          onDeleteRep
            ? (row) => {
                setDeleteTarget(row.rep);
                setDeleteKeepName(true);
                setDeleteError(null);
              }
            : undefined
        }
      />

      {sharedModals}
    </div>
  );
}
