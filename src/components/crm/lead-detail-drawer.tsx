"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Heading as AriaHeading } from "react-aria-components";
import {
  RiCalendarLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiEditLine,
  RiFileCopyLine,
  RiHistoryLine,
  RiMailLine,
  RiMapPinLine,
  RiPhoneLine,
  RiRepeatLine,
  RiSmartphoneLine,
  RiUserReceived2Line,
  RiWhatsappLine,
} from "@remixicon/react";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button, ButtonLink } from "@/components/base/buttons/button";
import { CloseButton } from "@/components/base/buttons/close-button";
import { Divider } from "@/components/base/divider/divider";
import {
  Drawer,
  DrawerBody,
  DrawerFooter,
} from "@/components/base/drawer/drawer";
import { Input } from "@/components/base/input/input";
import { Select, SelectItem } from "@/components/base/select/select";
import { Switch } from "@/components/base/switch/switch";
import { Textarea } from "@/components/base/textarea/textarea";
import { SourceChip } from "@/components/crm/source-badge";
import {
  CALL_DISPOSITIONS,
  DEFAULT_PROJECT_NAMES,
  GENERAL_ENQUIRY_PROJECT,
  NOT_INTERESTED_REASONS,
  QUALIFICATION_CONFIG,
  STAGE_CONFIG,
  type CallDisposition,
  type FollowUpReminder,
  type Lead,
  type LeadActivity,
  type LeadStage,
  type PlotProject,
  type PlotSizePref,
  type QualificationStatus,
  type SalesRep,
  type SiteVisitStatus,
} from "@/data/crm-data";
import { cx } from "@/utils/cx";

const STAGES: LeadStage[] = [
  "New",
  "Contacted",
  "Qualified",
  "Visit Scheduled",
  "Visit Done",
  "Booked",
  "Not Interested",
];
const QUALIFICATIONS: QualificationStatus[] = [
  "Hot",
  "Warm",
  "Cold",
  "Junk",
  "Pending",
];
const PLOT_SIZES: PlotSizePref[] = [
  "30×40 (1200 sq.ft)",
  "30×45 (1350 sq.ft)",
  "30×50 (1500 sq.ft)",
  "40×60 (2400 sq.ft)",
  "50×80 (4000 sq.ft)",
  "Corner Plot",
];
const VISIT_STATUSES: SiteVisitStatus[] = [
  "None",
  "Scheduled",
  "Completed",
  "Rescheduled",
  "No Show",
];
const QUICK_FOLLOW_UPS = ["Today, 6:00 PM", "Tomorrow, 11:00 AM", "In 3 days"];

/** Sentinel the backend stores when a lead has no email. Converted at edges only. */
const NO_EMAIL = "not-provided@prospect.in";

/* ───────────────────────── helpers ───────────────────────── */

const digitsOnly = (s: string) => s.replace(/\D/g, "");
const last10Digits = (s: string) => digitsOnly(s).slice(-10);

function formatPhone(raw: string): string {
  const n = last10Digits(raw);
  return n.length === 10
    ? `+91 ${n.slice(0, 5)} ${n.slice(5)}`
    : raw.trim() || "—";
}

function waNumber(raw: string): string {
  const d = digitsOnly(raw);
  return d.length === 10 ? `91${d}` : d;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "LD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function toIsoDateInput(raw?: string): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

const IST_DATE_TIME_FMT = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

function formatIstDateTime(raw?: string | null): string {
  if (!raw) return "";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return "";
  return IST_DATE_TIME_FMT.format(parsed);
}

/** Requires a second click within `ms` to confirm (Delete / Discard). */
function useArmed(ms = 4000) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const disarm = () => {
    clearTimeout(timer.current);
    setArmed(false);
  };

  const arm = () => {
    setArmed(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setArmed(false), ms);
  };

  useEffect(() => () => clearTimeout(timer.current), []);
  return { armed, arm, disarm };
}

/* ───────────────────────── draft model ───────────────────────── */

interface Draft {
  name: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  assignedTo: string;
  project: PlotProject;
  plotSize: PlotSizePref;
  stage: LeadStage;
  qualification: QualificationStatus;
  callOutcome: CallDisposition;
  notInterestedOption: string;
  notInterestedCustom: string;
  visitStatus: SiteVisitStatus;
  visitDate: string;
  visitTime: string;
  pickupRequired: boolean;
  nextFollowUp: string;
  notes: string;
  addReminder: boolean;
  reminderType: FollowUpReminder["type"];
  reminderDue: FollowUpReminder["dueLabel"];
}

