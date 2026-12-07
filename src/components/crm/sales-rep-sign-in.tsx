"use client";

import { useState, type FormEvent } from "react";
import {
  RiAdminLine,
  RiLockPasswordLine,
  RiLoginBoxLine,
  RiMailLine,
  RiUserLine,
} from "@remixicon/react";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { AlokaBrandLogo } from "@/components/crm/aloka-brand-logo";

type PortalRole = "rep" | "admin";

export function SalesRepSignIn({
  onSignIn,
}: {
  onSignIn: (email: string, password: string) => Promise<void>;
}) {
  const [portalRole, setPortalRole] = useState<PortalRole>("rep");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSwitchPortal = (nextRole: PortalRole) => {
    setPortalRole(nextRole);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter your work email and password.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSignIn(email, password);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid email or password. Please check your Aloka CRM credentials.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center bg-background-full p-4">
      <div className="absolute end-4 top-4">
        <ThemeToggle appearance="sidebar-segmented" />
      </div>

      <div className="w-full max-w-md rounded-3xl border border-border-button-default bg-background-secondary-default p-6 shadow-sm sm:p-8">
        <div className="mb-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <AlokaBrandLogo variant="full" />
            <Chip variant="subtle" color={portalRole === "admin" ? "purple" : "blue"}>
              {portalRole === "admin" ? "Admin" : "Rep Portal"}
            </Chip>
          </div>
          <div>
            <h1 className="text-title-3-semibold text-balance text-text-primary">
              Aloka CRM: {portalRole === "admin" ? "Admin Panel Sign In" : "Sales Rep Sign In"}
            </h1>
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
            placeholder={
              portalRole === "admin"
                ? "admin@alokadevelopers.com"
                : "name@alokadevelopers.com"
            }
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
            disabled={submitting}
            className="mt-1 w-full justify-center"
          >
            {submitting
              ? "Signing in…"
              : portalRole === "admin"
                ? "Sign In to Admin Panel"
                : "Sign In to My Leads"}
          </Button>
        </form>
      </div>
    </div>
  );
}
