"use client";

import { useEffect, useMemo, useState } from "react";
import {
  RiAddLine,
  RiCalendarCheckLine,
  RiFilter3Line,
  RiHomeLine,
  RiKanbanView2,
  RiLogoutBoxRLine,
  RiMapPinLine,
  RiMenuLine,
  RiPhoneLine,
  RiUserSearchLine,
  RiWalkLine,
} from "@remixicon/react";
import type { DashboardNavItem } from "@/components/application/dashboard/dashboard-sidebar";
import { OrdersChartCard } from "@/components/application/dashboard/orders-chart-card";
import { RevenueChartCard } from "@/components/application/dashboard/revenue-chart-card";
import { StatCards, type Stat } from "@/components/application/dashboard/stat-cards";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { IconButton } from "@/components/base/buttons/icon-button";
import { Drawer } from "@/components/base/drawer/drawer";
import { toast } from "@/components/base/toast/toast";
import { ActivityFeedCard } from "@/components/crm/activity-feed-card";
import { LeadDetailDrawer } from "@/components/crm/lead-detail-drawer";
import { LeadsTableCard } from "@/components/crm/leads-table-card";
import { NewLeadModal } from "@/components/crm/new-lead-modal";
import { PipelineBoardView } from "@/components/crm/pipeline-board-view";
import { PipelineSummaryCard } from "@/components/crm/pipeline-summary-card";
import { SalesRepSidebar } from "@/components/crm/sales-rep-sidebar";
import { SalesRepSignIn } from "@/components/crm/sales-rep-sign-in";
import {
  INITIAL_LEADS,
  INITIAL_REMINDERS,
  QUALIFIED_LEADS_TREND_DATA,
  SALES_REPS,
  SITE_VISITS_TREND_DATA,
  type FollowUpReminder,
  type Lead,
  type LeadStage,
  type SalesRep,
} from "@/data/crm-data";

type CrmSection = "overview" | "leads" | "pipeline" | "activities";
const STORAGE_KEY = "aloka-sales-rep-id";

