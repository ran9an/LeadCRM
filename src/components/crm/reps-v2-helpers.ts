import type { FollowUpReminder, Lead, SalesRep } from "@/data/crm-data";

const IN_NUMBER = new Intl.NumberFormat("en-IN");

export function formatIN(value: number): string {
  return IN_NUMBER.format(Number.isFinite(value) ? value : 0);
}

export function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) ?? "SR").toUpperCase();
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export interface ComputedRepRow {
  rep: SalesRep;
  assigned: number;
  hotQualified: number;
  visitsScheduled: number;
  visitsDone: number;
  visitsText: string;
  booked: number;
  dueFollowUps: number;
  loadPct: number;
}

export interface ComputedRepsSummary {
  rows: ComputedRepRow[];
  workloadSorted: ComputedRepRow[];
  totalReps: number;
  activeCount: number;
  inactiveCount: number;
  roundRobinCount: number;
  unassignedCount: number;
  totalHotQualified: number;
  totalBooked: number;
  maxAssigned: number;
  footerProjectsText: string;
}

function summarizeProjectsAcrossReps(salesReps: SalesRep[]): string {
  if (salesReps.length === 0) return "No reps added yet";

  const normalizedSets = salesReps.map((rep) => {
    const cleaned = [...new Set(rep.assignedProjects.map((p) => p.trim()).filter(Boolean))].sort();
    return cleaned;
  });

  if (normalizedSets.every((s) => s.length === 0)) {
    return "No projects assigned";
  }

  const signature = (arr: string[]) => arr.join("||");
  const firstSig = signature(normalizedSets[0]);
  const allIdentical = normalizedSets.every((s) => signature(s) === firstSig);

  if (allIdentical) {
    const list = normalizedSets[0];
    if (list.length === 1) return `Each rep is assigned to ${list[0]}`;
    if (list.length === 2) return `Each rep is assigned to ${list[0]} and ${list[1]}`;
    return `Each rep is assigned to ${list.slice(0, -1).join(", ")}, and ${list[list.length - 1]}`;
  }

  return "Assigned to multiple projects";
}

export function computeRepsSummary(
  salesReps: SalesRep[],
  leads: Lead[],
  reminders: FollowUpReminder[],
): ComputedRepsSummary {
  const activeRepIds = new Set(salesReps.filter((r) => r.isActive).map((r) => r.id));

  const leadsByRep = new Map<string, Lead[]>();
  let unassignedCount = 0;

  for (const lead of leads) {
    if (!activeRepIds.has(lead.assignedTo)) {
      unassignedCount++;
    }
    const list = leadsByRep.get(lead.assignedTo);
    if (list) {
      list.push(lead);
    } else {
      leadsByRep.set(lead.assignedTo, [lead]);
    }
  }

  const dueByRep = new Map<string, number>();
  for (const r of reminders) {
    if (!r.completed && (r.dueLabel === "Overdue" || r.dueLabel === "Today")) {
      dueByRep.set(r.assignedTo, (dueByRep.get(r.assignedTo) ?? 0) + 1);
    }
  }

  let maxAssigned = 0;
  let totalHotQualified = 0;
  let totalBooked = 0;

  const baseRows = salesReps.map((rep) => {
    const repLeads = leadsByRep.get(rep.id) ?? [];
    let hotQualified = 0;
    let visitsScheduled = 0;
    let visitsDone = 0;
    let booked = 0;

    for (const lead of repLeads) {
      if (lead.stage === "Qualified" || lead.qualification === "Hot") hotQualified++;
      if (lead.siteVisit.status === "Scheduled" || lead.siteVisit.status === "Rescheduled") {
        visitsScheduled++;
      }
      if (lead.siteVisit.status === "Completed") visitsDone++;
      if (lead.stage === "Booked") booked++;
    }

    const assigned = repLeads.length;
    if (assigned > maxAssigned) maxAssigned = assigned;
    totalHotQualified += hotQualified;
    totalBooked += booked;

    return {
      rep,
      assigned,
      hotQualified,
      visitsScheduled,
      visitsDone,
      visitsText: `${visitsScheduled}/${visitsDone}`,
      booked,
      dueFollowUps: dueByRep.get(rep.id) ?? 0,
      loadPct: 0,
    };
  });

  const rows: ComputedRepRow[] = baseRows.map((row) => ({
    ...row,
    loadPct: maxAssigned > 0 ? (row.assigned / maxAssigned) * 100 : 0,
  }));

  const workloadSorted = [...rows].sort((a, b) => b.assigned - a.assigned || a.rep.name.localeCompare(b.rep.name));
  const activeCount = activeRepIds.size;
  const inactiveCount = salesReps.length - activeCount;
  const roundRobinCount = salesReps.filter(
    (r) => r.isActive && r.roundRobinEnabled,
  ).length;

  return {
    rows,
    workloadSorted,
    totalReps: salesReps.length,
    activeCount,
    inactiveCount,
    roundRobinCount,
    unassignedCount,
    totalHotQualified,
    totalBooked,
    maxAssigned,
    footerProjectsText: summarizeProjectsAcrossReps(salesReps),
  };
}
