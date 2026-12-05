"use client";

import { useState, type FormEvent } from "react";
import {
  RiAdminLine,
  RiBuilding4Line,
  RiLockPasswordLine,
  RiLoginBoxLine,
  RiMailLine,
  RiShieldCheckLine,
  RiUserLine,
} from "@remixicon/react";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { ADMIN_USER, type CrmUser, type SalesRep } from "@/data/crm-data";

type PortalRole = "rep" | "admin";

export function SalesRepSignIn({
  salesReps,
  onSignIn,
}: {
  salesReps: SalesRep[];
  onSignIn: (user: CrmUser) => void;
}) {
  const [portalRole, setPortalRole] = useState<PortalRole>("rep");
  const [email, setEmail] = useState(
    salesReps[0]?.email ?? "ranjan@alokadevelopers.com",
  );
  const [password, setPassword] = useState(
    salesReps[0]?.password ?? "aloka@2026",
  );
  const [error, setError] = useState<string | null>(null);

  const handleSwitchPortal = (nextRole: PortalRole) => {
    setPortalRole(nextRole);
    setError(null);
    if (nextRole === "admin") {
      setEmail(ADMIN_USER.email);
      setPassword(ADMIN_USER.password);
    } else {
      setEmail(salesReps[0]?.email ?? "");
      setPassword(salesReps[0]?.password ?? "");
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (
      ADMIN_USER.email.toLowerCase() === normalizedEmail &&
      ADMIN_USER.password === password
    ) {
      setError(null);
      onSignIn(ADMIN_USER);
      return;
    }

    const matchedRep = salesReps.find(
      (rep) =>
        rep.email.toLowerCase() === normalizedEmail &&
        rep.password === password,
    );

    if (!matchedRep) {
      setError(
        "Invalid email or password. Please check your Aloka Developers CRM credentials.",
      );
      return;
    }

    setError(null);
    onSignIn(matchedRep);
  };

  const handleQuickSelect = (user: CrmUser) => {
    setEmail(user.email);
    setPassword(user.password);
    setError(null);
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center bg-background-full p-4">
      <div className="absolute end-4 top-4">
        <ThemeToggle appearance="sidebar-segmented" />
      </div>

      <div className="w-full max-w-md rounded-3xl border border-border-button-default bg-background-secondary-default p-6 shadow-sm sm:p-8">
        <div className="mb-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex size-10 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
                <RiBuilding4Line className="size-5" aria-hidden />
              </div>
              <div>
                <p className="text-caption-1-semibold text-text-secondary">
                  Aloka Developers
                </p>
                <h1 className="text-title-3-semibold text-text-primary">
                  {portalRole === "admin" ? "Admin Panel Sign In" : "Sales Rep CRM Sign In"}
                </h1>
              </div>
            </div>
            <Chip variant="subtle" color={portalRole === "admin" ? "purple" : "blue"}>
              {portalRole === "admin" ? "Admin" : "Rep Portal"}
            </Chip>
          </div>

          <SegmentedControl
            aria-label="Select portal login role"
            selectedKeys={[portalRole]}
            onSelectionChange={(keys) => {
              const first = Array.from(keys)[0] as PortalRole | undefined;
              if (first) handleSwitchPortal(first);
            }}
            className="w-full"
          >
            <SegmentedControlItem id="rep">
              <span className="inline-flex items-center gap-1.5">
                <RiUserLine className="size-4" aria-hidden />
                <span>Sales Rep</span>
              </span>
            </SegmentedControlItem>
            <SegmentedControlItem id="admin">
              <span className="inline-flex items-center gap-1.5">
                <RiAdminLine className="size-4" aria-hidden />
                <span>Admin Panel</span>
              </span>
            </SegmentedControlItem>
          </SegmentedControl>

          <p className="text-body-regular text-text-tertiary">
            {portalRole === "admin"
              ? "Sign in with Administrator credentials to monitor rep progress, manage reps, and assign leads."
              : "Sign in with your assigned sales representative credentials to view and manage your assigned plot leads."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Work Email"
            type="email"
            isRequired
            value={email}
            onChange={(value) => {
              setEmail(value);
              if (error) setError(null);
            }}
            placeholder="name@alokadevelopers.com"
            leadingIcon={RiMailLine}
            autoComplete="email"
          />

          <Input
            label="Password"
            type="password"
            isRequired
            value={password}
            onChange={(value) => {
              setPassword(value);
              if (error) setError(null);
            }}
            placeholder="Enter your password"
            leadingIcon={RiLockPasswordLine}
            autoComplete="current-password"
          />

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-border-error-default bg-background-primary-default px-3 py-2 text-caption-1-medium text-text-error-primary"
            >
              {error}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="medium"
            leadingIcon={RiLoginBoxLine}
            className="mt-1 w-full justify-center"
          >
            {portalRole === "admin" ? "Sign In to Admin Panel" : "Sign In to My Leads"}
          </Button>
        </form>

        <div className="mt-6 border-t border-separator-border pt-4">
          <div className="mb-2.5 flex items-center gap-1.5 text-caption-1-semibold text-text-secondary">
            <RiShieldCheckLine className="size-4 text-foreground-icon-secondary" aria-hidden />
            <span>
              {portalRole === "admin" ? "Admin Demo Credentials" : "Sales Rep Demo Credentials"}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {(portalRole === "admin" ? [ADMIN_USER] : salesReps).map((user) => {
              const isSelected = email.trim().toLowerCase() === user.email.toLowerCase();
              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => handleQuickSelect(user)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 text-start transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring ${
                    isSelected
                      ? "border-accent-500 bg-background-primary-default"
                      : "border-border-button-default bg-background-primary-default/50 hover:bg-background-primary-hover"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar size="sm" color={user.avatarColor} initials={user.initials} />
                    <div className="min-w-0">
                      <p className="truncate text-body-medium text-text-primary">
                        {user.name}
                      </p>
                      <p className="truncate text-caption-1-regular text-text-tertiary">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <Chip variant="subtle" color={isSelected ? "blue" : "neutral"}>
                    {isSelected ? "Selected" : "Fill"}
                  </Chip>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
