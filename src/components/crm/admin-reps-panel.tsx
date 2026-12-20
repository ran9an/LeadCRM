"use client";

import { useState } from "react";
import {
  RiAddLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiEditLine,
  RiEyeLine,
  RiKey2Line,
  RiMailLine,
  RiPauseCircleLine,
  RiSave3Line,
  RiShieldCheckLine,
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

const AVATAR_COLORS: ("blue" | "lime" | "pink" | "neutral")[] = [
  "blue",
  "lime",
  "pink",
  "neutral",
];

function computeInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) ?? "SR").toUpperCase();
}

type StatusFilter = "all" | "active" | "inactive";

export function AdminRepsPanel({
  salesReps,
  leads,
  reminders,
  projectNames = DEFAULT_PROJECT_NAMES,
  onAddRep,
  onUpdateRep,
  onToggleRepActive,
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
  onResetRepPassword: (repId: string, newPassword: string) => Promise<void>;
  onRemoveRep: (repId: string) => Promise<void>;
  onDeleteRep?: (repId: string, keepRepName: boolean) => Promise<void>;
  onViewRepLeads: (repId: string) => void;
  autoAssignEnabled?: boolean;
  onToggleAutoAssign?: (enabled: boolean) => Promise<void>;
  compact?: boolean;
}) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [togglingRepId, setTogglingRepId] = useState<string | null>(null);
  const [togglingRouting, setTogglingRouting] = useState(false);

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

  const activeRepsCount = salesReps.filter((r) => r.isActive).length;
  const inactiveRepsCount = salesReps.filter((r) => !r.isActive).length;
  const effectiveStatusFilter: StatusFilter =
    statusFilter === "inactive" && inactiveRepsCount === 0 ? "all" : statusFilter;
  const unassignedCount = leads.filter(
    (l) => !salesReps.some((r) => r.id === l.assignedTo && r.isActive),
  ).length;

  const displayedReps = salesReps.filter((rep) => {
    if (effectiveStatusFilter === "active") return rep.isActive;
    if (effectiveStatusFilter === "inactive") return !rep.isActive;
    return true;
  });

  const toggleProject = (project: PlotProject) => {
    setProjects((prev) =>
      prev.includes(project)
        ? prev.filter((p) => p !== project)
        : [...prev, project],
    );
  };

  const toggleEditProject = (project: PlotProject) => {
    setEditProjects((prev) =>
      prev.includes(project)
        ? prev.filter((p) => p !== project)
        : [...prev, project],
    );
  };

  const openEditModal = (rep: SalesRep) => {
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
    setConfirmUnassign(false);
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
          err instanceof Error
            ? err.message
            : "Could not change auto-assign setting.",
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

  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-title-3-semibold text-text-primary">
              Sales Representatives &amp; Progress
            </h2>
            <Chip variant="subtle" color="blue">
              {activeRepsCount} Active
            </Chip>
            {inactiveRepsCount > 0 && (
              <Chip variant="subtle" color="neutral">
                {inactiveRepsCount} Inactive
              </Chip>
            )}
            {unassignedCount > 0 && (
              <Chip variant="subtle" color="orange">
                {unassignedCount} Unassigned Leads
              </Chip>
            )}
          </div>
          <p className="text-caption-1-regular text-text-tertiary">
            Toggle active/inactive reps, edit rep email or name, reset passwords, and inspect lead pipelines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {inactiveRepsCount > 0 && (
            <SegmentedControl
              aria-label="Filter sales reps by status"
              selectedKeys={[effectiveStatusFilter]}
              onSelectionChange={(keys) => {
                const first = Array.from(keys)[0];
                if (first) setStatusFilter(String(first) as StatusFilter);
              }}
            >
              <SegmentedControlItem key="all" id="all">
                All ({salesReps.length})
              </SegmentedControlItem>
              <SegmentedControlItem key="active" id="active">
                Active ({activeRepsCount})
              </SegmentedControlItem>
              <SegmentedControlItem key="inactive" id="inactive">
                Inactive ({inactiveRepsCount})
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

      {!compact && onToggleAutoAssign && typeof autoAssignEnabled === "boolean" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <RiShieldCheckLine className="size-4 shrink-0 text-accent-600" aria-hidden />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-body-medium text-text-primary">
                Incoming Lead Auto-Assignment
              </span>
              <Chip variant="bold" color={autoAssignEnabled ? "blue" : "neutral"}>
                {autoAssignEnabled ? "Auto-Assign On" : "Unassigned Queue Default"}
              </Chip>
            </div>
            <span className="text-caption-1-regular text-text-tertiary">
              {autoAssignEnabled
                ? "New leads automatically distribute evenly across active project reps."
                : "New leads stay in the Unassigned Queue until assigned manually."}
            </span>
          </div>
          <Switch
            aria-label="Toggle automatic round-robin assignment for incoming webhook leads"
            isSelected={autoAssignEnabled}
            isDisabled={togglingRouting}
            onChange={handleToggleAutoAssign}
          >
            Auto-assign incoming leads
          </Switch>
        </div>
      )}

      {compact ? (
        <Table aria-label="Sales representatives overview leaderboard" className="text-body-regular">
          <TableHeader>
            <TableColumn isRowHeader>Sales Rep</TableColumn>
            <TableColumn>Status</TableColumn>
            <TableColumn>Assigned</TableColumn>
            <TableColumn>Hot / Qual.</TableColumn>
            <TableColumn>Visits</TableColumn>
            <TableColumn>Booked</TableColumn>
            <TableColumn>Action</TableColumn>
          </TableHeader>
          <TableBody>
            {displayedReps.map((rep) => {
              const repLeads = leads.filter((l) => l.assignedTo === rep.id);
              const qualifiedOrHot = repLeads.filter(
                (l) => l.stage === "Qualified" || l.qualification === "Hot",
              ).length;
              const visitsScheduled = repLeads.filter(
                (l) =>
                  l.siteVisit.status === "Scheduled" ||
                  l.siteVisit.status === "Rescheduled",
              ).length;
              const visitsDone = repLeads.filter(
                (l) => l.siteVisit.status === "Completed",
              ).length;
              const booked = repLeads.filter((l) => l.stage === "Booked").length;

              return (
                <TableRow key={rep.id} id={rep.id} className={cx(!rep.isActive && "opacity-70")}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        size="sm"
                        src={rep.avatarUrl}
                        color={rep.avatarColor}
                        initials={rep.initials}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-body-medium text-text-primary">{rep.name}</p>
                        <p className="truncate text-caption-1-regular text-text-tertiary">{rep.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Chip variant="subtle" color={rep.isActive ? "lime" : "neutral"}>
                      {rep.isActive ? "Active" : "Inactive"}
                    </Chip>
                  </TableCell>
                  <TableCell className="tabular-nums text-text-primary">{repLeads.length}</TableCell>
                  <TableCell className="tabular-nums text-text-secondary">{qualifiedOrHot}</TableCell>
                  <TableCell className="tabular-nums text-text-secondary">
                    {visitsScheduled}/{visitsDone}
                  </TableCell>
                  <TableCell className="tabular-nums text-text-primary">{booked}</TableCell>
                  <TableCell>
                    <Button
                      variant="secondary"
                      size="small"
                      leadingIcon={RiEyeLine}
                      onClick={() => onViewRepLeads(rep.id)}
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {displayedReps.map((rep) => {
            const repLeads = leads.filter((l) => l.assignedTo === rep.id);
            const qualifiedOrHot = repLeads.filter(
              (l) => l.stage === "Qualified" || l.qualification === "Hot",
            ).length;
            const visitsScheduled = repLeads.filter(
              (l) =>
                l.siteVisit.status === "Scheduled" ||
                l.siteVisit.status === "Rescheduled",
            ).length;
            const visitsDone = repLeads.filter(
              (l) => l.siteVisit.status === "Completed",
            ).length;
            const booked = repLeads.filter((l) => l.stage === "Booked").length;
            const dueFollowUps = reminders.filter(
              (r) =>
                r.assignedTo === rep.id &&
                !r.completed &&
                (r.dueLabel === "Overdue" || r.dueLabel === "Today"),
            ).length;

            return (
              <div
                key={rep.id}
                className={cx(
                  "flex flex-col justify-between gap-4 rounded-2xl border border-separator-border bg-background-primary-default p-4 transition-opacity",
                  !rep.isActive && "opacity-75",
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      size="md"
                      src={rep.avatarUrl}
                      color={rep.avatarColor}
                      initials={rep.initials}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="min-w-0 truncate text-body-medium text-text-primary">
                          {rep.name}
                        </p>
                        <Chip
                          variant="subtle"
                          color={rep.isActive ? "lime" : "neutral"}
                          className="shrink-0"
                        >
                          {rep.isActive ? "Active" : "Inactive"}
                        </Chip>
                      </div>
                      <p className="flex min-w-0 items-center gap-1 text-caption-1-regular text-text-secondary">
                        <RiMailLine className="size-3.5 shrink-0" aria-hidden />
                        <span className="min-w-0 truncate">{rep.email}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Switch
                      aria-label={`Toggle active status for ${rep.name}`}
                      isSelected={rep.isActive}
                      isDisabled={togglingRepId === rep.id}
                      onChange={(selected) => handleToggleActive(rep, selected)}
                    >
                      {rep.isActive ? "Active" : "Paused"}
                    </Switch>
                    <Button
                      variant="secondary"
                      size="small"
                      leadingIcon={RiEyeLine}
                      onClick={() => onViewRepLeads(rep.id)}
                    >
                      Leads ({repLeads.length})
                    </Button>
                    <Button
                      variant="secondary"
                      size="small"
                      iconOnly
                      leadingIcon={RiEditLine}
                      aria-label={`Edit ${rep.name}`}
                      title={`Edit ${rep.name} & reset password`}
                      onClick={() => openEditModal(rep)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-background-secondary-default p-2.5 text-center sm:grid-cols-4">
                  <div>
                    <p className="text-caption-1-regular text-text-tertiary">Assigned</p>
                    <p className="text-body-medium tabular-nums text-text-primary">{repLeads.length}</p>
                  </div>
                  <div>
                    <p className="text-caption-1-regular text-text-tertiary">Hot / Qual.</p>
                    <p className="text-body-medium tabular-nums text-text-primary">{qualifiedOrHot}</p>
                  </div>
                  <div>
                    <p className="text-caption-1-regular text-text-tertiary">Visits</p>
                    <p className="text-body-medium tabular-nums text-text-primary">
                      {visitsScheduled}/{visitsDone}
                    </p>
                  </div>
                  <div>
                    <p className="text-caption-1-regular text-text-tertiary">Booked</p>
                    <p className="text-body-medium tabular-nums text-text-primary">{booked}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-caption-1-regular">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {rep.assignedProjects.map((proj) => (
                      <Chip key={proj} variant="subtle" color="neutral">
                        {proj}
                      </Chip>
                    ))}
                  </div>
                  <span
                    className={
                      dueFollowUps > 0
                        ? "text-status-orange-text"
                        : "text-text-tertiary"
                    }
                  >
                    {dueFollowUps} follow-ups due
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
                <p className="text-caption-1-medium text-text-error-primary">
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
                          ? "Can sign in and receive leads"
                          : "Paused — login blocked"}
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

                <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-3">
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

                <div className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-3 sm:flex-row sm:items-center sm:justify-between">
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
                              err instanceof Error
                                ? err.message
                                : "Could not pause rep.",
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
                  <p
                    role="alert"
                    className="text-caption-1-medium text-text-error-primary"
                  >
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
    </section>
  );
}
