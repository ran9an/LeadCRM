"use client";

import { useEffect, useMemo, useState } from "react";
import {
  RiAddLine,
  RiBuilding2Line,
  RiCalendarCheckLine,
  RiCloseLine,
  RiFilterOffLine,
  RiHomeLine,
  RiKanbanView2,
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
import { Button } from "@/components/base/buttons/button";
import { Drawer } from "@/components/base/drawer/drawer";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { ActivityFeedCard } from "@/components/crm/activity-feed-card";
import { AdminRepsPanel } from "@/components/crm/admin-reps-panel";
import { LeadDetailDrawer } from "@/components/crm/lead-detail-drawer";
import { LeadImportModal } from "@/components/crm/lead-import-modal";
import { LeadSearchBar } from "@/components/crm/lead-search-bar";
import { LeadsTableCard } from "@/components/crm/leads-table-card";
import { NewLeadModal } from "@/components/crm/new-lead-modal";
import { PipelineBoardView } from "@/components/crm/pipeline-board-view";
import { PipelineSummaryCard } from "@/components/crm/pipeline-summary-card";
import { ProjectsPanel } from "@/components/crm/projects-panel";
import { SalesRepSidebar } from "@/components/crm/sales-rep-sidebar";
import { SalesRepSignIn } from "@/components/crm/sales-rep-sign-in";
import {
  CRM_SETTINGS_TABS,
  CrmSettingsModal,
  type CrmSettingsTab,
} from "@/components/crm/settings/crm-settings-modal";
import { SourceLogo } from "@/components/crm/source-badge";
import { UnifiedFilterControl } from "@/components/crm/unified-filter-drawer";
import {
  buildMonthlyTrends,
  filterLeadsByDateRange,
  formatLeadDateShort,
  resolveDatePresetBounds,
  type DateBounds,
  type Lead,
  type LeadDateField,
  type LeadDatePreset,
  type LeadSource,
  type LeadStage,
  type QualificationStatus,
} from "@/data/crm-data";
import { useCrmRealtime } from "@/hooks/use-crm-realtime";

type CrmSection =
  | "overview"
  | "leads"
  | "pipeline"
  | "projects"
  | "reps"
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
  activities: {
    title: "Follow-up Reminders",
    subtitle: "Prioritize overdue calls, callbacks, WhatsApp touches, and upcoming site visits.",
  },
};