function toDraft(lead: Lead): Draft {
  const savedReason = (lead.notInterestedReason ?? "").trim();
  const builtInMatch = NOT_INTERESTED_REASONS.find(
    (r) => r !== "Other" && r === savedReason,
  );
  return {
    name: lead.name,
    phone: lead.phone,
    email: lead.email === NO_EMAIL ? "" : lead.email,
    city: lead.city,
    address: lead.address ?? "",
    assignedTo: lead.assignedTo,
    project: lead.project,
    plotSize: lead.plotSize,
    stage: lead.stage,
    qualification: lead.qualification,
    callOutcome: lead.lastCallOutcome,
    notInterestedOption: builtInMatch ?? (savedReason ? "Other" : ""),
    notInterestedCustom: builtInMatch ? "" : savedReason,
    visitStatus: lead.siteVisit.status,
    visitDate: toIsoDateInput(lead.siteVisit.date),
    visitTime: lead.siteVisit.time ?? "",
    pickupRequired: Boolean(lead.siteVisit.pickupRequired),
    nextFollowUp: lead.nextFollowUp,
    notes: lead.notes,
    addReminder: false,
    reminderType: "call",
    reminderDue: "Today",
  };
}

function validateContact(d: Draft): string | null {
  if (!d.name.trim()) return "Lead name is required.";
  if (digitsOnly(d.phone).length < 10) {
    return "Enter a valid 10-digit phone number.";
  }
  if (d.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) {
    return "Enter a valid email address.";
  }
  return null;
}

/* ───────────────────────── small UI helpers ───────────────────────── */

function Eyebrow({
  icon: Icon,
  children,
}: {
  icon?: typeof RiMapPinLine;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {Icon && (
        <Icon
          className="size-3.5 shrink-0 text-foreground-icon-secondary"
          aria-hidden
        />
      )}
      <h3 className="text-caption-2-semibold uppercase tracking-wider text-text-tertiary">
        {children}
      </h3>
    </div>
  );
}

function CopyIdButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // Clipboard permission unavailable
        }
      }}
      aria-label={copied ? "Copied ID" : `Copy ID ${value}`}
      className="mt-0.5 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-caption-1-regular text-text-secondary transition-colors hover:bg-background-secondary-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
    >
      <code dir="ltr" className="font-mono tabular-nums">
        {value}
      </code>
      {copied ? (
        <RiCheckLine className="size-3 text-status-lime-text" aria-hidden />
      ) : (
        <RiFileCopyLine
          className="size-3 text-foreground-icon-tertiary"
          aria-hidden
        />
      )}
    </button>
  );
}

/* ───────────────────────── main component ───────────────────────── */

