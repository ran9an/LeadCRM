"use client";

import { useState, type ComponentType } from "react";
import {
  RiCloseLine,
  RiHistoryLine,
  RiLogoutBoxRLine,
  RiSettings3Line,
  RiSideBarFill,
} from "@remixicon/react";
import type { DashboardNavItem } from "@/components/application/dashboard/dashboard-sidebar";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Counter } from "@/components/base/badges/counter";
import { Button } from "@/components/base/buttons/button";
import { Divider } from "@/components/base/divider/divider";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { AlokaBrandLogo } from "@/components/crm/aloka-brand-logo";
import { ScrollFade, useScrollFade } from "@/components/foundations/scroll-fade/scroll-fade";
import type { CrmUser } from "@/data/crm-data";
import {
  CRM_CHANGELOG,
  CRM_RELEASE_DATE,
  CRM_VERSION,
} from "@/data/crm-version";
import { cx } from "@/utils/cx";

const CHANGE_BADGE_META = {
  new: { label: "New", color: "lime" as const },
  fixed: { label: "Fixed", color: "orange" as const },
  improved: { label: "Improved", color: "blue" as const },
};

type IconComponent = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

function SalesNavRow({
  icon: Icon,
  label,
  badge,
  isSelected,
  collapsed,
  href = "#",
  onSelect,
}: {
  icon: IconComponent;
  label: string;
  badge?: string | number;
  isSelected: boolean;
  collapsed: boolean;
  href?: string;
  onSelect?: () => void;
}) {
  return (
    <a
      href={href}
      onClick={onSelect}
      aria-current={isSelected ? "page" : undefined}
      aria-label={label}
      title={collapsed ? label : undefined}
      className={cx(
        "flex items-center justify-between overflow-hidden rounded-2lg p-2 transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
        collapsed ? "w-9" : "w-full",
        isSelected
          ? "bg-accent-600 bg-linear-to-b from-accent-500 to-accent-600 shadow-nav-selected"
          : "hover:bg-background-secondary-hover",
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <Icon
          className={cx(
            "size-5 shrink-0",
            isSelected ? "text-text-white" : "text-foreground-icon-secondary",
          )}
          aria-hidden
        />
        {!collapsed && (
          <span
            className={cx(
              "text-body-medium whitespace-nowrap",
              isSelected ? "text-text-white" : "text-text-secondary",
            )}
          >
            {label}
          </span>
        )}
      </span>
      {!collapsed && badge !== undefined && badge !== 0 && (
        <Counter className={isSelected ? "bg-text-white/20 text-text-white" : undefined}>
          {badge}
        </Counter>
      )}
    </a>
  );
}

export function SalesRepSidebar({
  items,
  selected,
  rep,
  onSignOut,
  onOpenProfile,
  onSelectSection,
  mobile = false,
  onClose,
  className,
}: {
  items: DashboardNavItem[];
  selected: string;
  rep: CrmUser;
  onSignOut: () => void;
  onOpenProfile?: () => void;
  onSelectSection?: (key: string) => void;
  mobile?: boolean;
  onClose?: () => void;
  className?: string;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const navFade = useScrollFade();
  const isAdmin = rep.role === "Admin";

  return (
    <aside
      aria-label="Sales Representative navigation"
      className={cx(
        "flex h-full shrink-0 flex-col justify-between overflow-hidden rounded-3xl border border-border-button-default bg-background-secondary-default p-3 shadow-xs",
        mobile ? "w-full" : collapsed ? "w-[62px]" : "w-[260px]",
        className,
      )}
    >
      {/* Top workspace header + scrollable nav (keeps header & footer pinned) */}
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        <div
          className={cx(
            "flex shrink-0 items-center",
            collapsed ? "flex-col gap-2" : "justify-between gap-2",
          )}
        >
          <div className="flex min-w-0 flex-col gap-1">
            {collapsed && !mobile ? (
              <AlokaBrandLogo variant="mark" />
            ) : (
              <>
                <AlokaBrandLogo variant="full" className="w-fit max-w-full" />
                <p className="truncate ps-1 text-caption-1-regular text-text-tertiary">
                  {isAdmin ? "Aloka CRM Admin Panel" : "Aloka CRM Sales Workspace"}
                </p>
              </>
            )}
          </div>

          {mobile ? (
            <Button
              variant="ghost"
              size="small"
              iconOnly
              leadingIcon={RiCloseLine}
              aria-label="Close navigation"
              onClick={onClose}
            />
          ) : (
            <button
              type="button"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              onClick={() => setCollapsed((prev) => !prev)}
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-foreground-icon-secondary hover:bg-background-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <RiSideBarFill
                className={cx(
                  "size-5 transition-transform duration-300",
                  collapsed ? "rtl:-scale-x-100" : "-scale-x-100 rtl:scale-x-100",
                )}
                aria-hidden
              />
            </button>
          )}
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col">
          <nav
            onScroll={navFade.onScroll}
            className="flex min-h-0 w-full flex-1 flex-col gap-1 overflow-y-auto overscroll-contain pb-2"
          >
            {items.map((item) => (
              <SalesNavRow
                key={item.key}
                icon={item.icon}
                label={item.label}
                badge={item.badge}
                isSelected={selected === item.key}
                collapsed={collapsed && !mobile}
                href={item.href}
                onSelect={() => {
                  onSelectSection?.(item.key);
                  if (mobile) onClose?.();
                }}
              />
            ))}
          </nav>
          <ScrollFade progress={navFade.progress} />
        </div>
      </div>

      {/* Footer: Theme + Signed-in Rep Card + Sign Out */}
      <div className="flex w-full shrink-0 flex-col gap-3">
        {collapsed && !mobile ? (
          <ThemeToggle collapsed />
        ) : (
          <ThemeToggle appearance="sidebar-segmented" />
        )}

        <div
          className={cx(
            "flex flex-col gap-2.5 rounded-2xl border border-separator-border bg-background-primary-default p-2.5",
            collapsed && !mobile && "items-center p-1.5",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onOpenProfile?.();
                if (mobile) onClose?.();
              }}
              aria-label="Edit my profile and password"
              title="Edit profile & password"
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-xl text-start transition-colors hover:bg-background-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <Avatar
                size="sm"
                src={rep.avatarUrl}
                color={rep.avatarColor}
                initials={rep.initials}
              />
              {(!collapsed || mobile) && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body-medium text-text-primary">
                    {rep.name}
                  </p>
                  <p className="truncate text-caption-1-regular text-text-tertiary">
                    {rep.email}
                  </p>
                </div>
              )}
            </button>
            {(!collapsed || mobile) && onOpenProfile && (
              <Button
                variant="secondary"
                iconOnly
                leadingIcon={RiSettings3Line}
                size="small"
                aria-label="Profile settings"
                title="Profile & password settings"
                onClick={() => {
                  onOpenProfile();
                  if (mobile) onClose?.();
                }}
              />
            )}
          </div>

          {collapsed && !mobile ? (
            <Button
              variant="secondary"
              iconOnly
              leadingIcon={RiLogoutBoxRLine}
              size="small"
              aria-label="Sign out"
              onClick={onSignOut}
            />
          ) : (
            <Button
              variant="secondary"
              size="small"
              leadingIcon={RiLogoutBoxRLine}
              onClick={onSignOut}
              className="w-full justify-center"
            >
              Sign out
            </Button>
          )}
        </div>

        {/* CRM Version & Changelog trigger */}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setChangelogOpen(true)}
          aria-label={`Aloka CRM ${CRM_VERSION} — View updates (${CRM_RELEASE_DATE})`}
          title={`Aloka CRM ${CRM_VERSION} (${CRM_RELEASE_DATE}) — View release notes`}
          className={cx(
            "flex min-h-8 w-full cursor-pointer items-center rounded-xl border border-transparent px-2 py-1 text-caption-1-regular text-text-secondary transition-colors hover:border-separator-border hover:bg-background-primary-default hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
            collapsed && !mobile ? "justify-center px-1" : "justify-between gap-2",
          )}
        >
          {collapsed && !mobile ? (
            <span className="tabular-nums text-caption-1-medium text-text-secondary">
              {CRM_VERSION.replace(/\.\d+$/, "")}
            </span>
          ) : (
            <>
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <RiHistoryLine className="size-3.5 shrink-0" aria-hidden />
                <span className="truncate">Aloka CRM</span>
                <span className="shrink-0 tabular-nums text-caption-1-medium text-text-primary">
                  {CRM_VERSION}
                </span>
              </span>
              <span className="shrink-0 text-caption-1-medium text-status-blue-text">
                Updates
              </span>
            </>
          )}
        </button>
      </div>

      <Modal
        isOpen={changelogOpen}
        onOpenChange={setChangelogOpen}
        size="lg"
      >
        {({ close }) => (
          <>
            <ModalHeader
              title={`Aloka CRM Updates · ${CRM_VERSION}`}
              description={`Latest release: ${CRM_RELEASE_DATE}. Track new features, bug fixes, and workflow upgrades.`}
            />
            <ModalBody>
              <div
                tabIndex={0}
                role="region"
                aria-label="Release notes history"
                className="flex flex-col gap-4 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                {CRM_CHANGELOG.map((entry, idx) => (
                  <div key={entry.version} className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <Chip
                          variant="bold"
                          color={idx === 0 ? "blue" : "neutral"}
                          className="shrink-0 tabular-nums"
                        >
                          {entry.version}
                        </Chip>
                        <h3 className="text-body-medium text-text-primary">
                          {entry.title}
                        </h3>
                      </div>
                      <span className="shrink-0 text-caption-1-regular text-text-secondary tabular-nums">
                        {entry.date}
                      </span>
                    </div>
                    <ul className="flex flex-col gap-2">
                      {entry.highlights.map((item, hIdx) => {
                        const meta = CHANGE_BADGE_META[item.type];
                        return (
                          <li
                            key={`${entry.version}-${hIdx}`}
                            className="flex items-start gap-2 text-body-regular text-text-secondary"
                          >
                            <Chip
                              variant="caption"
                              color={meta.color}
                              className="mt-0.5 shrink-0"
                            >
                              {meta.label}
                            </Chip>
                            <span>{item.text}</span>
                          </li>
                        );
                      })}
                    </ul>
                    {idx < CRM_CHANGELOG.length - 1 && <Divider className="mt-1" />}
                  </div>
                ))}
              </div>
            </ModalBody>
            <ModalFooter>
              <Button variant="secondary" onClick={close}>
                Close
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>
    </aside>
  );
}
