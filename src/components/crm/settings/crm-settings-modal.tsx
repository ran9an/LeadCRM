"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { createPortal } from "react-dom";
import {
  RiCheckboxCircleFill,
  RiCloseLine,
  RiFileList3Line,
  RiGitBranchLine,
  RiHistoryLine,
  RiLinksLine,
  RiPaletteLine,
  RiPlugLine,
  RiPulseLine,
  RiSettings4Line,
  RiUser3Line,
} from "@remixicon/react";
import { Counter } from "@/components/base/badges/counter";
import { useDirection } from "@/components/foundations/direction/direction";
import {
  ScrollFade,
  useScrollFade,
} from "@/components/foundations/scroll-fade/scroll-fade";
import {
  DEFAULT_META_CAPI_CONFIG,
  DEFAULT_PROJECT_NAMES,
  DEFAULT_PROJECT_ROUTING_CONFIG,
  type CrmUser,
  type Lead,
  type MetaCapiConfig,
  type MetaCapiEventLog,
  type ProjectRoutingConfig,
  type WebhookEvent,
} from "@/data/crm-data";
import { CRM_VERSION } from "@/data/crm-version";
import { cx } from "@/utils/cx";
import { SettingsAppearanceTab } from "./settings-appearance-tab";
import { SettingsCapiTab } from "./settings-capi-tab";
import { SettingsConnectionsTab } from "./settings-connections-tab";
import { SettingsGeneralTab } from "./settings-general-tab";
import { SettingsIntegrationsTab } from "./settings-integrations-tab";
import { SettingsProfileTab } from "./settings-profile-tab";
import { SettingsRoutingTab } from "./settings-routing-tab";
import type { MetaIntegrationState, WebhookHealth } from "./settings-shared";
import { SettingsUpdatesTab } from "./settings-updates-tab";
import { SettingsWebhookLogsTab } from "./settings-webhook-logs-tab";

export type CrmSettingsTab =
  | "general"
  | "profile"
  | "appearance"
  | "connections"
  | "integrations"
  | "capi"
  | "routing"
  | "webhook-logs"
  | "updates";

export const CRM_SETTINGS_TABS: CrmSettingsTab[] = [
  "general",
  "profile",
  "appearance",
  "connections",
  "integrations",
  "capi",
  "routing",
  "webhook-logs",
  "updates",
];

type IconComponent = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

interface NavEntry {
  id: CrmSettingsTab;
  label: string;
  icon: IconComponent;
  adminOnly?: boolean;
}

interface NavGroup {
  label: string;
  adminOnly?: boolean;
  items: NavEntry[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { id: "general", label: "General", icon: RiSettings4Line },
      { id: "profile", label: "Profile", icon: RiUser3Line },
      { id: "appearance", label: "Appearance", icon: RiPaletteLine },
    ],
  },
  {
    label: "Integrations",
    adminOnly: true,
    items: [
      {
        id: "connections",
        label: "Connections",
        icon: RiPlugLine,
        adminOnly: true,
      },
      {
        id: "integrations",
        label: "Integrations",
        icon: RiLinksLine,
        adminOnly: true,
      },
      {
        id: "capi",
        label: "Meta CAPI",
        icon: RiPulseLine,
        adminOnly: true,
      },
      {
        id: "routing",
        label: "Project Routing",
        icon: RiGitBranchLine,
        adminOnly: true,
      },
    ],
  },
  {
    label: "Logs & System",
    items: [
      {
        id: "webhook-logs",
        label: "Webhook Logs",
        icon: RiFileList3Line,
        adminOnly: true,
      },
      {
        id: "updates",
        label: "Updates & About",
        icon: RiHistoryLine,
      },
    ],
  },
];

const TAB_META: Record<
  CrmSettingsTab,
  { title: string; subtitle: string; adminOnly?: boolean }
> = {
  general: {
    title: "General",
    subtitle: "Workspace overview, lead routing default, and active session.",
  },
  profile: {
    title: "Profile & Security",
    subtitle: "Personalize your display name, avatar photo, and sign-in password.",
  },
  appearance: {
    title: "Appearance",
    subtitle: "Choose between Light and Dark interface modes.",
  },
  connections: {
    title: "Connections",
    subtitle: "Direct native webhook endpoints, server health, and channel tests.",
    adminOnly: true,
  },
  integrations: {
    title: "Integrations",
    subtitle: "Step-by-step setup guides and Meta Graph API credentials.",
    adminOnly: true,
  },
  capi: {
    title: "Meta CAPI",
    subtitle: "Conversions API triggers, INR plot values, and delivery logs.",
    adminOnly: true,
  },
  routing: {
    title: "Project Routing",
    subtitle: "Dynamic campaign, ad, form, and domain segregation rules.",
    adminOnly: true,
  },
  "webhook-logs": {
    title: "Webhook Ingestion Logs",
    subtitle: "Last 50 live deliveries across websites, portals, ads, and WhatsApp.",
    adminOnly: true,
  },
  updates: {
    title: "Updates & About",
    subtitle: `Aloka CRM ${CRM_VERSION} release history and changelog.`,
  },
};