export function LeadDetailDrawer({
  lead,
  isOpen,
  onOpenChange,
  onSave,
  onCreateReminder,
  onDelete,
  salesReps,
  existingLeads = [],
  projectNames = DEFAULT_PROJECT_NAMES,
  activities = [],
}: {
  lead: Lead | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (updated: Lead) => Promise<boolean | void> | boolean | void;
  onCreateReminder?: (reminder: FollowUpReminder) => Promise<void> | void;
  onDelete?: (leadId: string) => Promise<void> | void;
  salesReps?: SalesRep[];
  existingLeads?: Lead[];
  projectNames?: PlotProject[];
  activities?: LeadActivity[];
}) {
  const [draft, setDraft] = useState<Draft | null>(() =>
    lead ? toDraft(lead) : null,
  );
  const [editingContact, setEditingContact] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [autoStageNote, setAutoStageNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const del = useArmed();
  const discard = useArmed();

  // Reset only when switching leads or re-opening — never on realtime refreshes of the same lead.
  useEffect(() => {
    if (lead && isOpen) {
      setDraft(toDraft(lead));
      setEditingContact(false);
      setContactError(null);
      setSaveError(null);
      setAutoStageNote(null);
      setSaving(false);
      del.disarm();
      discard.disarm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead?.id, isOpen]);

  const baseline = useMemo(() => (lead ? toDraft(lead) : null), [lead]);
  const dirty = useMemo(
    () =>
      draft && baseline
        ? JSON.stringify(draft) !== JSON.stringify(baseline)
        : false,
    [draft, baseline],
  );

  if (!lead || !draft || !baseline) return null;

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
    if (key === "name" || key === "phone" || key === "email") {
      setContactError(null);
    }
  };

  const availableProjects = Array.from(
    new Set([draft.project, ...projectNames, GENERAL_ENQUIRY_PROJECT].filter(Boolean)),
  );
  const availableCallDispositions = (CALL_DISPOSITIONS as readonly string[]).includes(
    draft.callOutcome,
  )
    ? CALL_DISPOSITIONS
    : ([draft.callOutcome, ...CALL_DISPOSITIONS] as CallDisposition[]);
  const stageMeta = STAGE_CONFIG[draft.stage];
  const qualMeta = QUALIFICATION_CONFIG[draft.qualification];

  const duplicatePhoneLead =
    last10Digits(draft.phone).length === 10
      ? existingLeads.find(
          (other) =>
            other.id !== lead.id &&
            last10Digits(other.phone) === last10Digits(draft.phone),
        )
      : undefined;

  const contactDirty =
    draft.name.trim() !== baseline.name.trim() ||
    draft.phone.trim() !== baseline.phone.trim() ||
    draft.email.trim() !== baseline.email.trim() ||
    draft.city.trim() !== baseline.city.trim() ||
    draft.address.trim() !== baseline.address.trim();

  const attributionRows = [
    { label: "Campaign", name: lead.campaignName, id: lead.campaignId },
    { label: "Ad set", name: lead.adsetName, id: lead.adsetId },
    { label: "Ad", name: lead.adName, id: lead.adId },
    { label: "Form", name: lead.formName, id: lead.formId },
  ].filter((r) => r.name || r.id);

  const hasAttribution =
    attributionRows.length > 0 || Boolean(lead.placement);

  const locationDisplay = [draft.address.trim(), draft.city.trim()]
    .filter(Boolean)
    .join(", ");
  const waTarget = waNumber(draft.phone);
  const showDisqualifiedReason =
    draft.stage === "Not Interested" ||
    draft.callOutcome === "Not Interested" ||
    draft.qualification === "Junk";

  const latestActivityIso = activities.reduce<string>(
    (latest, act) =>
      act.createdAt && (!latest || act.createdAt > latest)
        ? act.createdAt
        : latest,
    "",
  );
  const rawUpdatedAt =
    latestActivityIso || lead.updatedAt || lead.createdAt || "";
  const parsedUpdatedAt = rawUpdatedAt ? new Date(rawUpdatedAt) : null;
  const lastUpdatedDisplay =
    parsedUpdatedAt && !Number.isNaN(parsedUpdatedAt.getTime())
      ? IST_DATE_TIME_FMT.format(parsedUpdatedAt)
      : lead.lastContact || "Not updated";

  const onVisitStatusChange = (next: SiteVisitStatus) => {
    set("visitStatus", next);
    const early =
      draft.stage === "New" ||
      draft.stage === "Contacted" ||
      draft.stage === "Qualified";
    if (next === "Scheduled" && early) {
      set("stage", "Visit Scheduled");
      setAutoStageNote("Lead stage moved to Visit Scheduled.");
    } else if (next === "Completed" && draft.stage !== "Booked") {
      set("stage", "Visit Done");
      setAutoStageNote("Lead stage moved to Visit Done.");
    } else {
      setAutoStageNote(null);
    }
  };

  const onCallOutcomeChange = (next: CallDisposition) => {
    set("callOutcome", next);
    if (next === "Site Visit Confirmed") {
      const early =
        draft.stage === "New" ||
        draft.stage === "Contacted" ||
        draft.stage === "Qualified";
      if (early) set("stage", "Visit Scheduled");
      if (draft.visitStatus === "None") set("visitStatus", "Scheduled");
      setAutoStageNote(
        "Stage & Site Visit moved to Scheduled from call outcome.",
      );
      return;
    }
    if (
      (next === "Basic Discussion" ||
        next === "Detailed Discussion" ||
        next === "Details / Brochure Shared") &&
      draft.stage === "New"
    ) {
      set("stage", "Contacted");
      setAutoStageNote("Lead stage moved to Contacted.");
      return;
    }
    if (next === "Invalid / Wrong Number" || next === "Broker / Non-Buyer") {
      set("qualification", "Cold");
      if (next === "Invalid / Wrong Number" && !draft.notInterestedOption) {
        set("notInterestedOption", "Unreachable / Invalid Number");
      }
      setAutoStageNote("Qualification set to Cold.");
      return;
    }
    setAutoStageNote(null);
  };

  const handleSave = async (close: () => void) => {
    const problem = validateContact(draft);
    if (problem) {
      setEditingContact(true);
      setContactError(problem);
      return;
    }

    setContactError(null);
    setSaveError(null);
    setSaving(true);

    try {
      const targetRep = salesReps
        ? draft.assignedTo || "unassigned"
        : lead.assignedTo;
      const resolvedNotInterestedReason = showDisqualifiedReason
        ? (draft.notInterestedOption === "Other"
            ? draft.notInterestedCustom.trim() || "Other"
            : draft.notInterestedOption.trim()) || undefined
        : undefined;
      const callLogged =
        draft.callOutcome !== lead.lastCallOutcome &&
        draft.callOutcome !== "Not Called Yet";
      const closed =
        draft.stage === "Booked" || draft.stage === "Not Interested";
      const trimmedFollowUp = draft.nextFollowUp.trim();

      const saved = await onSave({
        ...lead,
        name: draft.name.trim(),
        phone: draft.phone.trim(),
        email: draft.email.trim() || NO_EMAIL,
        city: draft.city.trim(),
        address: draft.address.trim(),
        stage: draft.stage,
        qualification: draft.qualification,
        lastCallOutcome: draft.callOutcome,
        notInterestedReason: resolvedNotInterestedReason,
        project: draft.project,
        plotSize: draft.plotSize,
        assignedTo: targetRep,
        assignedRepName:
          targetRep !== lead.assignedTo ? undefined : lead.assignedRepName,
        nextFollowUp: trimmedFollowUp,
        followUpUrgency: closed
          ? "None"
          : draft.addReminder && draft.reminderDue === "Today"
            ? "Due Today"
            : lead.followUpUrgency === "None"
              ? "Upcoming"
              : lead.followUpUrgency,
        lastContact: callLogged ? "Just now" : lead.lastContact,
        siteVisit: {
          status: draft.visitStatus,
          date: draft.visitDate || undefined,
          time: draft.visitTime || undefined,
          project: draft.project,
          pickupRequired: draft.pickupRequired,
        },
        notes: draft.notes,
      });

      if (saved === false) {
        setSaveError(
          "Could not save changes. Check your connection and try again.",
        );
        return;
      }

      if (draft.addReminder && onCreateReminder) {
        try {
          await onCreateReminder({
            id: `REM-${Date.now()}`,
            assignedTo: targetRep,
            leadId: lead.id,
            leadName: draft.name.trim(),
            phone: draft.phone.trim(),
            project: draft.project,
            source: lead.source,
            type: draft.reminderType,
            title: `${trimmedFollowUp || `${draft.reminderType} follow-up`} — ${draft.name.trim()}`,
            dueLabel: draft.reminderDue,
            time: trimmedFollowUp || draft.reminderDue,
            urgent: draft.reminderDue === "Today",
            completed: false,
          });
        } catch {
          setSaveError(
            "Lead saved, but the reminder couldn't be created. Add it from Follow-ups.",
          );
          return;
        }
      }

      close();
    } catch {
      setSaveError("Something went wrong while saving. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="end"
      size="lg"
      aria-label={`Lead details for ${draft.name.trim() || lead.name}`}
    >
      {({ close }) => (
        <>
          {/* Docked Identity Header + Primary CTA Bar */}
          <div className="flex shrink-0 flex-col gap-3.5 border-b border-separator-border px-4 pb-3.5">
            <div className="flex items-start gap-3">
              <Avatar
                size="lg"
                color={lead.avatarColor}
                initials={getInitials(draft.name || lead.name)}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <AriaHeading
                      slot="title"
                      className="truncate text-title-2-bold text-text-primary"
                    >
                      {draft.name.trim() || lead.name}
                    </AriaHeading>
                    <p className="mt-0.5 truncate text-caption-1-regular text-text-secondary">
                      <code dir="ltr" className="tabular-nums">
                        {lead.id}
                      </code>
                      {draft.city.trim() ? ` · ${draft.city.trim()}` : ""} ·
                      Assigned {lead.assignedAt} via {lead.assignedBy}
                    </p>
                  </div>
                  <CloseButton
                    size="sm"
                    aria-label="Close lead details"
                    onClick={close}
                    className="-me-1 shrink-0"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Chip variant="bold" color={stageMeta.chipColor}>
                    {stageMeta.label}
                  </Chip>
                  <Chip variant="caption" color={qualMeta.chipColor}>
                    {qualMeta.label}
                  </Chip>
                  <SourceChip source={lead.source} />
                  {(lead.repeatCount ?? 0) > 0 && (
                    <Chip
                      variant="bold"
                      color="orange"
                      className="gap-1 tabular-nums"
                      title={`This lead enquired again (${lead.repeatCount} repeat ${lead.repeatCount === 1 ? "inquiry" : "inquiries"})`}
                    >
                      <RiRepeatLine className="size-3.5 shrink-0" aria-hidden />
                      <span aria-hidden="true">
                        {(lead.repeatCount ?? 0) > 1
                          ? `Repeat ×${(lead.repeatCount ?? 0) + 1}`
                          : "Repeat"}
                      </span>
                      <span className="sr-only">
                        Repeat lead ({lead.repeatCount} repeat{" "}
                        {lead.repeatCount === 1 ? "inquiry" : "inquiries"})
                      </span>
                    </Chip>
                  )}
                  {contactDirty && !editingContact && (
                    <Chip variant="subtle" color="orange">
                      Contact Edited
                    </Chip>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ButtonLink
                variant="primary"
                size="medium"
                leadingIcon={RiPhoneLine}
                href={`tel:+${waTarget}`}
                className="flex-1"
              >
                Call now
              </ButtonLink>
              <ButtonLink
                variant="secondary"
                size="medium"
                leadingIcon={RiWhatsappLine}
                href={`https://wa.me/${waTarget}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 border-status-lime-text/25 bg-status-lime-background/25 text-status-lime-text hover:border-status-lime-text/45 hover:bg-status-lime-background/45"
              >
                WhatsApp
              </ButtonLink>
              <Button
                variant="secondary"
                size="medium"
                leadingIcon={editingContact ? RiCheckLine : RiEditLine}
                onClick={() => {
                  setContactError(null);
                  setEditingContact((prev) => !prev);
                }}
                className={
                  editingContact
                    ? "border-status-lime-text/30 bg-status-lime-background/30 text-status-lime-text hover:border-status-lime-text/50 hover:bg-status-lime-background/50"
                    : "bg-background-secondary-default hover:border-status-blue-text/30 hover:bg-status-blue-background/20 hover:text-status-blue-text"
                }
              >
                {editingContact ? "Done" : "Edit"}
              </Button>
            </div>
          </div>

          <DrawerBody className="flex flex-col gap-3.5 pt-2">
            {/* Row 1: Contact (left) + Campaign Attribution (right when present) */}
            <div
              className={
                hasAttribution
                  ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
                  : "flex flex-col gap-3"
              }
            >
              <section className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
                <Eyebrow>Contact</Eyebrow>
                {editingContact ? (
                  <div className="flex flex-col gap-2.5">
                    <Input
                      label="Full Name"
                      isRequired
                      placeholder="Lead full name"
                      value={draft.name}
                      onChange={(v) => set("name", v)}
                    />
                    <Input
                      label="Phone Number"
                      isRequired
                      placeholder="+91 98450 00000"
                      value={draft.phone}
                      onChange={(v) => set("phone", v)}
                    />
                    {duplicatePhoneLead && (
                      <p className="text-caption-1-medium text-status-orange-text">
                        {duplicatePhoneLead.name} ({duplicatePhoneLead.id}) also uses this number.
                      </p>
                    )}
                    <Input
                      label="Email"
                      type="email"
                      placeholder="name@example.com"
                      value={draft.email}
                      onChange={(v) => set("email", v)}
                    />
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <Input
                        label="City"
                        placeholder="e.g. Bengaluru"
                        value={draft.city}
                        onChange={(v) => set("city", v)}
                      />
                      <Input
                        label="Address"
                        placeholder="Street or area"
                        value={draft.address}
                        onChange={(v) => set("address", v)}
                      />
                    </div>
                    {contactError && (
                      <p
                        role="alert"
                        className="text-caption-1-medium text-text-error-primary"
                      >
                        {contactError}
                      </p>
                    )}
                    {contactDirty && (
                      <div className="flex justify-end">
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => {
                            setDraft((d) =>
                              d
                                ? {
                                    ...d,
                                    name: baseline.name,
                                    phone: baseline.phone,
                                    email: baseline.email,
                                    city: baseline.city,
                                    address: baseline.address,
                                  }
                                : d,
                            );
                            setContactError(null);
                          }}
                        >
                          Reset
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5 text-body-regular">
                    <div className="flex items-center gap-2.5 text-text-primary">
                      <RiSmartphoneLine
                        className="size-4 shrink-0 text-foreground-icon-secondary"
                        aria-hidden
                      />
                      <span dir="ltr" className="text-body-medium">
                        {formatPhone(draft.phone)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-text-secondary">
                      <RiMailLine
                        className="size-4 shrink-0 text-foreground-icon-secondary"
                        aria-hidden
                      />
                      {draft.email.trim() ? (
                        <span dir="ltr" className="truncate">
                          {draft.email.trim()}
                        </span>
                      ) : (
                        <span className="text-text-tertiary">
                          No email provided
                        </span>
                      )}
                    </div>
                    <div className="flex items-start gap-2.5 text-text-secondary">
                      <RiMapPinLine
                        className="mt-0.5 size-4 shrink-0 text-foreground-icon-secondary"
                        aria-hidden
                      />
                      {locationDisplay ? (
                        <span>{locationDisplay}</span>
                      ) : (
                        <span className="text-text-tertiary">
                          No location provided
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5 text-text-secondary">
                      <RiUserReceived2Line
                        className="size-4 shrink-0 text-foreground-icon-secondary"
                        aria-hidden
                      />
                      <span>
                        Last updated:{" "}
                        <span className="tabular-nums text-body-medium text-text-primary">
                          {lastUpdatedDisplay}
                        </span>
                      </span>
                    </div>
                  </div>
                )}
              </section>

              {hasAttribution && (
                <section className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Eyebrow>Campaign attribution</Eyebrow>
                    {lead.placement && (
                      <Chip variant="subtle" color="blue">
                        {lead.placement}
                      </Chip>
                    )}
                  </div>

                  <dl className="flex flex-col gap-2.5">
                    {attributionRows.map((row) => (
                      <div key={row.label} className="min-w-0">
                        <dt className="text-caption-1-regular text-text-tertiary">
                          {row.label}
                        </dt>
                        {row.name && (
                          <dd
                            className="truncate text-body-medium text-text-primary"
                            title={row.name}
                          >
                            {row.name}
                          </dd>
                        )}
                        {row.id && (
                          <dd>
                            <CopyIdButton value={row.id} />
                          </dd>
                        )}
                      </div>
                    ))}
                  </dl>
                </section>
              )}
            </div>

            {/* Row 2: Call & Lead Qualification split cleanly into 2 groups */}
            <section className="flex flex-col gap-3.5 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <Eyebrow>Call &amp; lead qualification</Eyebrow>

              {/* Group 1: Rep & Property Interest */}
              <div className="flex flex-col gap-2">
                <p className="text-caption-1-semibold text-text-secondary">
                  Assignment &amp; project preference
                </p>
                <div
                  className={
                    salesReps
                      ? "grid grid-cols-1 gap-3 sm:grid-cols-3"
                      : "grid grid-cols-1 gap-3 sm:grid-cols-2"
                  }
                >
                  {salesReps && (
                    <Select
                      label="Assigned Sales Rep"
                      selectedKey={draft.assignedTo || "unassigned"}
                      renderValue={() => {
                        if (!draft.assignedTo || draft.assignedTo === "unassigned") {
                          return lead.assignedRepName
                            ? `${lead.assignedRepName} (Former)`
                            : "Unassigned";
                        }
                        const rep = salesReps.find(
                          (r) => r.id === draft.assignedTo,
                        );
                        return rep
                          ? rep.isActive
                            ? rep.name
                            : `${rep.name} (Inactive)`
                          : lead.assignedRepName
                            ? `${lead.assignedRepName} (Former)`
                            : "Unassigned";
                      }}
                      onSelectionChange={(key) => {
                        if (key) set("assignedTo", String(key));
                      }}
                    >
                      <SelectItem key="unassigned" id="unassigned">
                        {lead.assignedRepName
                          ? `${lead.assignedRepName} (Former)`
                          : "Unassigned"}
                      </SelectItem>
                      {salesReps.map((rep) => (
                        <SelectItem key={rep.id} id={rep.id}>
                          {rep.isActive ? rep.name : `${rep.name} (Inactive)`}
                        </SelectItem>
                      ))}
                    </Select>
                  )}

                  <Select
                    label="Interested Project"
                    selectedKey={draft.project}
                    onSelectionChange={(key) => {
                      if (key) set("project", String(key) as PlotProject);
                    }}
                  >
                    {availableProjects.map((p) => (
                      <SelectItem key={p} id={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </Select>

                  <Select
                    label="Plot Size Preference"
                    selectedKey={draft.plotSize}
                    onSelectionChange={(key) => {
                      if (key) set("plotSize", String(key) as PlotSizePref);
                    }}
                  >
                    {PLOT_SIZES.map((sz) => (
                      <SelectItem key={sz} id={sz}>
                        {sz}
                      </SelectItem>
                    ))}
                  </Select>
                </div>
              </div>

              <Divider />

              {/* Group 2: Pipeline Status & Call Outcome */}
              <div className="flex flex-col gap-2">
                <p className="text-caption-1-semibold text-text-secondary">
                  Stage, qualification &amp; call outcome
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Select
                    label="Lead Stage"
                    selectedKey={draft.stage}
                    onSelectionChange={(key) => {
                      if (key) {
                        set("stage", String(key) as LeadStage);
                        setAutoStageNote(null);
                      }
                    }}
                  >
                    {STAGES.map((s) => (
                      <SelectItem key={s} id={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </Select>

                  <Select
                    label="Qualification"
                    selectedKey={draft.qualification}
                    onSelectionChange={(key) => {
                      if (key) {
                        set("qualification", String(key) as QualificationStatus);
                      }
                    }}
                  >
                    {QUALIFICATIONS.map((q) => (
                      <SelectItem key={q} id={q}>
                        {q}
                      </SelectItem>
                    ))}
                  </Select>

                  <Select
                    label="Last Call Outcome"
                    selectedKey={draft.callOutcome}
                    onSelectionChange={(key) => {
                      if (key) {
                        onCallOutcomeChange(String(key) as CallDisposition);
                      }
                    }}
                  >
                    {availableCallDispositions.map((d) => (
                      <SelectItem key={d} id={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </Select>
                </div>
                {autoStageNote && (
                  <p
                    role="status"
                    className="text-caption-1-regular text-status-blue-text"
                  >
                    {autoStageNote}
                  </p>
                )}
              </div>

              {showDisqualifiedReason && (
                <div className="flex flex-col gap-2.5 rounded-xl border border-separator-border bg-background-secondary-default p-3">
                  <Select
                    label={
                      draft.qualification === "Junk" &&
                      draft.stage !== "Not Interested" &&
                      draft.callOutcome !== "Not Interested"
                        ? "Junk / Not Interested Reason"
                        : "Not Interested Reason"
                    }
                    placeholder="Select exact reason..."
                    selectedKey={draft.notInterestedOption || null}
                    onSelectionChange={(key) => {
                      if (key) set("notInterestedOption", String(key));
                    }}
                  >
                    {NOT_INTERESTED_REASONS.map((reason) => (
                      <SelectItem key={reason} id={reason}>
                        {reason}
                      </SelectItem>
                    ))}
                  </Select>
                  {draft.notInterestedOption === "Other" && (
                    <Input
                      label="Exact Pain Point"
                      placeholder="e.g. Budget max 25L, wants east-facing corner plot near metro…"
                      value={draft.notInterestedCustom}
                      onChange={(v) => set("notInterestedCustom", v)}
                    />
                  )}
                  <p className="text-caption-1-regular text-text-tertiary">
                    Logged in CRM notes and synced as a Meta CAPI DisqualifiedLead signal (when enabled).
                  </p>
                </div>
              )}
            </section>

            {/* Site Visit & Follow-up Card */}
            <section className="flex flex-col gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4">
              <Eyebrow icon={RiMapPinLine}>Site visit &amp; follow-up</Eyebrow>

              <Select
                label="Site Visit Status"
                selectedKey={draft.visitStatus}
                onSelectionChange={(key) => {
                  if (key) onVisitStatusChange(String(key) as SiteVisitStatus);
                }}
              >
                {VISIT_STATUSES.map((vs) => (
                  <SelectItem key={vs} id={vs}>
                    {vs}
                  </SelectItem>
                ))}
              </Select>

              {autoStageNote && (
                <p className="text-caption-1-regular text-status-blue-text">
                  {autoStageNote}
                </p>
              )}

              {draft.visitStatus !== "None" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Visit Date"
                    type="date"
                    value={draft.visitDate}
                    onChange={(v) => set("visitDate", v)}
                  />
                  <Input
                    label="Visit Time"
                    type="time"
                    value={draft.visitTime}
                    onChange={(v) => set("visitTime", v)}
                  />
                </div>
              )}

              {draft.visitStatus === "Scheduled" && (
                <Switch
                  isSelected={draft.pickupRequired}
                  onChange={(v) => set("pickupRequired", v)}
                >
                  Cab / Site pickup required
                </Switch>
              )}

              <Divider />

              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-1.5">
                  <RiCalendarLine
                    className="size-3.5 text-foreground-icon-secondary"
                    aria-hidden
                  />
                  <span className="text-caption-1-semibold text-text-secondary">
                    Next Follow-up
                  </span>
                </div>
                <Input
                  label="Follow-up Reminder"
                  placeholder="e.g. Tomorrow, 11:00 AM"
                  value={draft.nextFollowUp}
                  onChange={(v) => set("nextFollowUp", v)}
                />
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_FOLLOW_UPS.map((preset) => (
                    <Button
                      key={preset}
                      variant="secondary"
                      size="xs"
                      onClick={() => set("nextFollowUp", preset)}
                      className={cx(
                        "border-status-blue-text/20 text-status-blue-text",
                        draft.nextFollowUp === preset
                          ? "border-status-blue-text/45 bg-status-blue-background/45"
                          : "bg-status-blue-background/20 hover:border-status-blue-text/35 hover:bg-status-blue-background/35",
                      )}
                    >
                      {preset}
                    </Button>
                  ))}
                </div>
              </div>

              {onCreateReminder && (
                <div className="flex flex-col gap-2 rounded-xl border border-separator-border bg-background-secondary-default p-3">
                  <Switch
                    isSelected={draft.addReminder}
                    onChange={(v) => set("addReminder", v)}
                  >
                    Add to Follow-ups checklist
                  </Switch>
                  {draft.addReminder && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Select
                        label="Reminder Type"
                        size="sm"
                        selectedKey={draft.reminderType}
                        onSelectionChange={(k) => {
                          if (k) {
                            set(
                              "reminderType",
                              String(k) as FollowUpReminder["type"],
                            );
                          }
                        }}
                      >
                        <SelectItem key="call" id="call">
                          Call
                        </SelectItem>
                        <SelectItem key="callback" id="callback">
                          Callback
                        </SelectItem>
                        <SelectItem key="site-visit" id="site-visit">
                          Site Visit
                        </SelectItem>
                        <SelectItem key="whatsapp" id="whatsapp">
                          WhatsApp
                        </SelectItem>
                      </Select>
                      <Select
                        label="Due"
                        size="sm"
                        selectedKey={draft.reminderDue}
                        onSelectionChange={(k) => {
                          if (k) {
                            set(
                              "reminderDue",
                              String(k) as FollowUpReminder["dueLabel"],
                            );
                          }
                        }}
                      >
                        <SelectItem key="Today" id="Today">
                          Today
                        </SelectItem>
                        <SelectItem key="Tomorrow" id="Tomorrow">
                          Tomorrow
                        </SelectItem>
                        <SelectItem key="Upcoming" id="Upcoming">
                          Upcoming
                        </SelectItem>
                      </Select>
                    </div>
                  )}
                </div>
              )}

              <Textarea
                label="Notes"
                placeholder="Record plot preference, facing, family feedback, or callback reason…"
                value={draft.notes}
                onChange={(v) => set("notes", v)}
                rows={3}
              />
            </section>

            {/* Real-Time Activity Log */}
            {activities.length > 0 && (
              <section className="flex flex-col gap-2.5 rounded-2xl border border-separator-border bg-background-primary-default p-4">
                <Eyebrow icon={RiHistoryLine}>
                  Real-time activity log ({activities.length})
                </Eyebrow>
                <div className="flex flex-col gap-2">
                  {activities.slice(0, 12).map((act) => (
                    <div
                      key={act.id}
                      className="rounded-xl border border-separator-border bg-background-secondary-default px-3 py-2 text-caption-1-regular"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-caption-1-semibold text-text-primary">
                          {act.actorName || "System"}
                        </span>
                        <span className="shrink-0 tabular-nums text-text-secondary">
                          {formatIstDateTime(act.createdAt) || "—"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-text-secondary">
                        {act.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </DrawerBody>

          <DrawerFooter className="flex w-full flex-col gap-2 border-t border-separator-border pt-3">
            {saveError && (
              <p
                role="alert"
                className="text-caption-1-medium text-text-error-primary"
              >
                {saveError}
              </p>
            )}
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                {onDelete && (
                  <Button
                    variant={del.armed ? "danger" : "ghost"}
                    size="small"
                    leadingIcon={RiDeleteBinLine}
                    className={
                      del.armed
                        ? undefined
                        : "text-status-rose-text hover:bg-status-rose-background/30"
                    }
                    onClick={async () => {
                      if (!del.armed) return del.arm();
                      try {
                        await onDelete(lead.id);
                        close();
                      } catch {
                        del.disarm();
                        setSaveError(
                          "Couldn't delete this lead. Please try again.",
                        );
                      }
                    }}
                  >
                    {del.armed ? "Click again to delete" : "Delete lead"}
                  </Button>
                )}
                {dirty && (
                  <span className="text-caption-1-regular text-text-secondary">
                    Unsaved changes
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="small"
                  className={
                    discard.armed
                      ? "border-status-orange-text/40 bg-status-orange-background/35 text-status-orange-text hover:border-status-orange-text/60 hover:bg-status-orange-background/55"
                      : undefined
                  }
                  onClick={() => {
                    if (dirty && !discard.armed) return discard.arm();
                    close();
                  }}
                >
                  {discard.armed ? "Discard changes" : "Cancel"}
                </Button>
                <Button
                  variant="primary"
                  size="small"
                  disabled={saving || !dirty}
                  onClick={() => handleSave(close)}
                >
                  {saving ? "Updating…" : "Update lead"}
                </Button>
              </div>
            </div>
          </DrawerFooter>
        </>
      )}
    </Drawer>
  );
}