export default function SalesRepCrmPage() {
  const {
    authReady,
    loadingData,
    currentUser,
    salesReps,
    projects,
    leads,
    reminders,
    activities,
    webhookEvents,
    webhookAutoAssign,
    metaConfig,
    metaCapiConfig,
    metaCapiEvents,
    projectRoutingConfig,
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
    refreshLeads,
    toggleWebhookAutoAssign,
    saveMetaConfig,
    saveMetaCapiConfig,
    saveProjectRoutingConfig,
    reapplyProjectRouting,
    fetchLeadActivities,
    uploadProjectAsset,
    addProject,
    updateProject,
    deleteProject,
    addSalesRep,
    removeSalesRep,
    deleteSalesRep,
    toggleSalesRepActive,
    toggleSalesRepRoundRobin,
    updateSalesRep,
    resetSalesRepPassword,
    uploadProfileAvatar,
    updateMyProfile,
    changeMyPassword,
  } = useCrmRealtime();

  const [activeSection, setActiveSection] = useState<CrmSection>("overview");
  const [stageFilter, setStageFilter] = useState<"All" | LeadStage>("All");
  const [repFilter, setRepFilter] = useState<string>("All");
  const [sourceFilter, setSourceFilter] = useState<"All" | LeadSource>("All");
  const [qualFilter, setQualFilter] = useState<"All" | QualificationStatus>("All");
  const [projectFilter, setProjectFilter] = useState<string>("All");
  const [datePreset, setDatePreset] = useState<LeadDatePreset>("all");
  const [customDateRange, setCustomDateRange] = useState<DateBounds | null>(null);
  const [dateField, setDateField] = useState<LeadDateField>("created");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<CrmSettingsTab>("general");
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
    const urlSource = params.get("source");
    const urlQual = params.get("qual");
    const urlProject = params.get("project");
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
      urlSource &&
      [
        "Meta Ads",
        "Google Ads",
        "Housing.com",
        "Magicbricks",
        "99acres",
        "Website",
        "WhatsApp",
        "Referral",
      ].includes(urlSource)
    ) {
      setSourceFilter(urlSource as LeadSource);
    }
    if (urlQual && ["Hot", "Warm", "Cold", "Junk", "Pending"].includes(urlQual)) {
      setQualFilter(urlQual as QualificationStatus);
    }
    if (urlProject) {
      setProjectFilter(urlProject);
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
      const rawHash = window.location.hash.replace("#", "");
      if (rawHash === "sources") {
        setSettingsTab("connections");
        setSettingsOpen(true);
        setActiveSection("overview");
        return;
      }
      if (rawHash === "settings" || rawHash.startsWith("settings/")) {
        const subTab = rawHash.slice("settings/".length) as CrmSettingsTab;
        setSettingsTab(CRM_SETTINGS_TABS.includes(subTab) ? subTab : "general");
        setSettingsOpen(true);
        return;
      }
      const hash = rawHash as CrmSection;
      if (
        [
          "overview",
          "leads",
          "pipeline",
          "projects",
          "reps",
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
    if (sourceFilter === "All") {
      url.searchParams.delete("source");
    } else {
      url.searchParams.set("source", sourceFilter);
    }
    if (qualFilter === "All") {
      url.searchParams.delete("qual");
    } else {
      url.searchParams.set("qual", qualFilter);
    }
    if (projectFilter === "All") {
      url.searchParams.delete("project");
    } else {
      url.searchParams.set("project", projectFilter);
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
  }, [
    activeSection,
    customDateRange,
    dateField,
    datePreset,
    projectFilter,
    qualFilter,
    repFilter,
    sourceFilter,
    stageFilter,
    urlHydrated,
  ]);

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

  const filteredLeads = useMemo(() => {
    const dated = filterLeadsByDateRange(visibleLeads, resolvedDateBounds, dateField);
    return dated.filter((lead) => {
      if (isAdmin && repFilter !== "All") {
        if (repFilter === "unassigned" && lead.assignedTo && lead.assignedTo !== "unassigned") {
          return false;
        }
        if (repFilter !== "unassigned" && lead.assignedTo !== repFilter) {
          return false;
        }
      }
      if (sourceFilter !== "All" && lead.source !== sourceFilter) return false;
      if (qualFilter !== "All" && lead.qualification !== qualFilter) return false;
      if (projectFilter !== "All" && lead.project !== projectFilter) return false;
      return true;
    });
  }, [
    visibleLeads,
    resolvedDateBounds,
    dateField,
    isAdmin,
    repFilter,
    sourceFilter,
    qualFilter,
    projectFilter,
  ]);

  const activeFilterCount =
    (datePreset !== "all" || dateField !== "created" ? 1 : 0) +
    (isAdmin && repFilter !== "All" ? 1 : 0) +
    (sourceFilter !== "All" ? 1 : 0) +
    (qualFilter !== "All" ? 1 : 0) +
    (stageFilter !== "All" ? 1 : 0) +
    (projectFilter !== "All" ? 1 : 0);

  const resetAllFilters = () => {
    setDatePreset("all");
    setCustomDateRange(null);
    setDateField("created");
    setRepFilter("All");
    setSourceFilter("All");
    setQualFilter("All");
    setStageFilter("All");
    setProjectFilter("All");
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
      base.push({
        key: "reps",
        label: "Sales Reps",
        icon: RiTeamLine,
        href: "#reps",
        badge: activeSalesReps.length,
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
    const activeLeads = filteredLeads.filter((l) => l.stage !== "Not Interested");
    const newLeadsCount = filteredLeads.filter((l) => l.stage === "New").length;
    const visitsScheduled = filteredLeads.filter(
      (l) => l.siteVisit.status === "Scheduled" || l.siteVisit.status === "Rescheduled",
    ).length;
    const visitsDone = filteredLeads.filter(
      (l) => l.siteVisit.status === "Completed" || l.stage === "Visit Done",
    ).length;
    const bookedCount = filteredLeads.filter((l) => l.stage === "Booked").length;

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
  }, [filteredLeads, dueCount, isAdmin, activeSalesReps.length]);

  const handleOpenLead = (lead: Lead) => {
    setSelectedLeadId(lead.id);
    setDrawerOpen(true);
    void fetchLeadActivities(lead.id);
  };

  const handleOpenLeadById = (leadId: string) => {
    const found = visibleLeads.find((l) => l.id === leadId);
    if (found) handleOpenLead(found);
  };

  const openSettings = (tab: CrmSettingsTab = "general") => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  };

  const handleSignOut = async () => {
    setSettingsOpen(false);
    await signOut();
    resetAllFilters();
    setActiveSection("overview");
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "#overview");
    }
  };

  const handleRemoveRep = async (repId: string) => {
    await removeSalesRep(repId);
    if (repFilter === repId) setRepFilter("All");
  };

  const handleDeleteRep = async (repId: string, keepRepName: boolean) => {
    await deleteSalesRep(repId, keepRepName);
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
          resetAllFilters();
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
      <SalesRepSidebar
        items={navItems}
        selected={activeSection}
        rep={currentUser}
        onSignOut={handleSignOut}
        onOpenSettings={openSettings}
        onSelectSection={(key) => setActiveSection(key as CrmSection)}
        className="hidden lg:sticky lg:top-4 lg:flex lg:h-[calc(100vh-32px)]"
      />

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
              onOpenSettings={openSettings}
              onSelectSection={(key) => setActiveSection(key as CrmSection)}
            />
          </div>
        )}
      </Drawer>

      {/* Main content */}
      <main id="main-content" tabIndex={-1} className="flex min-w-0 flex-1 flex-col gap-5 outline-none">
        {/* Top bar */}
        <header className="flex flex-col gap-2.5 rounded-2xl border border-separator-border bg-background-secondary-default px-3 py-2.5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4 sm:py-3">
          <div className="flex w-full min-w-0 items-center gap-2.5 sm:flex-1 sm:gap-3">
            <Button
              variant="secondary"
              iconOnly
              leadingIcon={RiMenuLine}
              size="small"
              className="shrink-0 lg:hidden"
              aria-label="Open navigation menu"
              onClick={() => setMobileNavOpen(true)}
            />
            <LeadSearchBar leads={visibleLeads} onSelectLead={handleOpenLead} />
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0 sm:flex-nowrap">
            {(activeSection === "overview" ||
              activeSection === "leads" ||
              activeSection === "pipeline") && (
              <UnifiedFilterControl
                salesReps={isAdmin ? salesReps : undefined}
                projectNames={projectNames}
                repFilter={repFilter}
                sourceFilter={sourceFilter}
                qualFilter={qualFilter}
                stageFilter={stageFilter}
                projectFilter={projectFilter}
                datePreset={datePreset}
                customDateRange={customDateRange}
                resolvedDateBounds={resolvedDateBounds}
                dateField={dateField}
                filteredCount={
                  stageFilter === "All"
                    ? filteredLeads.length
                    : filteredLeads.filter((l) => l.stage === stageFilter).length
                }
                totalCount={visibleLeads.length}
                activeCount={activeFilterCount}
                onRepChange={setRepFilter}
                onSourceChange={setSourceFilter}
                onQualChange={setQualFilter}
                onStageChange={setStageFilter}
                onProjectChange={setProjectFilter}
                onDatePresetChange={setDatePreset}
                onCustomDateRangeChange={setCustomDateRange}
                onDateFieldChange={setDateField}
                onResetAll={resetAllFilters}
              />
            )}
            {isAdmin && (
              <Button
                variant="secondary"
                size="small"
                leadingIcon={RiUpload2Line}
                title="Import leads from Google Sheets or CSV"
                className="border-status-purple-text/25 bg-status-purple-background/30 text-status-purple-text hover:border-status-purple-text/45 hover:bg-status-purple-background/50"
                onClick={() => setImportOpen(true)}
              >
                Import
              </Button>
            )}
            <Button
              variant="primary"
              size="small"
              leadingIcon={RiAddLine}
              title={isAdmin ? "Add and assign lead" : "Log walk-in or referral lead"}
              className="ms-auto sm:ms-0"
              onClick={() => setNewLeadOpen(true)}
            >
              Add Lead
            </Button>
          </div>
        </header>

        {/* Page Context Title Strip (Sales Reps renders its own V2 header row with Add rep) */}
        {activeSection !== "reps" && (
        <div className="flex flex-wrap items-end justify-between gap-2 px-1">
          <div className="flex flex-col gap-0.5">
            <h1 className="text-title-2-semibold text-balance text-text-primary">
              {SECTION_META[activeSection].title}
            </h1>
            <p className="text-body-regular text-pretty text-text-tertiary">
              {SECTION_META[activeSection].subtitle}
            </p>
          </div>
          {activeFilterCount > 0 &&
            (activeSection === "overview" ||
              activeSection === "leads" ||
              activeSection === "pipeline") && (
              <div className="flex flex-wrap items-center gap-1.5">
                {(datePreset !== "all" || dateField !== "created") && (
                  <Button
                    variant="secondary"
                    size="small"
                    trailingIcon={RiCloseLine}
                    onClick={() => {
                      setDatePreset("all");
                      setCustomDateRange(null);
                      setDateField("created");
                    }}
                  >
                    {dateField === "visit" ? "Visit: " : "Date: "}
                    {resolvedDateBounds
                      ? resolvedDateBounds.startDate === resolvedDateBounds.endDate
                        ? formatLeadDateShort(resolvedDateBounds.startDate)
                        : `${formatLeadDateShort(resolvedDateBounds.startDate)} – ${formatLeadDateShort(resolvedDateBounds.endDate)}`
                      : "All"}
                  </Button>
                )}
                {isAdmin && repFilter !== "All" && (
                  <Button
                    variant="secondary"
                    size="small"
                    trailingIcon={RiCloseLine}
                    onClick={() => setRepFilter("All")}
                  >
                    Rep: {repFilter === "unassigned"
                      ? "Unassigned"
                      : salesReps.find((r) => r.id === repFilter)?.name ?? "Selected"}
                  </Button>
                )}
                {sourceFilter !== "All" && (
                  <Button
                    variant="secondary"
                    size="small"
                    trailingIcon={RiCloseLine}
                    onClick={() => setSourceFilter("All")}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <SourceLogo source={sourceFilter} size="xs" />
                      <span>Source: {sourceFilter}</span>
                    </span>
                  </Button>
                )}
                {qualFilter !== "All" && (
                  <Button
                    variant="secondary"
                    size="small"
                    trailingIcon={RiCloseLine}
                    onClick={() => setQualFilter("All")}
                  >
                    Qual: {qualFilter}
                  </Button>
                )}
                {stageFilter !== "All" && (
                  <Button
                    variant="secondary"
                    size="small"
                    trailingIcon={RiCloseLine}
                    onClick={() => setStageFilter("All")}
                  >
                    Stage: {stageFilter}
                  </Button>
                )}
                {projectFilter !== "All" && (
                  <Button
                    variant="secondary"
                    size="small"
                    trailingIcon={RiCloseLine}
                    onClick={() => setProjectFilter("All")}
                  >
                    Project: {projectFilter}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="small"
                  leadingIcon={RiFilterOffLine}
                  onClick={resetAllFilters}
                >
                  Clear
                </Button>
              </div>
            )}
        </div>
        )}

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
            {/* KPI Row — shown only where leads are in focus */}
            {(activeSection === "overview" ||
              activeSection === "leads" ||
              activeSection === "pipeline") && (
              <StatCards variant="footer" stats={kpiStats} />
            )}

            {/* Section-specific views */}
            {activeSection === "overview" && (
              <>
                {isAdmin && (
                  <AdminRepsPanel
                    compact
                    salesReps={salesReps}
                    leads={filteredLeads}
                    reminders={reminders}
                    projectNames={projectNames}
                    onAddRep={addSalesRep}
                    onUpdateRep={updateSalesRep}
                    onToggleRepActive={toggleSalesRepActive}
                    onToggleRepRoundRobin={toggleSalesRepRoundRobin}
                    onResetRepPassword={resetSalesRepPassword}
                    onRemoveRep={handleRemoveRep}
                    onDeleteRep={handleDeleteRep}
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
                    leads={filteredLeads}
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
                    leads={filteredLeads}
                    stageFilter={stageFilter}
                    onStageFilterChange={setStageFilter}
                    onSelectLead={handleOpenLead}
                    onChangeStage={changeStage}
                    onLogCall={handleOpenLead}
                    salesReps={isAdmin ? salesReps : undefined}
                    repFilter={repFilter}
                    onRepFilterChange={isAdmin ? setRepFilter : undefined}
                    onAssignRep={isAdmin ? assignRep : undefined}
                    onRefresh={refreshLeads}
                  />
                </div>
              </>
            )}

        {activeSection === "leads" && (
          <LeadsTableCard
            leads={filteredLeads}
            stageFilter={stageFilter}
            onStageFilterChange={setStageFilter}
            onSelectLead={handleOpenLead}
            onChangeStage={changeStage}
            onLogCall={handleOpenLead}
            salesReps={isAdmin ? salesReps : undefined}
            repFilter={repFilter}
            onRepFilterChange={isAdmin ? setRepFilter : undefined}
            onAssignRep={isAdmin ? assignRep : undefined}
            onRefresh={refreshLeads}
          />
        )}

        {activeSection === "pipeline" && (
          <PipelineBoardView
            leads={
              stageFilter === "All"
                ? filteredLeads
                : filteredLeads.filter((l) => l.stage === stageFilter)
            }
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
            autoAssignEnabled={webhookAutoAssign}
            onToggleAutoAssign={toggleWebhookAutoAssign}
            onAddRep={addSalesRep}
            onUpdateRep={updateSalesRep}
            onToggleRepActive={toggleSalesRepActive}
            onToggleRepRoundRobin={toggleSalesRepRoundRobin}
            onResetRepPassword={resetSalesRepPassword}
            onRemoveRep={handleRemoveRep}
            onDeleteRep={handleDeleteRep}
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
        existingLeads={leads}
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

      {/* Unified Settings Hub (General, Profile, Appearance, Connections, Integrations, CAPI, Routing, Webhook Logs, Updates) */}
      <CrmSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        activeTab={settingsTab}
        onTabChange={setSettingsTab}
        user={currentUser}
        projectsCount={projects.length}
        activeRepsCount={activeSalesReps.length}
        leads={leads}
        webhookEvents={webhookEvents}
        projectNames={projectNames}
        webhookAutoAssign={webhookAutoAssign}
        metaConfig={metaConfig}
        metaCapiConfig={metaCapiConfig}
        metaCapiEvents={metaCapiEvents}
        projectRoutingConfig={projectRoutingConfig}
        onUploadAvatar={uploadProfileAvatar}
        onSaveProfile={updateMyProfile}
        onChangePassword={changeMyPassword}
        onSaveMetaConfig={saveMetaConfig}
        onSaveMetaCapiConfig={saveMetaCapiConfig}
        onSaveProjectRoutingConfig={saveProjectRoutingConfig}
        onReapplyProjectRouting={reapplyProjectRouting}
        onToggleAutoAssign={toggleWebhookAutoAssign}
        onRefreshWebhooks={refreshWebhookEvents}
        onOpenImport={isAdmin ? () => setImportOpen(true) : undefined}
        onSignOut={handleSignOut}
      />
    </div>
  );
}
