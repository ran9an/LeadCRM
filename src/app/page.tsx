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
import { Button } from "@/components/base/buttons/button";
import { IconButton } from "@/components/base/buttons/icon-button";
import { Drawer } from "@/components/base/drawer/drawer";
import { toast } from "@/components/base/toast/toast";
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
  ADMIN_USER,
  INITIAL_LEADS,
  INITIAL_PROJECTS,
  INITIAL_REMINDERS,
  QUALIFIED_LEADS_TREND_DATA,
  SALES_REPS,
  SITE_VISITS_TREND_DATA,
  type CrmUser,
  type FollowUpReminder,
  type Lead,
  type LeadStage,
  type ProjectDetail,
  type SalesRep,
} from "@/data/crm-data";

type CrmSection = "overview" | "leads" | "pipeline" | "projects" | "reps" | "activities";
const STORAGE_KEY = "aloka-crm-user-id";
const PROJECTS_STORAGE_KEY = "aloka-crm-projects-v2";

export default function SalesRepCrmPage() {
  const [currentUser, setCurrentUser] = useState<CrmUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [salesReps, setSalesReps] = useState<SalesRep[]>(SALES_REPS);
  const [projects, setProjects] = useState<ProjectDetail[]>(INITIAL_PROJECTS);
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [reminders, setReminders] = useState<FollowUpReminder[]>(INITIAL_REMINDERS);
  const [activeSection, setActiveSection] = useState<CrmSection>("overview");
  const [stageFilter, setStageFilter] = useState<"All" | LeadStage>("All");
  const [repFilter, setRepFilter] = useState<string>("All");
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const isAdmin = currentUser?.role === "Admin";

  useEffect(() => {
    const savedId = window.localStorage.getItem(STORAGE_KEY);
    if (savedId) {
      if (savedId === ADMIN_USER.id) {
        setCurrentUser(ADMIN_USER);
      } else {
        const found = SALES_REPS.find((r) => r.id === savedId) ?? null;
        setCurrentUser(found);
      }
    }
    const savedProjects = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (savedProjects) {
      try {
        const parsed = JSON.parse(savedProjects) as ProjectDetail[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setProjects(parsed);
        }
      } catch {
        // Ignore malformed saved projects and keep defaults
      }
    }
    setAuthReady(true);
  }, []);

  useEffect(() => {
    if (!authReady) return;
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
  }, [projects, authReady]);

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

  const handleSignIn = (user: CrmUser) => {
    setCurrentUser(user);
    setStageFilter("All");
    setRepFilter("All");
    setActiveSection("overview");
    window.localStorage.setItem(STORAGE_KEY, user.id);
    toast.success(`Welcome, ${user.name}`, {
      description:
        user.role === "Admin"
          ? "Signed in with full Admin access."
          : `Signed in as ${user.email}. Showing your assigned leads.`,
    });
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    setSelectedLead(null);
    setDrawerOpen(false);
    setNewLeadOpen(false);
    setMobileNavOpen(false);
    window.localStorage.removeItem(STORAGE_KEY);
    toast.success("Signed out", {
      description: "You have been signed out of Aloka CRM.",
    });
  };

  const handleOpenLead = (lead: Lead) => {
    setSelectedLead(lead);
    setDrawerOpen(true);
  };

  const handleOpenLeadById = (leadId: string) => {
    const found = visibleLeads.find((l) => l.id === leadId);
    if (found) handleOpenLead(found);
  };

  const handleAssignRep = (leadId: string, repId: string) => {
    const targetRep = salesReps.find((r) => r.id === repId);
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              assignedTo: repId,
              assignedBy: currentUser?.name ?? "Admin",
              assignedAt: "Just now",
            }
          : l,
      ),
    );
    toast.success("Lead assignment updated", {
      description: targetRep
        ? `Assigned to ${targetRep.name}.`
        : "Moved to unassigned queue.",
    });
  };

  const handleAddRep = (newRep: SalesRep) => {
    setSalesReps((prev) => [...prev, newRep]);
    toast.success("Sales Rep added", {
      description: `${newRep.name} (${newRep.email}) can now sign in and receive leads.`,
    });
  };

  const handleRemoveRep = (repId: string) => {
    const target = salesReps.find((r) => r.id === repId);
    setSalesReps((prev) => prev.filter((r) => r.id !== repId));
    setLeads((prev) =>
      prev.map((l) => (l.assignedTo === repId ? { ...l, assignedTo: "unassigned" } : l)),
    );
    if (repFilter === repId) setRepFilter("All");
    if (target) {
      toast.success("Sales Rep removed", {
        description: `${target.name} removed. Their leads were moved to Unassigned.`,
      });
    }
  };

  const handleAddProject = (project: ProjectDetail) => {
    setProjects((prev) => [project, ...prev]);
    toast.success("Project published", {
      description: `${project.name} (${project.location}) is now visible to all sales reps.`,
    });
  };

  const handleUpdateProject = (updated: ProjectDetail) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    toast.success("Project updated", {
      description: `${updated.name} details synced for all sales reps.`,
    });
  };

  const handleDeleteProject = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (target) {
      toast.success("Project removed", {
        description: `${target.name} was removed from the directory.`,
      });
    }
  };

  const projectNames = useMemo(() => projects.map((p) => p.name), [projects]);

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

  if (!authReady) {
    return <div className="min-h-screen w-full bg-background-full" />;
  }

  if (!currentUser) {
    return <SalesRepSignIn salesReps={salesReps} onSignIn={handleSignIn} />;
  }

  return (
    <div className="flex min-h-screen w-full gap-4 bg-background-full p-3 sm:p-4">
      {/* Desktop floating sidebar */}
      <div className="hidden shrink-0 lg:sticky lg:top-4 lg:block lg:h-[calc(100vh-32px)]">
        <SalesRepSidebar
          items={navItems}
          selected={activeSection}
          rep={currentUser}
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
              rep={currentUser}
              onSignOut={handleSignOut}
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
                onAddRep={handleAddRep}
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
                onToggleComplete={handleToggleReminder}
              />
            </div>

            <LeadsTableCard
              leads={visibleLeads}
              stageFilter={stageFilter}
              onStageFilterChange={setStageFilter}
              onSelectLead={handleOpenLead}
              onChangeStage={handleChangeStage}
              onLogCall={handleOpenLead}
              salesReps={isAdmin ? salesReps : undefined}
              repFilter={repFilter}
              onRepFilterChange={isAdmin ? setRepFilter : undefined}
              onAssignRep={isAdmin ? handleAssignRep : undefined}
            />
          </>
        )}

        {activeSection === "leads" && (
          <LeadsTableCard
            leads={visibleLeads}
            stageFilter={stageFilter}
            onStageFilterChange={setStageFilter}
            onSelectLead={handleOpenLead}
            onChangeStage={handleChangeStage}
            onLogCall={handleOpenLead}
            salesReps={isAdmin ? salesReps : undefined}
            repFilter={repFilter}
            onRepFilterChange={isAdmin ? setRepFilter : undefined}
            onAssignRep={isAdmin ? handleAssignRep : undefined}
          />
        )}

        {activeSection === "pipeline" && (
          <PipelineBoardView
            leads={visibleLeads}
            onSelectLead={handleOpenLead}
            onAdvanceStage={handleChangeStage}
          />
        )}

        {activeSection === "projects" && (
          <ProjectsPanel
            projects={projects}
            leads={visibleLeads}
            isAdmin={isAdmin}
            onAddProject={handleAddProject}
            onUpdateProject={handleUpdateProject}
            onDeleteProject={handleDeleteProject}
          />
        )}

        {activeSection === "reps" && isAdmin && (
          <AdminRepsPanel
            salesReps={salesReps}
            leads={leads}
            reminders={reminders}
            projectNames={projectNames}
            onAddRep={handleAddRep}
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
              onToggleComplete={handleToggleReminder}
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
        onSave={handleSaveLead}
        salesReps={isAdmin ? salesReps : undefined}
        projectNames={projectNames}
      />

      {/* Walk-in / Referral Lead Modal */}
      <NewLeadModal
        isOpen={newLeadOpen}
        onOpenChange={setNewLeadOpen}
        onCreate={handleCreateLead}
        assignedToId={isAdmin ? salesReps[0]?.id ?? "unassigned" : currentUser.id}
        salesReps={isAdmin ? salesReps : undefined}
        projectNames={projectNames}
      />
    </div>
  );
}