export interface CrmSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: CrmSettingsTab;
  onTabChange: (tab: CrmSettingsTab) => void;
  user: CrmUser;
  projectsCount: number;
  activeRepsCount: number;
  leads: Lead[];
  webhookEvents: WebhookEvent[];
  projectNames?: string[];
  webhookAutoAssign: boolean;
  metaConfig?: MetaIntegrationState;
  metaCapiConfig?: MetaCapiConfig;
  metaCapiEvents?: MetaCapiEventLog[];
  projectRoutingConfig?: ProjectRoutingConfig;
  onUploadAvatar: (file: File) => Promise<string>;
  onSaveProfile: (input: {
    name: string;
    initials?: string;
    avatarUrl?: string | null;
    clearAvatar?: boolean;
  }) => Promise<unknown>;
  onChangePassword: (newPassword: string) => Promise<void>;
  onSaveMetaConfig?: (next: MetaIntegrationState) => Promise<void>;
  onSaveMetaCapiConfig?: (next: MetaCapiConfig) => Promise<void>;
  onSaveProjectRoutingConfig?: (next: ProjectRoutingConfig) => Promise<void>;
  onReapplyProjectRouting?: (includeRecentAttributed?: boolean) => Promise<void>;
  onToggleAutoAssign: (enabled: boolean) => Promise<void>;
  onRefreshWebhooks: () => Promise<void>;
  onOpenImport?: () => void;
  onSignOut: () => Promise<void> | void;
}

