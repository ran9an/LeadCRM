"use client";

import { useEffect, useMemo, useState } from "react";
import {
  RiAddLine,
  RiBuilding2Line,
  RiCalendarCheckLine,
  RiFilter3Line,
  RiHomeLine,
  RiKanbanView2,
  RiMapPinLine,
  RiMenuLine,
  RiPhoneLine,
  RiTeamLine,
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
import { ActivityFeedCard } from "@/components/crm/activity-feed-card";
import { AdminRepsPanel } from "@/components/crm/admin-reps-panel";
import { LeadDetailDrawer } from "@/components/crm/lead-detail-drawer";
import { LeadSearchBar } from "@/components/crm/lead-search-bar";
import { LeadsTableCard } from "@/components/crm/leads-table-card";
import { NewLeadModal } from "@/components/crm/new-lead-modal";
import { PipelineBoardView } from "@/components/crm/pipeline-board-view";
import { PipelineSummaryCard } from "@/components/crm/pipeline-summary-card";
import { ProjectsPanel } from "@/components/crm/projects-panel";
import { SalesRepSidebar } from "@/components/crm/sales-rep-sidebar";
import { SalesRepSignIn } from "@/components/crm/sales-rep-sign-in";
import {
  QUALIFIED_LEADS_TREND_DATA,
  SITE_VISITS_TREND_DATA,
  type Lead,
  type LeadStage,
} from "@/data/crm-data";
import { useCrmRealtime } from "@/hooks/use-crm-realtime";

type CrmSection = "overview" | "leads" | "pipeline" | "projects" | "reps" | "activities";

export default function SalesRepCrmPage() {
  const {
    authReady,
    liveStatus,
    currentUser,
    salesReps,
    projects,
    leads,
    reminders,
    activities,
    signIn,
    signOut,
    saveLead,
    changeStage,
    assignRep,
    createLead,
    toggleReminder,
    uploadProjectAsset,
    addProject,
    updateProject,
    deleteProject,
    addSalesRep,
    removeSalesRep,
  } = useCrmRealtime();

  const [activeSection, setActiveSection] = useState<CrmSection>("overview");
  const [stageFilter, setStageFilter] = useState<"All" | LeadStage>("All");
  const [repFilter, setRepFilter] = useState<string>("All");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const isAdmin = currentUser?.role === "Admin";

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace("#", "") as CrmSection;
      if (["overview", "leads", "pipeline", "projects", "reps", "activities"].includes(hash)) {
        setActiveSection(hash);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  const visibleLeads = useMemo(() => {
    if (!currentUser) return [];
    return currentUser.role === "Admin"
      ? leads
      : leads.filter((l) => l.assignedTo === currentUser.id);
  }, [leads, currentUser]);

  const visibleReminders = useMemo(() => {
    if (!currentUser) return [];
    return currentUser.role === "Admin"
      ? reminders
      : reminders.filter((r) => r.assignedTo === currentUser.id);
  }, [reminders, currentUser]);

  const selectedLead = useMemo(
    () => visibleLeads.find((l) => l.id === selectedLeadId) ?? null,
    [visibleLeads, selectedLeadId],
  );

  const selectedLeadActivities = useMemo(
    () => (selectedLead ? activities.filter((a) => a.leadId === selectedLead.id) : []),
    [activities, selectedLead],
  );

  const dueCount = useMemo(
    () =>
      visibleReminders.filter(
        (r) => !r.completed && (r.dueLabel === "Overdue" || r.dueLabel === "Today"),
      ).length,
    [visibleReminders],
  );

  const navItems: DashboardNavItem[] = useMemo(() => {
    const base: DashboardNavItem[] = [
      { key: "overview", label: "Overview", icon: RiHomeLine, href: "#overview" },
      {
        key: "leads",
        label: isAdmin ? "All Leads" : "My Leads",
        icon: RiUserSearchLine,
        href: "#leads",
        badge: visibleLeads.length,
      },
      { key: "pipeline", label: "Lead Pipeline", icon: RiKanbanView2, href: "#pipeline" },
      {
        key: "projects",
        label: "Projects",
        icon: RiBuilding2Line,
        href: "#projects",
        badge: projects.length,
      },
    ];
    if (isAdmin) {
      base.push({
        key: "reps",
        label: "Sales Reps",
        icon: RiTeamLine,
        href: "#reps",
        badge: salesReps.length,
      });
    }
    base.push({
      key: "activities",
      label: "Follow-ups",
      icon: RiCalendarCheckLine,
      href: "#activities",
      badge: dueCount,
    });
    return base;
  }, [isAdmin, visibleLeads.length, projects.length, salesReps.length, dueCount]);

  const kpiStats: Stat[] = useMemo(() => {
    const activeLeads = visibleLeads.filter((l) => l.stage !== "Not Interested");
    const visitsScheduled = visibleLeads.filter(
      (l) => l.siteVisit.status === "Scheduled" || l.siteVisit.status === "Rescheduled",
    ).length;
    const visitsDone = visibleLeads.filter((l) => l.siteVisit.status === "Completed").length;

    return [
      {
        icon: RiUserSearchLine,
        label: isAdmin ? "Total Pipeline Leads" : "My Assigned Leads",
        value: String(activeLeads.length),
        delta: "14%",
        deltaColor: "lime",
        tone: "blue",
        caption: isAdmin ? `Across ${salesReps.length} reps` : "Active in your pipeline",
        hint: isAdmin
          ? "Total active leads across all sales representatives and unassigned queue."
          : "Total active leads assigned specifically to you across Meta, Google, Housing.com, Magicbricks, and Website.",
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
        hint: isAdmin
          ? "Upcoming prospect site visits across all reps."
          : "Upcoming prospect site visits confirmed for your assigned leads.",
      },
      {
        icon: RiWalkLine,
        label: "Site Visits Done",
        value: String(visitsDone),
        delta: "18%",
        deltaColor: "lime",
        tone: "emerald",
        caption: "Completed",
        hint: isAdmin
          ? "Prospects who completed a physical site visit across all projects."
          : "Assigned prospects who completed a physical site visit.",
      },
    ];
  }, [visibleLeads, dueCount, isAdmin, salesReps.length]);

  const handleOpenLead = (lead: Lead) => {
    setSelectedLeadId(lead.id);
    setDrawerOpen(true);
  };

  const handleOpenLeadById = (leadId: string) => {
    const found = visibleLeads.find((l) => l.id === leadId);
    if (found) handleOpenLead(found);
  };

  const handleRemoveRep = async (repId: string) => {
    await removeSalesRep(repId);
    if (repFilter === repId) setRepFilter("All");
  };

  const projectNames = useMemo(() => projects.map((p) => p.name), [projects]);

  if (!authReady) {
    return <div className="min-h-screen w-full bg-background-full" />;
  }

  if (!currentUser) {
    return (
      <SalesRepSignIn
        onSignIn={async (email, password) => {
          await signIn(email, password);
          setStageFilter("All");
          setRepFilter("All");
          setActiveSection("overview");
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen w-full gap-4 bg-background-full p-3 sm:p-4">
      {/* Desktop floating sidebar */}
      <div className="hidden shrink-0 lg:sticky lg:top-4 lg:block lg:h-[calc(100vh-32px)]">
        <SalesRepSidebar
          items={navItems}
          selected={activeSection}
          rep={currentUser}
          onSignOut={signOut}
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
              rep={currentUser}
              onSignOut={signOut}
            />
          </div>
        )}
      </Drawer>

      {/* Main content */}
      <main className="flex min-w-0 flex-1 flex-col gap-5">
        {/* Top bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-separator-border bg-background-secondary-default px-4 py-3 shadow-xs">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <IconButton
              icon={RiMenuLine}
              size="small"
              className="lg:hidden"
              aria-label="Open navigation menu"
              onClick={() => setMobileNavOpen(true)}
            />
            <LeadSearchBar leads={visibleLeads} onSelectLead={handleOpenLead} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Chip
              variant="subtle"
              color={
                liveStatus === "live"
                  ? "lime"
                  : liveStatus === "connecting"
                    ? "orange"
                    : "neutral"
              }
            >
              {liveStatus === "live"
                ? "● Live"
                : liveStatus === "connecting"
                  ? "Syncing…"
                  : "Offline"}
            </Chip>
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
              {isAdmin ? "Add & Assign Lead" : "Log Walk-in / Referral"}
            </Button>
          </div>
        </header>

        {/* KPI Row */}
        <StatCards variant="footer" stats={kpiStats} />

        {/* Section-specific views */}
        {activeSection === "overview" && (
          <>
            {isAdmin && (
              <AdminRepsPanel
                compact
                salesReps={salesReps}
                leads={leads}
                reminders={reminders}
                projectNames={projectNames}
                onAddRep={addSalesRep}
                onRemoveRep={handleRemoveRep}
                onViewRepLeads={(repId) => {
                  setRepFilter(repId);
                  setActiveSection("leads");
                  window.location.hash = "leads";
                }}
              />
            )}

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
                leads={visibleLeads}
                onSelectStage={(stage) => {
                  setStageFilter(stage);
                }}
              />
              <ActivityFeedCard
                reminders={visibleReminders}
                onSelectLeadId={handleOpenLeadById}
                onToggleComplete={toggleReminder}
              />
            </div>

            <LeadsTableCard
              leads={visibleLeads}
              stageFilter={stageFilter}
              onStageFilterChange={setStageFilter}
              onSelectLead={handleOpenLead}
              onChangeStage={changeStage}
              onLogCall={handleOpenLead}
              salesReps={isAdmin ? salesReps : undefined}
              repFilter={repFilter}
              onRepFilterChange={isAdmin ? setRepFilter : undefined}
              onAssignRep={isAdmin ? assignRep : undefined}
            />
          </>
        )}

        {activeSection === "leads" && (
          <LeadsTableCard
            leads={visibleLeads}
            stageFilter={stageFilter}
            onStageFilterChange={setStageFilter}
            onSelectLead={handleOpenLead}
            onChangeStage={changeStage}
            onLogCall={handleOpenLead}
            salesReps={isAdmin ? salesReps : undefined}
            repFilter={repFilter}
            onRepFilterChange={isAdmin ? setRepFilter : undefined}
            onAssignRep={isAdmin ? assignRep : undefined}
          />
        )}

        {activeSection === "pipeline" && (
          <PipelineBoardView
            leads={visibleLeads}
            onSelectLead={handleOpenLead}
            onAdvanceStage={changeStage}
          />
        )}

        {activeSection === "projects" && (
          <ProjectsPanel
            projects={projects}
            leads={visibleLeads}
            isAdmin={isAdmin}
            onAddProject={addProject}
            onUpdateProject={updateProject}
            onDeleteProject={deleteProject}
            onUploadAsset={uploadProjectAsset}
          />
        )}

        {activeSection === "reps" && isAdmin && (
          <AdminRepsPanel
            salesReps={salesReps}
            leads={leads}
            reminders={reminders}
            projectNames={projectNames}
            onAddRep={addSalesRep}
            onRemoveRep={handleRemoveRep}
            onViewRepLeads={(repId) => {
              setRepFilter(repId);
              setActiveSection("leads");
              window.location.hash = "leads";
            }}
          />
        )}

        {activeSection === "activities" && (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ActivityFeedCard
              reminders={visibleReminders}
              onSelectLeadId={handleOpenLeadById}
              onToggleComplete={toggleReminder}
            />
            <PipelineSummaryCard
              leads={visibleLeads}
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
        onSave={saveLead}
        salesReps={isAdmin ? salesReps : undefined}
        projectNames={projectNames}
        activities={selectedLeadActivities}
      />

      {/* Walk-in / Referral Lead Modal */}
      <NewLeadModal
        isOpen={newLeadOpen}
        onOpenChange={setNewLeadOpen}
        onCreate={createLead}
        assignedToId={isAdmin ? salesReps[0]?.id ?? "unassigned" : currentUser.id}
        salesReps={isAdmin ? salesReps : undefined}
        projectNames={projectNames}
      />
    </div>
  );
}
