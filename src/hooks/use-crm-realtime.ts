"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/components/base/toast/toast";
import {
  DEFAULT_META_CAPI_CONFIG,
  DEFAULT_PROJECT_ROUTING_CONFIG,
  type CrmUser,
  type FollowUpReminder,
  type Lead,
  type LeadActivity,
  type LeadStage,
  type MetaCapiConfig,
  type MetaCapiEventLog,
  type ProjectDetail,
  type ProjectRoutingConfig,
  type SalesRep,
  type WebhookEvent,
} from "@/data/crm-data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  mapDbActivity,
  mapDbLead,
  mapDbMetaCapiEvent,
  mapDbProject,
  mapDbReminder,
  mapDbWebhookEvent,
  mapLeadToDb,
  mapProfileToUser,
  mapProjectToDb,
  type DbLeadActivityRow,
  type DbLeadRow,
  type DbMetaCapiEventRow,
  type DbProfileRow,
  type DbProjectRow,
  type DbReminderRow,
  type DbWebhookEventRow,
} from "@/lib/supabase/mappers";

export type LiveConnectionState = "connecting" | "live" | "offline";

export function useCrmRealtime() {
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [liveStatus, setLiveStatus] = useState<LiveConnectionState>("offline");
  const [currentUser, setCurrentUser] = useState<CrmUser | null>(null);
  const [salesReps, setSalesReps] = useState<SalesRep[]>([]);
  const [projects, setProjects] = useState<ProjectDetail[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [reminders, setReminders] = useState<FollowUpReminder[]>([]);
  const [activities, setActivities] = useState<LeadActivity[]>([]);
  const [webhookEvents, setWebhookEvents] = useState<WebhookEvent[]>([]);
  const [webhookAutoAssign, setWebhookAutoAssign] = useState(false);
  const [metaConfig, setMetaConfig] = useState<{
    appId?: string;
    appSecret?: string;
    verifyToken?: string;
    pageId?: string;
    pageName?: string;
    pageAccessToken?: string;
  }>({});
  const [metaCapiConfig, setMetaCapiConfig] = useState<MetaCapiConfig>(
    DEFAULT_META_CAPI_CONFIG,
  );
  const [metaCapiEvents, setMetaCapiEvents] = useState<MetaCapiEventLog[]>([]);
  const [projectRoutingConfig, setProjectRoutingConfig] =
    useState<ProjectRoutingConfig>(DEFAULT_PROJECT_ROUTING_CONFIG);

  const currentUserRef = useRef<CrmUser | null>(null);
  currentUserRef.current = currentUser;

  const fetchAllLeadRows = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const allRows: DbLeadRow[] = [];
    const batchSize = 1000;
    for (let from = 0; ; from += batchSize) {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .order("updated_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, from + batchSize - 1);
      if (error || !data) break;
      allRows.push(...(data as DbLeadRow[]));
      if (data.length < batchSize) break;
    }
    return allRows;
  }, []);

  const loadWorkspaceData = useCallback(async (userId: string) => {
    const supabase = getSupabaseBrowserClient();
    setLoadingData(true);

    try {
      const [profileRes, repsRes, projectsRes, allLeadRows, remindersRes, activitiesRes] =
        await Promise.all([
          supabase.from("profiles").select("*").eq("id", userId).single(),
          supabase
            .from("profiles")
            .select("*")
            .eq("role", "Sales Representative")
            .order("is_active", { ascending: false })
            .order("created_at", { ascending: true }),
          supabase.from("projects").select("*").order("id", { ascending: true }),
          fetchAllLeadRows(),
          supabase.from("reminders").select("*").order("created_at", { ascending: false }),
          supabase
            .from("lead_activities")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(200),
        ]);

      if (profileRes.error || !profileRes.data) {
        await supabase.auth.signOut();
        setCurrentUser(null);
        return;
      }

      const profileRow = profileRes.data as DbProfileRow;
      if (!profileRow.is_active) {
        await supabase.auth.signOut();
        setCurrentUser(null);
        toast.error("Account deactivated", {
          description: "Please contact your Administrator for access.",
        });
        return;
      }

      setCurrentUser(mapProfileToUser(profileRow));
      if (repsRes.data) {
        setSalesReps(
          (repsRes.data as DbProfileRow[])
            .map(mapProfileToUser)
            .filter((u): u is SalesRep => u.role === "Sales Representative"),
        );
      }
      if (projectsRes.data) {
        setProjects((projectsRes.data as DbProjectRow[]).map(mapDbProject));
      }
      setLeads(allLeadRows.map(mapDbLead));
      if (remindersRes.data) {
        setReminders((remindersRes.data as DbReminderRow[]).map(mapDbReminder));
      }
      if (activitiesRes.data) {
        setActivities((activitiesRes.data as DbLeadActivityRow[]).map(mapDbActivity));
      }
      if (profileRow.role === "Admin") {
        const [
          { data: eventsData },
          { data: routingSetting },
          { data: metaSetting },
          { data: capiSetting },
          { data: capiLogs },
          { data: projectRoutingSetting },
        ] = await Promise.all([
          supabase
            .from("webhook_events")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(50),
          supabase
            .from("crm_settings")
            .select("value")
            .eq("key", "webhook_routing")
            .maybeSingle(),
          supabase
            .from("crm_settings")
            .select("value")
            .eq("key", "meta_integration")
            .maybeSingle(),
          supabase
            .from("crm_settings")
            .select("value")
            .eq("key", "meta_capi")
            .maybeSingle(),
          supabase
            .from("meta_capi_events")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(50),
          supabase
            .from("crm_settings")
            .select("value")
            .eq("key", "project_routing")
            .maybeSingle(),
        ]);
        if (eventsData) {
          setWebhookEvents((eventsData as DbWebhookEventRow[]).map(mapDbWebhookEvent));
        }
        const settingVal = routingSetting?.value as { autoAssign?: boolean } | null | undefined;
        setWebhookAutoAssign(settingVal?.autoAssign === true);
        if (metaSetting?.value && typeof metaSetting.value === "object") {
          setMetaConfig(metaSetting.value as typeof metaConfig);
        }
        if (capiSetting?.value && typeof capiSetting.value === "object") {
          const rawCapi = capiSetting.value as Partial<MetaCapiConfig>;
          setMetaCapiConfig({
            ...DEFAULT_META_CAPI_CONFIG,
            ...rawCapi,
            projectValues: {
              ...DEFAULT_META_CAPI_CONFIG.projectValues,
              ...(rawCapi.projectValues ?? {}),
            },
            stageToggles: {
              ...DEFAULT_META_CAPI_CONFIG.stageToggles,
              ...(rawCapi.stageToggles ?? {}),
            },
          });
        }
        if (capiLogs) {
          setMetaCapiEvents(
            (capiLogs as DbMetaCapiEventRow[]).map(mapDbMetaCapiEvent),
          );
        }
        if (
          projectRoutingSetting?.value &&
          typeof projectRoutingSetting.value === "object"
        ) {
          const rawPr = projectRoutingSetting.value as Partial<ProjectRoutingConfig>;
          setProjectRoutingConfig({
            fallbackMode:
              rawPr.fallbackMode === "default_project"
                ? "default_project"
                : "general_enquiry",
            fallbackProject:
              rawPr.fallbackProject?.trim() ||
              DEFAULT_PROJECT_ROUTING_CONFIG.fallbackProject,
            rules: Array.isArray(rawPr.rules)
              ? rawPr.rules
              : DEFAULT_PROJECT_ROUTING_CONFIG.rules,
          });
        }
      }
    } finally {
      setLoadingData(false);
    }
  }, [fetchAllLeadRows]);

  const refreshLeads = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    try {
      const [allLeadRows, remindersRes, activitiesRes] = await Promise.all([
        fetchAllLeadRows(),
        supabase
          .from("reminders")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("lead_activities")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
      ]);
      const mappedLeads = allLeadRows.map(mapDbLead);
      setLeads(mappedLeads);
      if (remindersRes.data) {
        setReminders((remindersRes.data as DbReminderRow[]).map(mapDbReminder));
      }
      if (activitiesRes.data) {
        setActivities(
          (activitiesRes.data as DbLeadActivityRow[]).map(mapDbActivity),
        );
      }
      toast.success("Leads refreshed", {
        description: `${mappedLeads.length} leads synced cleanly.`,
      });
    } catch (err) {
      toast.error("Failed to refresh leads", {
        description:
          err instanceof Error ? err.message : "Could not sync latest leads.",
      });
    }
  }, [fetchAllLeadRows]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        if (data.session?.user) {
          await loadWorkspaceData(data.session.user.id);
        }
      })
      .catch(() => {
        // Fall through to unauthenticated state if initial session check fails.
      })
      .finally(() => {
        if (mounted) setAuthReady(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (event === "SIGNED_OUT" || !session?.user) {
        setCurrentUser(null);
        setLeads([]);
        setReminders([]);
        setActivities([]);
        setWebhookEvents([]);
        setLiveStatus("offline");
        setAuthReady(true);
        return;
      }
      if (event === "SIGNED_IN") {
        await loadWorkspaceData(session.user.id);
        setAuthReady(true);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadWorkspaceData]);

  // Realtime WebSocket subscription when signed in
  useEffect(() => {
    if (!currentUser) {
      setLiveStatus("offline");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    setLiveStatus("connecting");

    const channel = supabase
      .channel(`aloka-crm-live-${currentUser.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "leads" },
        (payload) => {
          const activeUser = currentUserRef.current;
          if (payload.eventType === "DELETE") {
            const oldRow = payload.old as Partial<DbLeadRow>;
            if (oldRow.id) {
              setLeads((prev) => prev.filter((l) => l.id !== oldRow.id));
            }
            return;
          }

          const mapped = mapDbLead(payload.new as DbLeadRow);
          if (
            activeUser &&
            activeUser.role !== "Admin" &&
            mapped.assignedTo !== activeUser.id
          ) {
            setLeads((prev) => prev.filter((l) => l.id !== mapped.id));
            return;
          }

          setLeads((prev) => {
            const exists = prev.some((l) => l.id === mapped.id);
            if (exists) {
              return prev.map((l) => (l.id === mapped.id ? mapped : l));
            }
            if (activeUser && activeUser.role !== "Admin") {
              toast.info("New lead assigned", {
                description: `${mapped.name} (${mapped.project}) was just assigned to you.`,
              });
            }
            return [mapped, ...prev];
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "projects" },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const oldRow = payload.old as Partial<DbProjectRow>;
            if (oldRow.id) {
              setProjects((prev) => prev.filter((p) => p.id !== oldRow.id));
            }
            return;
          }
          const mapped = mapDbProject(payload.new as DbProjectRow);
          setProjects((prev) => {
            const exists = prev.some((p) => p.id === mapped.id);
            return exists
              ? prev.map((p) => (p.id === mapped.id ? mapped : p))
              : [...prev, mapped];
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const oldRow = payload.old as Partial<DbProfileRow>;
            if (oldRow.id) {
              setSalesReps((prev) => prev.filter((r) => r.id !== oldRow.id));
            }
            return;
          }
          const row = payload.new as DbProfileRow;
          if (currentUserRef.current?.id === row.id) {
            if (!row.is_active) {
              supabase.auth.signOut();
              toast.error("Access revoked", {
                description: "Your account was deactivated by an Administrator.",
              });
              return;
            }
            setCurrentUser(mapProfileToUser(row));
          }
          if (row.role === "Sales Representative") {
            const user = mapProfileToUser(row) as SalesRep;
            const viewerIsAdmin = currentUserRef.current?.role === "Admin";
            setSalesReps((prev) => {
              if (!row.is_active && !viewerIsAdmin) {
                return prev.filter((r) => r.id !== row.id);
              }
              const exists = prev.some((r) => r.id === user.id);
              return exists
                ? prev.map((r) => (r.id === user.id ? user : r))
                : [...prev, user];
            });
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reminders" },
        (payload) => {
          const activeUser = currentUserRef.current;
          if (payload.eventType === "DELETE") {
            const oldRow = payload.old as Partial<DbReminderRow>;
            if (oldRow.id) {
              setReminders((prev) => prev.filter((r) => r.id !== oldRow.id));
            }
            return;
          }
          const mapped = mapDbReminder(payload.new as DbReminderRow);
          if (
            activeUser &&
            activeUser.role !== "Admin" &&
            mapped.assignedTo !== activeUser.id
          ) {
            setReminders((prev) => prev.filter((r) => r.id !== mapped.id));
            return;
          }
          setReminders((prev) => {
            const exists = prev.some((r) => r.id === mapped.id);
            return exists
              ? prev.map((r) => (r.id === mapped.id ? mapped : r))
              : [mapped, ...prev];
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "lead_activities" },
        (payload) => {
          const mapped = mapDbActivity(payload.new as DbLeadActivityRow);
          setActivities((prev) =>
            prev.some((a) => a.id === mapped.id) ? prev : [mapped, ...prev],
          );
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setLiveStatus("live");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setLiveStatus("offline");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser?.id]);

  const signIn = async (email: string, password: string) => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error || !data.user) {
      const msg = error?.message ?? "Invalid email or password.";
      if (msg.toLowerCase().includes("banned")) {
        throw new Error("This account has been paused/deactivated by an Administrator.");
      }
      throw new Error(msg);
    }
    const { data: profile, error: profErr } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();

    if (profErr || !profile) {
      await supabase.auth.signOut();
      throw new Error("CRM profile not found for this account.");
    }
    const row = profile as DbProfileRow;
    if (!row.is_active) {
      await supabase.auth.signOut();
      throw new Error("This account has been deactivated by an Administrator.");
    }
    return mapProfileToUser(row);
  };

  const signOut = async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    setCurrentUser(null);
    toast.success("Signed out", {
      description: "You have been signed out of Aloka CRM.",
    });
  };

  const logActivity = async (
    leadId: string,
    actionType: string,
    summary: string,
  ) => {
    const actor = currentUserRef.current;
    if (!actor) return;
    const supabase = getSupabaseBrowserClient();
    const { data } = await supabase
      .from("lead_activities")
      .insert({
        lead_id: leadId,
        actor_id: actor.id,
        actor_name: actor.name,
        action_type: actionType,
        summary,
      })
      .select("*")
      .single();
    if (data) {
      const mapped = mapDbActivity(data as DbLeadActivityRow);
      setActivities((prev) =>
        prev.some((a) => a.id === mapped.id) ? prev : [mapped, ...prev],
      );
    }
  };

  const saveLead = async (updated: Lead): Promise<boolean> => {
    const prevLead = leads.find((l) => l.id === updated.id);
    const supabase = getSupabaseBrowserClient();
    const dbPayload = mapLeadToDb(updated);
    const nowIso = new Date().toISOString();
    const { error } = await supabase
      .from("leads")
      .update({ ...dbPayload, updated_at: nowIso })
      .eq("id", updated.id);
    if (error) {
      toast.error("Failed to save lead", { description: error.message });
      return false;
    }

    const updatedWithTimestamp: Lead = { ...updated, updatedAt: nowIso };
    setLeads((prev) =>
      prev.map((l) => (l.id === updated.id ? updatedWithTimestamp : l)),
    );

    if (prevLead && (prevLead.name !== updated.name || prevLead.phone !== updated.phone)) {
      await supabase
        .from("reminders")
        .update({ lead_name: updated.name, phone: updated.phone })
        .eq("lead_id", updated.id);
      setReminders((prev) =>
        prev.map((r) =>
          r.leadId === updated.id
            ? { ...r, leadName: updated.name, phone: updated.phone }
            : r,
        ),
      );
    }

    const changedContactFields: string[] = [];
    if (prevLead) {
      if (prevLead.name !== updated.name) changedContactFields.push("Name");
      if (prevLead.phone !== updated.phone) changedContactFields.push("Phone");
      if (prevLead.email !== updated.email) changedContactFields.push("Email");
      if (prevLead.city !== updated.city) changedContactFields.push("City");
      if ((prevLead.address ?? "") !== (updated.address ?? "")) {
        changedContactFields.push("Address");
      }
    }

    const triggerMetaCapiSync = async (payload: {
      leadId: string;
      previousStage?: LeadStage;
      previousQualification?: Lead["qualification"];
      previousSiteVisitStatus?: Lead["siteVisit"]["status"];
    }) => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) return;
        const res = await fetch("/api/meta/capi", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        if (res.ok && currentUserRef.current?.role === "Admin") {
          const { data: freshLogs } = await supabase
            .from("meta_capi_events")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(50);
          if (freshLogs) {
            setMetaCapiEvents(
              (freshLogs as DbMetaCapiEventRow[]).map(mapDbMetaCapiEvent),
            );
          }
        }
      } catch {
        // Non-blocking: CAPI dispatch failures never block CRM lead updates
      }
    };

    const statusChanged =
      !prevLead ||
      prevLead.stage !== updated.stage ||
      prevLead.qualification !== updated.qualification ||
      prevLead.lastCallOutcome !== updated.lastCallOutcome ||
      (prevLead.notInterestedReason ?? "") !== (updated.notInterestedReason ?? "") ||
      prevLead.notes !== updated.notes ||
      prevLead.siteVisit.status !== updated.siteVisit.status;

    if (changedContactFields.length > 0) {
      await logActivity(
        updated.id,
        "contact_updated",
        `Updated contact details (${changedContactFields.join(", ")})`,
      );
    }
    if (statusChanged) {
      const reasonSuffix = updated.notInterestedReason
        ? ` · Reason: ${updated.notInterestedReason}`
        : "";
      await logActivity(
        updated.id,
        "call",
        `${updated.stage} (${updated.qualification}) · ${updated.lastCallOutcome}${reasonSuffix}`,
      );
    }

    void triggerMetaCapiSync({
      leadId: updated.id,
      previousStage: prevLead?.stage,
      previousQualification: prevLead?.qualification,
      previousSiteVisitStatus: prevLead?.siteVisit.status,
    });

    toast.success("Synced in real time", {
      description:
        changedContactFields.length > 0 && !statusChanged
          ? `${updated.name} contact details updated.`
          : `${updated.name} updated to ${updated.stage} (${updated.qualification}).`,
    });
    return true;
  };

  const changeStage = async (leadId: string, nextStage: LeadStage) => {
    const target = leads.find((l) => l.id === leadId);
    if (!target) return;

    const nextVisit =
      nextStage === "Visit Scheduled" && target.siteVisit.status === "None"
        ? {
            status: "Scheduled" as const,
            date: "Dec 8, 2026",
            time: "11:00 AM",
            project: target.project,
          }
        : nextStage === "Visit Done"
          ? { ...target.siteVisit, status: "Completed" as const }
          : target.siteVisit;

    const nowIso = new Date().toISOString();
    const updated: Lead = {
      ...target,
      stage: nextStage,
      siteVisit: nextVisit,
      updatedAt: nowIso,
    };

    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from("leads")
      .update({
        stage: nextStage,
        site_visit: nextVisit,
        updated_at: nowIso,
      })
      .eq("id", leadId);

    if (error) {
      toast.error("Stage update failed", { description: error.message });
      return;
    }
    setLeads((prev) => prev.map((l) => (l.id === leadId ? updated : l)));
    await logActivity(leadId, "stage_change", `Stage moved from ${target.stage} → ${nextStage}`);
    void (async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) return;
        const res = await fetch("/api/meta/capi", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            leadId,
            previousStage: target.stage,
            previousSiteVisitStatus: target.siteVisit.status,
          }),
        });
        if (res.ok && currentUserRef.current?.role === "Admin") {
          const { data: freshLogs } = await supabase
            .from("meta_capi_events")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(50);
          if (freshLogs) {
            setMetaCapiEvents(
              (freshLogs as DbMetaCapiEventRow[]).map(mapDbMetaCapiEvent),
            );
          }
        }
      } catch {
        // Non-blocking
      }
    })();
    toast.success("Status synced", {
      description: `${target.name} moved to ${nextStage}.`,
    });
  };

  const assignRep = async (leadId: string, repId: string) => {
    const targetRep = salesReps.find((r) => r.id === repId);
    const assignedTo = repId === "unassigned" ? null : repId;
    const assignedBy = currentUserRef.current?.name ?? "Admin";

    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from("leads")
      .update({
        assigned_to: assignedTo,
        assigned_rep_name: null,
        assigned_by: assignedBy,
        assigned_at: "Just now",
        updated_at: new Date().toISOString(),
      })
      .eq("id", leadId);

    if (error) {
      toast.error("Assignment failed", { description: error.message });
      return;
    }

    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              assignedTo: repId,
              assignedRepName: undefined,
              assignedBy,
              assignedAt: "Just now",
            }
          : l,
      ),
    );
    await logActivity(
      leadId,
      "assignment",
      targetRep ? `Assigned to ${targetRep.name}` : "Moved to Unassigned queue",
    );
    toast.success("Lead assignment synced", {
      description: targetRep
        ? `Assigned to ${targetRep.name}.`
        : "Moved to unassigned queue.",
    });
  };

  const createLead = async (newLead: Lead) => {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("leads").insert(mapLeadToDb(newLead));
    if (error) {
      toast.error("Could not create lead", { description: error.message });
      return;
    }
    setLeads((prev) => [newLead, ...prev]);
    await logActivity(newLead.id, "created", `Lead created (${newLead.source})`);
    toast.success("Lead added & synced", {
      description: `${newLead.name} (${newLead.project}) saved.`,
    });
  };

  const importLeads = async (importedLeads: Lead[]) => {
    if (importedLeads.length === 0) return;
    const supabase = getSupabaseBrowserClient();
    const BATCH_SIZE = 100;
    const insertedLeads: Lead[] = [];

    for (let i = 0; i < importedLeads.length; i += BATCH_SIZE) {
      const chunk = importedLeads.slice(i, i + BATCH_SIZE);
      const dbRows = chunk.map(mapLeadToDb);
      const { error } = await supabase.from("leads").insert(dbRows);
      if (error) {
        if (insertedLeads.length > 0) {
          setLeads((prev) => [...insertedLeads, ...prev]);
        }
        throw new Error(
          insertedLeads.length > 0
            ? `${error.message} (${insertedLeads.length} leads were already imported before this error.)`
            : error.message,
        );
      }
      insertedLeads.push(...chunk);
    }

    setLeads((prev) => [...insertedLeads, ...prev]);

    const actor = currentUserRef.current;
    for (let i = 0; i < insertedLeads.length; i += BATCH_SIZE) {
      const chunk = insertedLeads.slice(i, i + BATCH_SIZE);
      const activityRows = chunk.map((lead) => ({
        lead_id: lead.id,
        actor_id: actor?.id ?? null,
        actor_name: actor?.name ?? "Admin",
        action_type: "imported",
        summary: `Imported from Google Sheets / CSV (${lead.source})`,
      }));
      await supabase.from("lead_activities").insert(activityRows);
    }

    toast.success("Leads imported", {
      description: `${insertedLeads.length} real leads added and synced.`,
    });
  };

  const deleteLead = async (leadId: string) => {
    const target = leads.find((l) => l.id === leadId);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("leads").delete().eq("id", leadId);
    if (error) {
      toast.error("Could not delete lead", { description: error.message });
      return;
    }
    setLeads((prev) => prev.filter((l) => l.id !== leadId));
    setReminders((prev) => prev.filter((r) => r.leadId !== leadId));
    if (target) {
      toast.success("Lead deleted", {
        description: `${target.name} was removed from the database.`,
      });
    }
  };

  const createReminder = async (reminder: FollowUpReminder) => {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("reminders").insert({
      id: reminder.id,
      assigned_to:
        !reminder.assignedTo || reminder.assignedTo === "unassigned"
          ? null
          : reminder.assignedTo,
      lead_id: reminder.leadId,
      lead_name: reminder.leadName,
      phone: reminder.phone,
      project: reminder.project,
      source: reminder.source,
      type: reminder.type,
      title: reminder.title,
      due_label: reminder.dueLabel,
      time: reminder.time,
      urgent: Boolean(reminder.urgent),
      completed: Boolean(reminder.completed),
    });
    if (error) {
      toast.error("Could not save follow-up reminder", {
        description: error.message,
      });
      return;
    }
    setReminders((prev) => [reminder, ...prev]);
  };

  const refreshWebhookEvents = async () => {
    const supabase = getSupabaseBrowserClient();
    const [{ data: eventsData }, { data: capiData }] = await Promise.all([
      supabase
        .from("webhook_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("meta_capi_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    if (eventsData) {
      setWebhookEvents((eventsData as DbWebhookEventRow[]).map(mapDbWebhookEvent));
    }
    if (capiData) {
      setMetaCapiEvents((capiData as DbMetaCapiEventRow[]).map(mapDbMetaCapiEvent));
    }
  };

  const toggleReminder = async (reminderId: string) => {
    const target = reminders.find((r) => r.id === reminderId);
    if (!target) return;
    const nextCompleted = !target.completed;

    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from("reminders")
      .update({ completed: nextCompleted })
      .eq("id", reminderId);

    if (error) {
      toast.error("Failed to update reminder", { description: error.message });
      return;
    }
    setReminders((prev) =>
      prev.map((r) =>
        r.id === reminderId ? { ...r, completed: nextCompleted } : r,
      ),
    );
    toast.success("Reminder updated");
  };

  const uploadProjectAsset = async (file: File, folder: string): Promise<string> => {
    const supabase = getSupabaseBrowserClient();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
    const path = `${folder}/${Date.now()}-${safeName}`;
    const { error } = await supabase.storage
      .from("project-assets")
      .upload(path, file, { upsert: false });

    if (error) {
      throw new Error(error.message);
    }

    const { data } = supabase.storage.from("project-assets").getPublicUrl(path);
    return data.publicUrl;
  };

  const addProject = async (project: ProjectDetail) => {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("projects").insert(mapProjectToDb(project));
    if (error) {
      toast.error("Could not add project", { description: error.message });
      return;
    }
    setProjects((prev) => [...prev, project]);
    toast.success("Project published", {
      description: `${project.name} (${project.location}) is now live for all sales reps.`,
    });
  };

  const updateProject = async (updated: ProjectDetail) => {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from("projects")
      .update({ ...mapProjectToDb(updated), updated_at: new Date().toISOString() })
      .eq("id", updated.id);
    if (error) {
      toast.error("Could not update project", { description: error.message });
      return;
    }
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    toast.success("Project updated", {
      description: `${updated.name} synced for all sales reps.`,
    });
  };

  const deleteProject = async (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("projects").delete().eq("id", projectId);
    if (error) {
      toast.error("Could not delete project", { description: error.message });
      return;
    }
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (target) {
      toast.success("Project removed", {
        description: `${target.name} was removed from the directory.`,
      });
    }
  };

  const addSalesRep = async (input: {
    name: string;
    email: string;
    password: string;
    initials: string;
    avatarColor: SalesRep["avatarColor"];
    assignedProjects: string[];
  }) => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_create_sales_rep", {
      p_full_name: input.name,
      p_email: input.email,
      p_password: input.password,
      p_initials: input.initials,
      p_avatar_color: input.avatarColor,
      p_assigned_projects: input.assignedProjects,
    });
    if (error || !data) {
      throw new Error(error?.message ?? "Failed to create sales representative.");
    }
    const created = mapProfileToUser(data as DbProfileRow) as SalesRep;
    setSalesReps((prev) =>
      prev.some((r) => r.id === created.id) ? prev : [...prev, created],
    );
    toast.success("Sales Rep added", {
      description: `${created.name} (${created.email}) can now sign in and receive leads.`,
    });
    return created;
  };

  const removeSalesRep = async (repId: string) => {
    const target = salesReps.find((r) => r.id === repId);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_remove_sales_rep", {
      p_rep_id: repId,
    });
    if (error) {
      toast.error("Failed to remove sales rep", { description: error.message });
      return;
    }
    setSalesReps((prev) =>
      prev.map((r) => (r.id === repId ? { ...r, isActive: false } : r)),
    );
    setLeads((prev) =>
      prev.map((l) =>
        l.assignedTo === repId ? { ...l, assignedTo: "unassigned" } : l,
      ),
    );
    if (target) {
      toast.success("Sales Rep removed", {
        description: `${target.name} deactivated. Their leads were moved to Unassigned.`,
      });
    }
  };

  const deleteSalesRep = async (repId: string, keepRepName: boolean) => {
    const target = salesReps.find((r) => r.id === repId);
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_delete_sales_rep", {
      p_rep_id: repId,
      p_keep_rep_name: keepRepName,
    });
    if (error) {
      throw new Error(error.message ?? "Failed to delete sales representative.");
    }

    const result = (data ?? {}) as {
      repName?: string;
      keptName?: boolean;
      affectedLeads?: number;
    };
    const repName = result.repName ?? target?.name ?? "Deleted Rep";
    const affectedLeads = result.affectedLeads ?? 0;

    setSalesReps((prev) => prev.filter((r) => r.id !== repId));
    setLeads((prev) =>
      prev.map((l) =>
        l.assignedTo === repId
          ? {
              ...l,
              assignedTo: "unassigned",
              assignedRepName: keepRepName ? repName : undefined,
            }
          : l,
      ),
    );
    toast.success("Sales Rep deleted permanently", {
      description: keepRepName
        ? `${repName} removed from database. Kept rep name on ${affectedLeads} ${affectedLeads === 1 ? "lead" : "leads"}.`
        : `${repName} removed from database. ${affectedLeads} ${affectedLeads === 1 ? "lead" : "leads"} moved to Unassigned.`,
    });
  };

  const toggleSalesRepActive = async (repId: string, isActive: boolean) => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_set_sales_rep_active", {
      p_rep_id: repId,
      p_is_active: isActive,
    });
    if (error || !data) {
      throw new Error(error?.message ?? "Failed to update sales rep status.");
    }
    const updated = mapProfileToUser(data as DbProfileRow) as SalesRep;
    setSalesReps((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    toast.success(isActive ? "Sales Rep activated" : "Sales Rep deactivated", {
      description: isActive
        ? `${updated.name} can now sign in and handle leads.`
        : `${updated.name} has been paused and cannot sign in.`,
    });
    return updated;
  };

  const toggleSalesRepRoundRobin = async (
    repId: string,
    roundRobinEnabled: boolean,
  ) => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_set_sales_rep_round_robin", {
      p_rep_id: repId,
      p_round_robin_enabled: roundRobinEnabled,
    });
    if (error || !data) {
      throw new Error(
        error?.message ?? "Failed to update sales rep round-robin setting.",
      );
    }
    const updated = mapProfileToUser(data as DbProfileRow) as SalesRep;
    setSalesReps((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    toast.success(
      roundRobinEnabled ? "Round-robin enabled" : "Round-robin paused",
      {
        description: roundRobinEnabled
          ? updated.isActive
            ? `${updated.name} will receive auto-assigned incoming leads.`
            : `${updated.name} is saved for round-robin once their account is activated.`
          : `${updated.name} can still log in and work existing leads, but won't receive auto-assigned leads.`,
      },
    );
    return updated;
  };

  const updateSalesRep = async (input: {
    id: string;
    name: string;
    email: string;
    initials?: string;
    assignedProjects?: string[];
  }) => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("admin_update_sales_rep", {
      p_rep_id: input.id,
      p_full_name: input.name,
      p_email: input.email,
      p_initials: input.initials ?? null,
      p_assigned_projects: input.assignedProjects ?? null,
    });
    if (error || !data) {
      throw new Error(error?.message ?? "Failed to update sales rep details.");
    }
    const updated = mapProfileToUser(data as DbProfileRow) as SalesRep;
    setSalesReps((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    toast.success("Sales Rep updated", {
      description: `${updated.name} (${updated.email}) details saved.`,
    });
    return updated;
  };

  const resetSalesRepPassword = async (repId: string, newPassword: string) => {
    const target = salesReps.find((r) => r.id === repId);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.rpc("admin_reset_sales_rep_password", {
      p_rep_id: repId,
      p_new_password: newPassword,
    });
    if (error) {
      throw new Error(error.message);
    }
    toast.success("Password reset", {
      description: target
        ? `Updated password for ${target.name} (${target.email}).`
        : "Sales rep password updated.",
    });
  };

  const uploadProfileAvatar = async (file: File): Promise<string> => {
    const user = currentUserRef.current;
    if (!user) throw new Error("You must be signed in to upload a profile picture.");
    const supabase = getSupabaseBrowserClient();
    const ext = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]+/g, "") || "png";
    const path = `${user.id}/${Date.now()}-avatar.${ext}`;
    const { error } = await supabase.storage
      .from("profile-avatars")
      .upload(path, file, { upsert: true });
    if (error) {
      throw new Error(error.message);
    }
    const { data } = supabase.storage.from("profile-avatars").getPublicUrl(path);
    return data.publicUrl;
  };

  const updateMyProfile = async (input: {
    name: string;
    initials?: string;
    avatarUrl?: string | null;
    clearAvatar?: boolean;
  }) => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("update_my_profile", {
      p_full_name: input.name,
      p_initials: input.initials ?? null,
      p_avatar_url: input.avatarUrl ?? null,
      p_clear_avatar: Boolean(input.clearAvatar),
    });
    if (error || !data) {
      throw new Error(error?.message ?? "Failed to update profile.");
    }
    const updatedUser = mapProfileToUser(data as DbProfileRow);
    setCurrentUser(updatedUser);
    if (updatedUser.role === "Sales Representative") {
      setSalesReps((prev) =>
        prev.map((r) => (r.id === updatedUser.id ? updatedUser : r)),
      );
    }
    toast.success("Profile updated", {
      description: `Your profile (${updatedUser.name}) has been saved.`,
    });
    return updatedUser;
  };

  const changeMyPassword = async (newPassword: string) => {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      throw new Error(error.message);
    }
    toast.success("Password changed", {
      description: "Your new login password is active immediately.",
    });
  };

  const toggleWebhookAutoAssign = async (enabled: boolean) => {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("crm_settings").upsert(
      {
        key: "webhook_routing",
        value: { autoAssign: enabled },
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );
    if (error) {
      toast.error("Failed to update auto-assign setting", { description: error.message });
      throw new Error(error.message);
    }
    setWebhookAutoAssign(enabled);
    toast.success(
      enabled ? "Webhook auto-assign enabled" : "Unassigned queue enabled",
      {
        description: enabled
          ? "Incoming leads will distribute across active project reps automatically."
          : "Incoming leads will stay in the Unassigned Queue for manual triage.",
      },
    );
  };

  const saveMetaConfig = async (next: typeof metaConfig) => {
    const supabase = getSupabaseBrowserClient();
    const cleaned = {
      appId: next.appId?.trim() ?? "",
      appSecret: next.appSecret?.trim() ?? "",
      verifyToken: next.verifyToken?.trim() ?? "",
      pageId: next.pageId?.trim() ?? "",
      pageName: next.pageName?.trim() ?? "",
      pageAccessToken: next.pageAccessToken?.trim() ?? "",
    };
    const { error } = await supabase.from("crm_settings").upsert(
      {
        key: "meta_integration",
        value: cleaned,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );
    if (error) {
      toast.error("Failed to save Meta settings", { description: error.message });
      throw new Error(error.message);
    }
    setMetaConfig(cleaned);
    toast.success("Meta Lead Ads settings saved", {
      description: "Your Meta Verify Token and Page Access Token are active.",
    });
  };

  const saveMetaCapiConfig = async (next: MetaCapiConfig) => {
    const supabase = getSupabaseBrowserClient();
    const cleaned: MetaCapiConfig = {
      enabled: Boolean(next.enabled),
      pixelId: next.pixelId?.trim() || DEFAULT_META_CAPI_CONFIG.pixelId,
      capiAccessToken: next.capiAccessToken?.trim() ?? "",
      testEventCode: next.testEventCode?.trim() ?? "",
      projectValues: next.projectValues,
      stageToggles: next.stageToggles,
    };
    const { error } = await supabase.from("crm_settings").upsert(
      {
        key: "meta_capi",
        value: cleaned,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );
    if (error) {
      toast.error("Failed to save Meta CAPI settings", {
        description: error.message,
      });
      throw new Error(error.message);
    }
    setMetaCapiConfig(cleaned);
    toast.success("Meta CAPI settings saved", {
      description: `Dataset ${cleaned.pixelId} configuration is active.`,
    });
  };

  const saveProjectRoutingConfig = async (next: ProjectRoutingConfig) => {
    const supabase = getSupabaseBrowserClient();
    const cleaned: ProjectRoutingConfig = {
      fallbackMode:
        next.fallbackMode === "default_project"
          ? "default_project"
          : "general_enquiry",
      fallbackProject:
        next.fallbackProject?.trim() ||
        DEFAULT_PROJECT_ROUTING_CONFIG.fallbackProject,
      rules: next.rules.map((r) => ({
        ...r,
        matchValue: r.matchValue.trim(),
        project: r.project.trim(),
        label: r.label?.trim() || undefined,
      })),
    };
    const { error } = await supabase.from("crm_settings").upsert(
      {
        key: "project_routing",
        value: cleaned,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );
    if (error) {
      toast.error("Failed to save Project Routing rules", {
        description: error.message,
      });
      throw new Error(error.message);
    }
    setProjectRoutingConfig(cleaned);
    toast.success("Project Routing rules saved", {
      description: `${cleaned.rules.length} active routing rules saved.`,
    });
  };

  const reapplyProjectRouting = async (includeRecentAttributed = false) => {
    const supabase = getSupabaseBrowserClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    const res = await fetch("/api/projects/re-route", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ includeRecentAttributed }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      error?: string;
      scannedCount?: number;
      updatedCount?: number;
    };
    if (!res.ok || !json.ok) {
      toast.error("Re-evaluation failed", {
        description: json.error ?? `HTTP ${res.status}`,
      });
      return;
    }
    if ((json.updatedCount ?? 0) > 0 && currentUserRef.current?.id) {
      await loadWorkspaceData(currentUserRef.current.id);
    }
    toast.success("Project segregation applied", {
      description: `Updated ${json.updatedCount ?? 0} of ${json.scannedCount ?? 0} scanned leads.`,
    });
  };

  const fetchLeadActivities = useCallback(async (leadId: string) => {
    const supabase = getSupabaseBrowserClient();
    const { data } = await supabase
      .from("lead_activities")
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (!data || data.length === 0) return;
    const mapped = (data as DbLeadActivityRow[]).map(mapDbActivity);
    setActivities((prev) => {
      const seen = new Set(prev.map((a) => a.id));
      const merged = [...prev];
      for (const item of mapped) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
      return merged.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    });
  }, []);

  return {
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
  };
}
