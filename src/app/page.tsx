"use client";

import { useEffect, useMemo, useState } from "react";
import {
  RiAddLine,
  RiBuilding2Line,
  RiCalendarCheckLine,
  RiFilter3Line,
  RiHomeLine,
  RiKanbanView2,
  RiLinksLine,
  RiMapPinLine,
  RiMenuLine,
  RiPhoneLine,
  RiTeamLine,
  RiUpload2Line,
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
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { ActivityFeedCard } from "@/components/crm/activity-feed-card";
import { AdminRepsPanel } from "@/components/crm/admin-reps-panel";
import { LeadDateFilterBar } from "@/components/crm/date-filter-bar";
import { LeadDetailDrawer } from "@/components/crm/lead-detail-drawer";
import { LeadImportModal } from "@/components/crm/lead-import-modal";
import { LeadSearchBar } from "@/components/crm/lead-search-bar";
import { LeadSourcesPanel } from "@/components/crm/lead-sources-panel";
import { LeadsTableCard } from "@/components/crm/leads-table-card";
import { NewLeadModal } from "@/components/crm/new-lead-modal";
import { PipelineBoardView } from "@/components/crm/pipeline-board-view";
import { PipelineSummaryCard } from "@/components/crm/pipeline-summary-card";
import { ProfileSettingsModal } from "@/components/crm/profile-settings-modal";
import { ProjectsPanel } from "@/components/crm/projects-panel";
import { SalesRepSidebar } from "@/components/crm/sales-rep-sidebar";
import { SalesRepSignIn } from "@/components/crm/sales-rep-sign-in";
import {
  buildMonthlyTrends,
  filterLeadsByDateRange,
  resolveDatePresetBounds,
  type DateBounds,
  type Lead,
  type LeadDateField,
  type LeadDatePreset,
  type LeadStage,
} from "@/data/crm-data";
import { useCrmRealtime } from "@/hooks/use-crm-realtime";

type CrmSection =
  | "overview"
  | "leads"
  | "pipeline"
  | "projects"
  | "reps"
  | "sources"
  | "activities";

const SECTION_META: Record<CrmSection, { title: string; subtitle: string }> = {
  overview: {
    title: "Sales Operations Overview",
    subtitle: "Track pipeline velocity, rep performance, scheduled visits, and priority follow-ups.",
  },
  leads: {
    title: "Leads Directory",
    subtitle: "Search, filter, assign, qualify, and follow up on incoming plot inquiries.",
  },
  pipeline: {
    title: "Stage Pipeline Board",
    subtitle: "Review lead distribution across stages and advance prospects through closing.",
  },
  projects: {
    title: "Plot Projects",
    subtitle: "Manage inventory, per-sq-ft pricing, RERA numbers, brochures, and layout plans.",
  },
  reps: {
    title: "Sales Representatives",
    subtitle: "Control rep active status, login details, project assignments, and pipeline load.",
  },
  sources: {
    title: "Lead Sources & Webhooks",
    subtitle: "Inspect live integrations and webhook payloads from portals, website, and ads.",
  },
  activities: {
    title: "Follow-up Reminders",
    subtitle: "Prioritize overdue calls, callbacks, WhatsApp touches, and upcoming site visits.",
  },
};

export default function SalesRepCrmPage() {
  const {
    authReady,
    loadingData,
    liveStatus,
    currentUser,
    salesReps,
    projects,
    leads,
    reminders,
    activities,
    webhookEvents,
    webhookAutoAssign,
    signIn,
    signOut,
    saveLead,
    changeStage,
    assignRep,
    createLead,
    importLeads,
    deleteLead,
    createReminder,
    toggleReminder,
    refreshWebhookEvents,
    toggleWebhookAutoAssign,
    fetchLeadActivities,
    uploadProjectAsset,
    addProject,
    updateProject,
    deleteProject,
    addSalesRep,
    removeSalesRep,
    toggleSalesRepActive,
    updateSalesRep,
    resetSalesRepPassword,
    uploadProfileAvatar,
    updateMyProfile,
    changeMyPassword,
  } = useCrmRealtime();

  const [activeSection, setActiveSection] = useState<CrmSection>("overview");
  const [stageFilter, setStageFilter] = useState<"All" | LeadStage>("All");
  const [repFilter, setRepFilter] = useState<string>("All");
  const [datePreset, setDatePreset] = useState<LeadDatePreset>("all");
  const [customDateRange, setCustomDateRange] = useState<DateBounds | null>(null);
  const [dateField, setDateField] = useState<LeadDateField>("created");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [urlHydrated, setUrlHydrated] = useState(false);
  const [currentYear, setCurrentYear] = useState(2026);
  const [todayDate, setTodayDate] = useState<Date | null>(null);

  const isAdmin = currentUser?.role === "Admin";

  useEffect(() => {
    const now = new Date();
    setCurrentYear(now.getFullYear());
    setTodayDate(now);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlStage = params.get("stage");
    const urlRep = params.get("rep");
    const urlPreset = params.get("preset");
    const urlFrom = params.get("from");
    const urlTo = params.get("to");
    const urlDateField = params.get("dateField");
    if (
      urlStage &&
      [
        "New",
        "Contacted",
        "Qualified",
        "Visit Scheduled",
        "Visit Done",
        "Booked",
        "Not Interested",
      ].includes(urlStage)
    ) {
      setStageFilter(urlStage as LeadStage);
    }
    if (urlRep) {
      setRepFilter(urlRep);
    }
    if (
      urlPreset &&
      [
        "all",
        "today",
        "yesterday",
        "7d",
        "30d",
        "this_month",
        "last_month",
        "custom",
      ].includes(urlPreset)
    ) {
      setDatePreset(urlPreset as LeadDatePreset);
    }
    if (
      urlFrom &&
      urlTo &&
      /^\d{4}-\d{2}-\d{2}$/.test(urlFrom) &&
      /^\d{4}-\d{2}-\d{2}$/.test(urlTo)
    ) {
      setCustomDateRange({ startDate: urlFrom, endDate: urlTo });
      if (!urlPreset) setDatePreset("custom");
    }
    if (urlDateField === "visit" || urlDateField === "created") {
      setDateField(urlDateField);
    }
    setUrlHydrated(true);

    const syncFromHash = () => {
      const hash = window.location.hash.replace("#", "") as CrmSection;
      if (
        [
          "overview",
          "leads",
          "pipeline",
          "projects",
          "reps",
          "sources",
          "activities",
        ].includes(hash)
      ) {
        setActiveSection(hash);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  useEffect(() => {
    if (!urlHydrated) return;
    const url = new URL(window.location.href);
    if (stageFilter === "All") {
      url.searchParams.delete("stage");
    } else {
      url.searchParams.set("stage", stageFilter);
    }
    if (repFilter === "All") {
      url.searchParams.delete("rep");
    } else {
      url.searchParams.set("rep", repFilter);
    }
    if (datePreset === "all") {
      url.searchParams.delete("preset");
    } else {
      url.searchParams.set("preset", datePreset);
    }
    if (datePreset === "custom" && customDateRange) {
      url.searchParams.set("from", customDateRange.startDate);
      url.searchParams.set("to", customDateRange.endDate);
    } else {
      url.searchParams.delete("from");
      url.searchParams.delete("to");
    }
    if (dateField === "created") {
      url.searchParams.delete("dateField");
    } else {
      url.searchParams.set("dateField", dateField);
    }
    url.hash = activeSection;
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [activeSection, customDateRange, dateField, datePreset, repFilter, stageFilter, urlHydrated]);

  const activeSalesReps = useMemo(
    () => salesReps.filter((r) => r.isActive),
    [salesReps],
  );

  const visibleLeads = useMemo(() => {
    if (!currentUser) return [];
    return currentUser.role === "Admin"
      ? leads
      : leads.filter((l) => l.assignedTo === currentUser.id);
  }, [leads, currentUser]);

  const resolvedDateBounds = useMemo(
    () => resolveDatePresetBounds(datePreset, customDateRange, todayDate),
    [datePreset, customDateRange, todayDate],
  );

  const dateScopedLeads = useMemo(
    () => filterLeadsByDateRange(visibleLeads, resolvedDateBounds, dateField),
    [visibleLeads, resolvedDateBounds, dateField],
  );

  const resetDateFilter = () => {
    setDatePreset("all");
    setCustomDateRange(null);
    setDateField("created");
  };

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

  const { siteVisitsTrend, qualifiedLeadsTrend } = useMemo(
    () => buildMonthlyTrends(visibleLeads, currentYear),
    [visibleLeads, currentYear],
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
      base.push(
        {
          key: "reps",
          label: "Sales Reps",
          icon: RiTeamLine,
          href: "#reps",
          badge: activeSalesReps.length,
        },
        {
          key: "sources",
          label: "Lead Sources",
          icon: RiLinksLine,
          href: "#sources",
        },
      );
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
    const activeLeads = dateScopedLeads.filter((l) => l.stage !== "Not Interested");
    const newLeadsCount = dateScopedLeads.filter((l) => l.stage === "New").length;
    const visitsScheduled = dateScopedLeads.filter(
      (l) => l.siteVisit.status === "Scheduled" || l.siteVisit.status === "Rescheduled",
    ).length;
    const visitsDone = dateScopedLeads.filter(
      (l) => l.siteVisit.status === "Completed" || l.stage === "Visit Done",
    ).length;
    const bookedCount = dateScopedLeads.filter((l) => l.stage === "Booked").length;

    return [
      {
        icon: RiUserSearchLine,
        label: isAdmin ? "Total Pipeline Leads" : "My Assigned Leads",
        value: String(activeLeads.length),
        delta: `${newLeadsCount} new`,
        deltaColor: newLeadsCount > 0 ? "lime" : "neutral",
        tone: "blue",
        caption: isAdmin ? `Across ${activeSalesReps.length} reps` : "Active in your pipeline",
        hint: isAdmin
          ? "Total active leads across all sales representatives and unassigned queue."
          : "Total active leads assigned specifically to you.",
        onClick: () => {
          setStageFilter("All");
          setRepFilter("All");
          setActiveSection("leads");
          window.location.hash = "leads";
        },
      },
      {
        icon: RiPhoneLine,
        label: "Follow-ups Due",
        value: String(dueCount),
        delta: dueCount > 0 ? "Action due" : "On track",
        deltaColor: dueCount > 0 ? "rose" : "lime",
        tone: "orange",
        caption: "Today & overdue",
        hint: "Calls, callbacks, and WhatsApp follow-ups due today or overdue.",
        onClick: () => {
          setActiveSection("activities");
          window.location.hash = "activities";
        },
      },
      {
        icon: RiMapPinLine,
        label: "Site Visits Scheduled",
        value: String(visitsScheduled),
        delta: visitsScheduled > 0 ? "Upcoming" : "None yet",
        deltaColor: visitsScheduled > 0 ? "lime" : "neutral",
        tone: "purple",
        caption: "Confirmed visits",
        hint: isAdmin
          ? "Upcoming prospect site visits across all reps."
          : "Upcoming prospect site visits confirmed for your assigned leads.",
        onClick: () => {
          setStageFilter("Visit Scheduled");
          setRepFilter("All");
          setActiveSection("leads");
          window.location.hash = "leads";
        },
      },
      {
        icon: RiWalkLine,
        label: "Site Visits Done",
        value: String(visitsDone),
        delta: `${bookedCount} booked`,
        deltaColor: bookedCount > 0 ? "lime" : "neutral",
        tone: "emerald",
        caption: "Completed visits",
        hint: isAdmin
          ? "Prospects who completed a physical site visit across all projects."
          : "Assigned prospects who completed a physical site visit.",
        onClick: () => {
          setStageFilter("Visit Done");
          setRepFilter("All");
          setActiveSection("leads");
          window.location.hash = "leads";
        },
      },
    ];
  }, [dateScopedLeads, dueCount, isAdmin, activeSalesReps.length]);

  const handleOpenLead = (lead: Lead) => {
    setSelectedLeadId(lead.id);
    setDrawerOpen(true);
    void fetchLeadActivities(lead.id);
  };

  const handleOpenLeadById = (leadId: string) => {
    const found = visibleLeads.find((l) => l.id === leadId);
    if (found) handleOpenLead(found);
  };

  const handleSignOut = async () => {
    await signOut();
    setActiveSection("overview");
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "#overview");
    }
  };

  const handleRemoveRep = async (repId: string) => {
    await removeSalesRep(repId);
    if (repFilter === repId) setRepFilter("All");
  };

  const projectNames = useMemo(() => projects.map((p) => p.name), [projects]);

  if (!authReady) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading workspace"
        className="flex min-h-screen w-full gap-4 bg-background-full p-3 sm:p-4"
      >
        <div className="hidden w-64 shrink-0 rounded-3xl border border-separator-border bg-background-secondary-default p-4 lg:flex lg:flex-col lg:gap-4">
          <Skeleton className="h-10 w-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
          <Skeleton className="mt-auto h-16 w-full" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <Skeleton className="h-14 w-full rounded-2xl" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-28 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <SalesRepSignIn
        onSignIn={async (email, password) => {
          await signIn(email, password);
          setStageFilter("All");
          setRepFilter("All");
          setActiveSection("overview");
          if (typeof window !== "undefined") {
            window.history.replaceState(null, "", "#overview");
          }
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen w-full gap-4 bg-background-full p-3 sm:p-4">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-xl focus:border focus:border-border-focus-ring focus:bg-background-primary-default focus:px-3.5 focus:py-2 focus:text-body-medium focus:text-text-primary focus:shadow-sm"
      >
        Skip to main content
      </a>

      {/* Desktop floating sidebar */}
      <div className="hidden shrink-0 lg:sticky lg:top-4 lg:block lg:h-[calc(100vh-32px)]">
        <SalesRepSidebar
          items={navItems}
          selected={activeSection}
          rep={currentUser}
          onSignOut={handleSignOut}
          onOpenProfile={() => setProfileOpen(true)}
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
              onSignOut={handleSignOut}
              onOpenProfile={() => setProfileOpen(true)}
            />
          </div>
        )}
      </Drawer>

      {/* Main content */}
      <main id="main-content" tabIndex={-1} className="flex min-w-0 flex-1 flex-col gap-5 outline-none">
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
                ? "Live"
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
                Clear stage: {stageFilter}
              </Button>
            )}
            {isAdmin && (
              <Button
                variant="secondary"
                size="small"
                leadingIcon={RiUpload2Line}
                onClick={() => setImportOpen(true)}
              >
                Import Sheet / CSV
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

        {/* Page Context Title Strip */}
        <div className="flex flex-wrap items-end justify-between gap-2 px-1">
          <div className="flex flex-col gap-0.5">
            <h1 className="text-title-2-semibold text-balance text-text-primary">
              {SECTION_META[activeSection].title}
            </h1>
            <p className="text-body-regular text-pretty text-text-tertiary">
              {SECTION_META[activeSection].subtitle}
            </p>
          </div>
        </div>

        {/* Initial Workspace Data Skeleton */}
        {loadingData && visibleLeads.length === 0 ? (
          <div aria-busy="true" aria-label="Loading CRM data" className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Skeleton className="h-28 w-full rounded-2xl" />
              <Skeleton className="h-28 w-full rounded-2xl" />
              <Skeleton className="h-28 w-full rounded-2xl" />
              <Skeleton className="h-28 w-full rounded-2xl" />
            </div>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <Skeleton className="h-64 w-full rounded-2xl" />
              <Skeleton className="h-64 w-full rounded-2xl" />
            </div>
            <Skeleton className="h-96 w-full rounded-2xl" />
          </div>
        ) : (
          <>
            {/* Date Filter & KPI Row — shown only where leads are in focus */}
            {(activeSection === "overview" ||
              activeSection === "leads" ||
              activeSection === "pipeline") && (
              <>
                <LeadDateFilterBar
                  preset={datePreset}
                  customRange={customDateRange}
                  resolvedBounds={resolvedDateBounds}
                  dateField={dateField}
                  filteredCount={dateScopedLeads.length}
                  totalCount={visibleLeads.length}
                  onPresetChange={setDatePreset}
                  onCustomRangeChange={setCustomDateRange}
                  onDateFieldChange={setDateField}
                  onReset={resetDateFilter}
                />
                <StatCards variant="footer" stats={kpiStats} />
              </>
            )}

            {/* Section-specific views */}
            {activeSection === "overview" && (
              <>
                {isAdmin && (
                  <AdminRepsPanel
                    compact
                    salesReps={salesReps}
                    leads={dateScopedLeads}
                    reminders={reminders}
                    projectNames={projectNames}
                    onAddRep={addSalesRep}
                    onUpdateRep={updateSalesRep}
                    onToggleRepActive={toggleSalesRepActive}
                    onResetRepPassword={resetSalesRepPassword}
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
                    data={siteVisitsTrend}
                  />
                  <OrdersChartCard
                    title="Qualified Leads"
                    data={qualifiedLeadsTrend}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  <PipelineSummaryCard
                    leads={dateScopedLeads}
                    onSelectStage={(stage) => {
                      setStageFilter(stage);
                      requestAnimationFrame(() => {
                        document
                          .getElementById("overview-leads-table")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" });
                      });
                    }}
                  />
                  <ActivityFeedCard
                    reminders={visibleReminders}
                    onSelectLeadId={handleOpenLeadById}
                    onToggleComplete={toggleReminder}
                  />
                </div>

                <div id="overview-leads-table">
                  <LeadsTableCard
                    leads={dateScopedLeads}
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
                </div>
              </>
            )}

        {activeSection === "leads" && (
          <LeadsTableCard
            leads={dateScopedLeads}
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
            leads={dateScopedLeads}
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
            onUpdateRep={updateSalesRep}
            onToggleRepActive={toggleSalesRepActive}
            onResetRepPassword={resetSalesRepPassword}
            onRemoveRep={handleRemoveRep}
            onViewRepLeads={(repId) => {
              setRepFilter(repId);
              setActiveSection("leads");
              window.location.hash = "leads";
            }}
          />
        )}

        {activeSection === "sources" && isAdmin && (
          <LeadSourcesPanel
            leads={leads}
            events={webhookEvents}
            autoAssignEnabled={webhookAutoAssign}
            onToggleAutoAssign={toggleWebhookAutoAssign}
            onRefresh={refreshWebhookEvents}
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
          </>
        )}
      </main>

      {/* Lead Call, Qualification & Site Visit Drawer */}
      <LeadDetailDrawer
        lead={selectedLead}
        isOpen={drawerOpen}
        onOpenChange={setDrawerOpen}
        onSave={saveLead}
        onCreateReminder={createReminder}
        onDelete={isAdmin ? deleteLead : undefined}
        salesReps={isAdmin ? salesReps : undefined}
        projectNames={projectNames}
        activities={selectedLeadActivities}
      />

      {/* Walk-in / Referral Lead Modal */}
      <NewLeadModal
        isOpen={newLeadOpen}
        onOpenChange={setNewLeadOpen}
        onCreate={createLead}
        assignedToId={isAdmin ? "unassigned" : currentUser.id}
        salesReps={isAdmin ? salesReps : undefined}
        projectNames={projectNames}
      />

      {/* Google Sheets / CSV Bulk Import Modal (Admin Only) */}
      {isAdmin && (
        <LeadImportModal
          isOpen={importOpen}
          onOpenChange={setImportOpen}
          existingLeads={leads}
          salesReps={activeSalesReps}
          projectNames={projectNames}
          onImport={importLeads}
        />
      )}

      {/* Profile & Security Modal (Admin & Sales Rep) */}
      <ProfileSettingsModal
        isOpen={profileOpen}
        onOpenChange={setProfileOpen}
        user={currentUser}
        onUploadAvatar={uploadProfileAvatar}
        onSaveProfile={updateMyProfile}
        onChangePassword={changeMyPassword}
      />
    </div>
  );
}