export function CrmSettingsModal({
  isOpen,
  onClose,
  activeTab,
  onTabChange,
  user,
  projectsCount,
  activeRepsCount,
  leads,
  webhookEvents,
  projectNames = DEFAULT_PROJECT_NAMES,
  webhookAutoAssign,
  metaConfig,
  metaCapiConfig = DEFAULT_META_CAPI_CONFIG,
  metaCapiEvents = [],
  projectRoutingConfig = DEFAULT_PROJECT_ROUTING_CONFIG,
  onUploadAvatar,
  onSaveProfile,
  onChangePassword,
  onSaveMetaConfig,
  onSaveMetaCapiConfig,
  onSaveProjectRoutingConfig,
  onReapplyProjectRouting,
  onToggleAutoAssign,
  onRefreshWebhooks,
  onOpenImport,
  onSignOut,
}: CrmSettingsModalProps) {
  const direction = useDirection();
  const isAdmin = user.role === "Admin";

  const [mounted, setMounted] = useState(isOpen);
  const [visible, setVisible] = useState(false);
  const [health, setHealth] = useState<WebhookHealth | null>(null);
  const [savedPhase, setSavedPhase] = useState<"hidden" | "shown" | "leaving">(
    "hidden",
  );

  // Mount synchronously during render when opening so the transition plays
  // without triggering a cascading setState inside useEffect.
  if (isOpen && !mounted) {
    setMounted(true);
  }

  const unmountTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const fade = useScrollFade();
  const resetFade = fade.reset;

  const safeTab: CrmSettingsTab =
    TAB_META[activeTab]?.adminOnly && !isAdmin ? "general" : activeTab;

  const visibleGroups = useMemo(
    () =>
      NAV_GROUPS.filter((g) => !g.adminOnly || isAdmin).map((g) => ({
        ...g,
        items: g.items.filter((item) => !item.adminOnly || isAdmin),
      })),
    [isAdmin],
  );

  const errorLogCount = useMemo(
    () => webhookEvents.filter((e) => e.status === "error").length,
    [webhookEvents],
  );

  const metaReady = Boolean(
    health?.metaConfigured ||
      (metaConfig?.verifyToken?.trim() && metaConfig?.pageAccessToken?.trim()),
  );

  const showSavedToast = useCallback(() => {
    if (savedTimer.current) clearTimeout(savedTimer.current);
    setSavedPhase("shown");
    savedTimer.current = setTimeout(() => {
      setSavedPhase("leaving");
      savedTimer.current = setTimeout(() => setSavedPhase("hidden"), 220);
    }, 2000);
  }, []);

  const handleSelectTab = (next: CrmSettingsTab) => {
    onTabChange(next);
    resetFade();
  };

  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    if (isOpen) {
      if (unmountTimer.current) clearTimeout(unmountTimer.current);
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      resetFade();
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
    } else {
      raf1 = requestAnimationFrame(() => {
        setVisible(false);
        setSavedPhase("hidden");
      });
      unmountTimer.current = setTimeout(() => {
        setMounted(false);
        previousFocusRef.current?.focus();
      }, 300);
    }
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      if (unmountTimer.current) clearTimeout(unmountTimer.current);
      if (savedTimer.current) clearTimeout(savedTimer.current);
    };
  }, [isOpen, resetFade]);

  useEffect(() => {
    if (!isOpen || !isAdmin) return;
    let active = true;
    fetch("/api/webhooks/leads")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: WebhookHealth | null) => {
        if (active && data) setHealth(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isOpen, isAdmin]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    panelRef.current?.focus();
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!mounted || typeof document === "undefined") return null;

  const meta = TAB_META[safeTab];

  const renderContent = () => {
    switch (safeTab) {
      case "profile":
        return (
          <SettingsProfileTab
            user={user}
            onUploadAvatar={onUploadAvatar}
            onSaveProfile={onSaveProfile}
            onChangePassword={onChangePassword}
            onSaved={showSavedToast}
          />
        );
      case "appearance":
        return <SettingsAppearanceTab />;
      case "connections":
        return (
          <SettingsConnectionsTab
            leads={leads}
            events={webhookEvents}
            autoAssignEnabled={webhookAutoAssign}
            health={health}
            metaReady={metaReady}
            onHealthUpdate={setHealth}
            onToggleAutoAssign={onToggleAutoAssign}
            onRefresh={onRefreshWebhooks}
            onSaved={showSavedToast}
          />
        );
      case "integrations":
        return (
          <SettingsIntegrationsTab
            metaConfig={metaConfig}
            onSaveMetaConfig={onSaveMetaConfig}
            onHealthUpdate={setHealth}
            onSaved={showSavedToast}
          />
        );
      case "capi":
        return (
          <SettingsCapiTab
            metaCapiConfig={metaCapiConfig}
            metaCapiEvents={metaCapiEvents}
            onSaveMetaCapiConfig={onSaveMetaCapiConfig}
            onRefresh={onRefreshWebhooks}
            onSaved={showSavedToast}
          />
        );
      case "routing":
        return (
          <SettingsRoutingTab
            leads={leads}
            projectNames={projectNames}
            projectRoutingConfig={projectRoutingConfig}
            onSaveProjectRoutingConfig={onSaveProjectRoutingConfig}
            onReapplyProjectRouting={onReapplyProjectRouting}
            onSaved={showSavedToast}
          />
        );
      case "webhook-logs":
        return (
          <SettingsWebhookLogsTab
            events={webhookEvents}
            onRefresh={onRefreshWebhooks}
          />
        );
      case "updates":
        return <SettingsUpdatesTab />;
      case "general":
      default:
        return (
          <SettingsGeneralTab
            user={user}
            isAdmin={isAdmin}
            projectsCount={projectsCount}
            activeRepsCount={activeRepsCount}
            leadsCount={leads.length}
            webhookAutoAssign={webhookAutoAssign}
            health={health}
            onToggleAutoAssign={onToggleAutoAssign}
            onOpenImport={onOpenImport}
            onSignOut={onSignOut}
            onNavigate={handleSelectTab}
            onClose={onClose}
          />
        );
    }
  };

  return createPortal(
    <div
      dir={direction}
      className="fixed inset-0 z-100 flex items-center justify-center p-3 sm:p-4"
      role="presentation"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close settings"
        tabIndex={-1}
        onClick={onClose}
        className={cx(
          "absolute inset-0 cursor-default bg-black/65 transition-opacity duration-300 ease-out",
          visible ? "opacity-100" : "opacity-0",
        )}
      />

      {/* Transition wrapper (toast floats outside overflow-clip) */}
      <div
        className={cx(
          "relative w-full max-w-[1080px] transform-gpu transition-[opacity,transform,filter] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-[opacity,transform,filter]",
          visible
            ? "scale-100 opacity-100 blur-0"
            : "scale-[0.92] opacity-0 blur-[4px]",
        )}
      >
        {/* Main Centered Settings Dialog */}
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="CRM Settings"
          tabIndex={-1}
          className="relative flex h-[720px] max-h-[calc(100dvh-24px)] w-full overflow-clip rounded-3xl border border-separator-border bg-background-full shadow-dropdown outline-none sm:max-h-[calc(100dvh-32px)]"
        >
          {/* Inner Sidebar Rail */}
          <nav
            aria-label="Settings sections"
            className="flex w-14 shrink-0 flex-col justify-between gap-4 overflow-y-auto border-e border-separator-border bg-background-secondary-default p-2 sm:w-52 sm:p-2.5 lg:w-60"
          >
            <div className="flex flex-col gap-4">
              <div className="hidden items-center justify-between px-2 pt-1.5 sm:flex">
                <span className="text-title-3-semibold text-text-primary">
                  Settings
                </span>
              </div>

              {visibleGroups.map((group) => (
                <div key={group.label} className="flex w-full flex-col gap-1">
                  <span className="hidden px-2 pb-0.5 text-caption-1-semibold text-text-tertiary sm:block">
                    {group.label}
                  </span>
                  <div className="flex w-full flex-col gap-1">
                    {group.items.map((item) => {
                      const selected = item.id === safeTab;
                      const Icon = item.icon;
                      const showErrorBadge =
                        item.id === "webhook-logs" && errorLogCount > 0;
                      const showHealthDot =
                        item.id === "connections" &&
                        health !== null &&
                        !health.serviceRoleConfigured;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-label={item.label}
                          title={item.label}
                          aria-current={selected ? "page" : undefined}
                          onClick={() => handleSelectTab(item.id)}
                          className={cx(
                            "relative flex w-full cursor-pointer items-center justify-center gap-2 rounded-2lg p-2 text-start sm:justify-between",
                            "outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                            selected
                              ? "bg-background-secondary-hover text-text-primary"
                              : "text-text-secondary hover:bg-background-secondary-hover/60 hover:text-text-primary",
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <Icon
                              className={cx(
                                "size-5 shrink-0",
                                selected
                                  ? "text-foreground-icon-primary"
                                  : "text-foreground-icon-secondary",
                              )}
                              aria-hidden
                            />
                            <span
                              className={cx(
                                "hidden truncate text-body-medium sm:block",
                                selected
                                  ? "text-text-primary"
                                  : "text-text-secondary",
                              )}
                            >
                              {item.label}
                            </span>
                          </span>
                          {showErrorBadge && (
                            <span className="hidden sm:inline-flex">
                              <Counter color="neutral">{errorLogCount}</Counter>
                            </span>
                          )}
                          {(showHealthDot || showErrorBadge) && (
                            <span
                              aria-hidden
                              className={cx(
                                "absolute end-1.5 top-1.5 size-2 rounded-full bg-status-rose-text",
                                showErrorBadge && "sm:hidden",
                              )}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Inner Sidebar Footer */}
            <div className="hidden flex-col gap-0.5 border-t border-separator-border px-2 pt-3 pb-1 sm:flex">
              <p className="text-caption-1-medium text-text-primary">
                Aloka CRM
              </p>
              <p className="text-caption-1-regular text-text-tertiary tabular-nums">
                {CRM_VERSION} · {user.role}
              </p>
            </div>
          </nav>

          {/* Right Content Pane */}
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-separator-border px-4 py-4 sm:px-7 sm:py-5">
              <div className="min-w-0">
                <h2 className="truncate text-title-3-semibold text-text-primary">
                  {meta.title}
                </h2>
                <p className="text-body-2-regular text-text-tertiary">
                  {meta.subtitle}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close settings"
                onClick={onClose}
                className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-background-tertiary-default text-foreground-icon-secondary transition-colors hover:bg-background-tertiary-hover outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                <RiCloseLine className="size-4" aria-hidden />
              </button>
            </div>

            <div className="relative min-h-0 flex-1">
              <div
                key={safeTab}
                onScroll={fade.onScroll}
                className="h-full overflow-y-auto overscroll-contain px-4 py-5 sm:px-7 sm:py-6"
              >
                {renderContent()}
              </div>
              <ScrollFade
                progress={fade.progress}
                surfaceClassName="from-background-full"
              />
            </div>
          </div>
        </div>

        {/* Bottom-edge floating Saved toast */}
        <div
          aria-live="polite"
          className={cx(
            "pointer-events-none absolute bottom-0 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1",
            "rounded-full border border-border-button-default bg-background-primary-default py-1 pe-2.5 ps-1.5 shadow-dropdown",
            "transition-[opacity,transform,filter] duration-200 ease-out",
            savedPhase === "shown" &&
              "translate-y-1/2 scale-100 opacity-100 blur-0",
            savedPhase === "hidden" &&
              "translate-y-[calc(50%+12px)] scale-90 opacity-0 blur-[2px]",
            savedPhase === "leaving" &&
              "translate-y-[calc(50%-10px)] scale-90 opacity-0 blur-[2px]",
          )}
        >
          <RiCheckboxCircleFill
            className="size-4 shrink-0 text-status-lime-text"
            aria-hidden
          />
          <span className="text-body-2-medium whitespace-nowrap text-text-primary">
            Saved
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
