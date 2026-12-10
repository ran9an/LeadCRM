"use client";

import { useState, type ComponentType } from "react";
import {
  RiCloseLine,
  RiLogoutBoxRLine,
  RiSettings3Line,
  RiSideBarFill,
} from "@remixicon/react";
import type { DashboardNavItem } from "@/components/application/dashboard/dashboard-sidebar";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { Avatar } from "@/components/base/avatar/avatar";
import { Counter } from "@/components/base/badges/counter";
import { Button } from "@/components/base/buttons/button";
import { AlokaBrandLogo } from "@/components/crm/aloka-brand-logo";
import type { CrmUser } from "@/data/crm-data";
import { cx } from "@/utils/cx";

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
      {/* Top workspace header (Sales Rep scoped — no Admin/Manage controls) */}
      <div className="flex flex-col gap-4">
        <div
          className={cx(
            "flex items-center",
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

        <nav className="flex w-full flex-col gap-1">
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
      </div>
    </aside>
  );
}
