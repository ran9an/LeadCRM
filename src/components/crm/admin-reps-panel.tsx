"use client";

import { useState } from "react";
import {
  RiAddLine,
  RiDeleteBinLine,
  RiEyeLine,
  RiMailLine,
  RiShieldUserLine,
  RiUserAddLine,
} from "@remixicon/react";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import type {
  FollowUpReminder,
  Lead,
  PlotProject,
  SalesRep,
} from "@/data/crm-data";

const DEFAULT_PROJECTS: PlotProject[] = [
  "Greenfield Meadows",
  "Lakeside Enclave",
  "Oakridge Plots",
  "Sunrise Valley",
];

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

export function AdminRepsPanel({
  salesReps,
  leads,
  reminders,
  projectNames = DEFAULT_PROJECTS,
  onAddRep,
  onRemoveRep,
  onViewRepLeads,
  compact = false,
}: {
  salesReps: SalesRep[];
  leads: Lead[];
  reminders: FollowUpReminder[];
  projectNames?: PlotProject[];
  onAddRep: (rep: SalesRep) => void;
  onRemoveRep: (repId: string) => void;
  onViewRepLeads: (repId: string) => void;
  compact?: boolean;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("aloka@2026");
  const [projects, setProjects] = useState<PlotProject[]>([
    projectNames[0] ?? "Greenfield Meadows",
  ]);
  const [formError, setFormError] = useState<string | null>(null);

  const unassignedCount = leads.filter(
    (l) => !salesReps.some((r) => r.id === l.assignedTo),
  ).length;

  const toggleProject = (project: PlotProject) => {
    setProjects((prev) =>
      prev.includes(project)
        ? prev.filter((p) => p !== project)
        : [...prev, project],
    );
  };

  const handleCreateRep = () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedName || !trimmedEmail || !password.trim()) {
      setFormError("Name, work email, and password are required.");
      return;
    }
    if (salesReps.some((r) => r.email.toLowerCase() === trimmedEmail)) {
      setFormError("A sales representative with this email already exists.");
      return;
    }

    const newRep: SalesRep = {
      id: `rep-${trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-4)}`,
      name: trimmedName,
      email: trimmedEmail,
      password: password.trim(),
      role: "Sales Representative",
      company: "Aloka Developers",
      initials: computeInitials(trimmedName),
      avatarColor: AVATAR_COLORS[salesReps.length % AVATAR_COLORS.length],
      assignedProjects: projects.length > 0 ? projects : ["Greenfield Meadows"],
    };

    onAddRep(newRep);
    setName("");
    setEmail("");
    setPassword("aloka@2026");
    setProjects(["Greenfield Meadows"]);
    setFormError(null);
    setAddOpen(false);
  };

  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-title-3-semibold text-text-primary">
              Sales Representatives &amp; Progress
            </h2>
            <Chip variant="subtle" color="blue">
              {salesReps.length} Active Reps
            </Chip>
            {unassignedCount > 0 && (
              <Chip variant="subtle" color="orange">
                {unassignedCount} Unassigned Leads
              </Chip>
            )}
          </div>
          <p className="text-caption-1-regular text-text-tertiary">
            Monitor pipeline progress per sales rep, assign or remove reps, and drill into assigned leads.
          </p>
        </div>

        <Button
          variant="primary"
          size="small"
          leadingIcon={RiUserAddLine}
          onClick={() => setAddOpen(true)}
        >
          Add Sales Rep
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {salesReps.map((rep) => {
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
              className="flex flex-col justify-between gap-4 rounded-2xl border border-separator-border bg-background-primary-default p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar size="md" color={rep.avatarColor} initials={rep.initials} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-body-medium text-text-primary">
                        {rep.name}
                      </p>
                      <Chip variant="subtle" color="lime">
                        Active
                      </Chip>
                    </div>
                    <p className="flex items-center gap-1 truncate text-caption-1-regular text-text-tertiary">
                      <RiMailLine className="size-3.5 shrink-0" aria-hidden />
                      <span>{rep.email}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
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
                    leadingIcon={RiDeleteBinLine}
                    aria-label={`Remove ${rep.name}`}
                    title={`Remove ${rep.name}`}
                    onClick={() => onRemoveRep(rep.id)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 rounded-xl border border-separator-border bg-background-secondary-default p-2.5 text-center">
                <div>
                  <p className="text-caption-1-regular text-text-tertiary">Assigned</p>
                  <p className="text-body-medium text-text-primary">{repLeads.length}</p>
                </div>
                <div>
                  <p className="text-caption-1-regular text-text-tertiary">Hot / Qual.</p>
                  <p className="text-body-medium text-text-primary">{qualifiedOrHot}</p>
                </div>
                <div>
                  <p className="text-caption-1-regular text-text-tertiary">Visits</p>
                  <p className="text-body-medium text-text-primary">
                    {visitsScheduled}/{visitsDone}
                  </p>
                </div>
                <div>
                  <p className="text-caption-1-regular text-text-tertiary">Booked</p>
                  <p className="text-body-medium text-text-primary">{booked}</p>
                </div>
              </div>

              {!compact && (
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
              )}
            </div>
          );
        })}
      </div>

      <Modal isOpen={addOpen} onOpenChange={setAddOpen} size="md" aria-label="Add sales representative">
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
                        onClick={() => toggleProject(proj)}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-caption-1-medium transition-colors ${
                          active
                            ? "border-accent-500 bg-accent-50 text-accent-700"
                            : "border-border-button-default bg-background-primary-default text-text-secondary hover:bg-background-primary-hover"
                        }`}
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
                onClick={handleCreateRep}
              >
                Create Sales Rep
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>
    </section>
  );
}