export default function SalesRepCrmPage() {
  const [currentRep, setCurrentRep] = useState<SalesRep | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [reminders, setReminders] = useState<FollowUpReminder[]>(INITIAL_REMINDERS);
  const [activeSection, setActiveSection] = useState<CrmSection>("overview");
  const [stageFilter, setStageFilter] = useState<"All" | LeadStage>("All");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const savedId = window.localStorage.getItem(STORAGE_KEY);
    if (savedId) {
      const found = SALES_REPS.find((r) => r.id === savedId) ?? null;
      setCurrentRep(found);
    }
    setAuthReady(true);
  }, []);

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace("#", "") as CrmSection;
      if (["overview", "leads", "pipeline", "activities"].includes(hash)) {
        setActiveSection(hash);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  const assignedLeads = useMemo(
    () => (currentRep ? leads.filter((l) => l.assignedTo === currentRep.id) : []),
    [leads, currentRep],
  );

  const assignedReminders = useMemo(
    () => (currentRep ? reminders.filter((r) => r.assignedTo === currentRep.id) : []),
    [reminders, currentRep],
  );

  const dueCount = useMemo(
    () =>
      assignedReminders.filter(
        (r) => !r.completed && (r.dueLabel === "Overdue" || r.dueLabel === "Today"),
      ).length,
    [assignedReminders],
  );

  const navItems: DashboardNavItem[] = useMemo(
    () => [
      { key: "overview", label: "Overview", icon: RiHomeLine, href: "#overview" },
      {
        key: "leads",
        label: "My Leads",
        icon: RiUserSearchLine,
        href: "#leads",
        badge: assignedLeads.length,
      },
      { key: "pipeline", label: "Lead Pipeline", icon: RiKanbanView2, href: "#pipeline" },
      {
        key: "activities",
        label: "Follow-ups",
        icon: RiCalendarCheckLine,
        href: "#activities",
        badge: dueCount,
      },
    ],
    [assignedLeads.length, dueCount],
  );

  const kpiStats: Stat[] = useMemo(() => {
    const activeLeads = assignedLeads.filter((l) => l.stage !== "Not Interested");
    const visitsScheduled = assignedLeads.filter(
      (l) => l.siteVisit.status === "Scheduled" || l.siteVisit.status === "Rescheduled",
    ).length;
    const visitsDone = assignedLeads.filter((l) => l.siteVisit.status === "Completed").length;

    return [
      {
        icon: RiUserSearchLine,
        label: "My Assigned Leads",
        value: String(activeLeads.length),
        delta: "14%",
        deltaColor: "lime",
        tone: "blue",
        caption: "Active in your pipeline",
        hint: "Total active leads assigned specifically to you across Meta, Google, Housing.com, Magicbricks, and Website.",
      },
      {
        icon: RiPhoneLine,
        label: "Follow-ups Due",
        value: String(dueCount),
        delta: dueCount > 3 ? "Urgent" : "On track",
        deltaColor: dueCount > 3 ? "rose" : "lime",
        tone: "orange",
        caption: "Today & overdue",
        hint: "Calls, callbacks, and WhatsApp follow-ups due today or overdue.",
      },
      {
        icon: RiMapPinLine,
        label: "Site Visits Scheduled",
        value: String(visitsScheduled),
        delta: "25%",
        deltaColor: "lime",
        tone: "purple",
        caption: "This week",
        hint: "Upcoming prospect site visits confirmed for your assigned leads.",
      },
      {
        icon: RiWalkLine,
        label: "Site Visits Done",
        value: String(visitsDone),
        delta: "18%",
        deltaColor: "lime",
        tone: "emerald",
        caption: "Completed",
        hint: "Assigned prospects who completed a physical site visit.",
      },
    ];
  }, [assignedLeads, dueCount]);

  const handleSignIn = (rep: SalesRep) => {
    setCurrentRep(rep);
    setStageFilter("All");
    setActiveSection("overview");
    window.localStorage.setItem(STORAGE_KEY, rep.id);
    toast.success(`Welcome, ${rep.name}`, {
      description: `Signed in as ${rep.email}. Showing your assigned leads.`,
    });
  };

  const handleSignOut = () => {
    setCurrentRep(null);
    setSelectedLead(null);
    setDrawerOpen(false);
    setNewLeadOpen(false);
    setMobileNavOpen(false);
    window.localStorage.removeItem(STORAGE_KEY);
    toast.success("Signed out", {
      description: "You have been signed out of the Sales Rep CRM.",
    });
  };

  const handleOpenLead = (lead: Lead) => {
    setSelectedLead(lead);
    setDrawerOpen(true);
  };

  const handleOpenLeadById = (leadId: string) => {
    const found = assignedLeads.find((l) => l.id === leadId);
    if (found) handleOpenLead(found);
  };

  const handleSaveLead = (updated: Lead) => {
    setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    toast.success("Synced to Admin", {
      description: `${updated.name} updated to ${updated.stage} (${updated.qualification}).`,
    });
  };

  const handleChangeStage = (leadId: string, nextStage: LeadStage) => {
    const target = leads.find((l) => l.id === leadId);
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              stage: nextStage,
              lastContact: "Just now",
              siteVisit:
                nextStage === "Visit Scheduled" && l.siteVisit.status === "None"
                  ? { status: "Scheduled", date: "Dec 8, 2026", time: "11:00 AM", project: l.project }
                  : nextStage === "Visit Done"
                    ? { ...l.siteVisit, status: "Completed" }
                    : l.siteVisit,
            }
          : l,
      ),
    );
    if (target) {
      toast.success("Status updated for Admin", {
        description: `${target.name} moved to ${nextStage}.`,
      });
    }
  };

  const handleCreateLead = (newLead: Lead) => {
    setLeads((prev) => [newLead, ...prev]);
    toast.success("Lead added", {
      description: `${newLead.name} (${newLead.project}) added to your list.`,
    });
  };

  const handleToggleReminder = (reminderId: string) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === reminderId ? { ...r, completed: !r.completed } : r)),
    );
    toast.success("Reminder updated");
  };

  const sectionTitle: Record<CrmSection, { title: string; subtitle: string }> = {
    overview: {
      title: "Sales Rep CRM — Plot & Land Projects",
      subtitle: "Call assigned leads, qualify plot preferences, schedule site visits, and sync updates to Admin.",
    },
    leads: {
      title: "My Assigned Leads",
      subtitle: "Leads assigned by Manager from Meta, Google, Housing.com, Magicbricks, 99acres & Website.",
    },
    pipeline: {
      title: "Lead & Site Visit Pipeline",
      subtitle: "Track lead counts across stages from New inquiry to Site Visit Done & Booked.",
    },
    activities: {
      title: "Follow-up Reminders",
      subtitle: "Overdue callbacks, today's qualification calls, and upcoming site visits.",
    },
  };

  if (!authReady) {
    return <div className="min-h-screen w-full bg-background-full" />;
  }

  if (!currentRep) {
    return <SalesRepSignIn onSignIn={handleSignIn} />;
  }

  return (
    <div className="flex min-h-screen w-full gap-4 bg-background-full p-3 sm:p-4">
      {/* Desktop floating sidebar (Sales Rep scoped) */}
      <div className="hidden shrink-0 lg:sticky lg:top-4 lg:block lg:h-[calc(100vh-32px)]">
        <SalesRepSidebar
          items={navItems}
          selected={activeSection}
          rep={currentRep}
          onSignOut={handleSignOut}
        />
      </div>

      {/* Mobile navigation drawer */}
      <Drawer
        isOpen={mobileNavOpen}
        onOpenChange={setMobileNavOpen}
        placement="start"
        size="sm"
        aria-label="CRM navigation"
      >
        {({ close }) => (
          <div className="h-full p-2">
            <SalesRepSidebar
              mobile
              onClose={close}
              items={navItems}
              selected={activeSection}
              rep={currentRep}
              onSignOut={handleSignOut}
            />
          </div>
        )}
      </Drawer>

      {/* Main content */}
      <main className="flex min-w-0 flex-1 flex-col gap-5">
        {/* Top bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-separator-border bg-background-secondary-default px-4 py-3 shadow-xs">
          <div className="flex items-center gap-3">
            <IconButton
              icon={RiMenuLine}
              size="small"
              className="lg:hidden"
              aria-label="Open navigation menu"
              onClick={() => setMobileNavOpen(true)}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-title-3-semibold text-text-primary">
                  {sectionTitle[activeSection].title}
                </h1>
                <Chip variant="subtle" color="blue">
                  {currentRep.name} · {currentRep.email}
                </Chip>
              </div>
              <p className="text-caption-1-regular text-text-tertiary">
                {sectionTitle[activeSection].subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {stageFilter !== "All" && (
              <Button
                variant="secondary"
                size="small"
                leadingIcon={RiFilter3Line}
                onClick={() => setStageFilter("All")}
              >
                Stage: {stageFilter} ×
              </Button>
            )}
            <Button
              variant="primary"
              size="small"
              leadingIcon={RiAddLine}
              onClick={() => setNewLeadOpen(true)}
            >
              Log Walk-in / Referral
            </Button>
            <Button
              variant="secondary"
              size="small"
              leadingIcon={RiLogoutBoxRLine}
              onClick={handleSignOut}
            >
              Sign Out
            </Button>
          </div>
        </header>

        {/* KPI Row (Counts & Site Visits only — no financial values) */}
        <StatCards variant="footer" stats={kpiStats} />

        {/* Section-specific views */}
        {activeSection === "overview" && (
          <>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <RevenueChartCard
                title="Site Visits Completed"
                prefix=""
                data={SITE_VISITS_TREND_DATA}
              />
              <OrdersChartCard
                title="Qualified Leads"
                data={QUALIFIED_LEADS_TREND_DATA}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <PipelineSummaryCard
                leads={assignedLeads}
                onSelectStage={(stage) => {
                  setStageFilter(stage);
                }}
              />
              <ActivityFeedCard
                reminders={assignedReminders}
                onSelectLeadId={handleOpenLeadById}
                onToggleComplete={handleToggleReminder}
              />
            </div>

            <LeadsTableCard
              leads={assignedLeads}
              stageFilter={stageFilter}
              onStageFilterChange={setStageFilter}
              onSelectLead={handleOpenLead}
              onChangeStage={handleChangeStage}
              onLogCall={handleOpenLead}
            />
          </>
        )}

        {activeSection === "leads" && (
          <LeadsTableCard
            leads={assignedLeads}
            stageFilter={stageFilter}
            onStageFilterChange={setStageFilter}
            onSelectLead={handleOpenLead}
            onChangeStage={handleChangeStage}
            onLogCall={handleOpenLead}
          />
        )}

        {activeSection === "pipeline" && (
          <PipelineBoardView
            leads={assignedLeads}
            onSelectLead={handleOpenLead}
            onAdvanceStage={handleChangeStage}
          />
        )}

        {activeSection === "activities" && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ActivityFeedCard
              reminders={assignedReminders}
              onSelectLeadId={handleOpenLeadById}
              onToggleComplete={handleToggleReminder}
            />
            <PipelineSummaryCard
              leads={assignedLeads}
              onSelectStage={(stage) => {
                setStageFilter(stage);
                setActiveSection("leads");
                window.location.hash = "leads";
              }}
            />
          </div>
        )}
      </main>

      {/* Lead Call, Qualification & Site Visit Drawer */}
      <LeadDetailDrawer
        lead={selectedLead}
        isOpen={drawerOpen}
        onOpenChange={setDrawerOpen}
        onSave={handleSaveLead}
      />

      {/* Walk-in / Referral Lead Modal */}
      <NewLeadModal
        isOpen={newLeadOpen}
        onOpenChange={setNewLeadOpen}
        onCreate={handleCreateLead}
        assignedToId={currentRep.id}
      />
    </div>
  );
}
