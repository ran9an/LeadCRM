"use client";

import { useState, type FormEvent } from "react";
import {
  RiBuilding4Line,
  RiLockPasswordLine,
  RiLoginBoxLine,
  RiMailLine,
  RiShieldCheckLine,
} from "@remixicon/react";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { SALES_REPS, type SalesRep } from "@/data/crm-data";

export function SalesRepSignIn({
  onSignIn,
}: {
  onSignIn: (rep: SalesRep) => void;
}) {
  const [email, setEmail] = useState("ranjan@alokadevelopers.com");
  const [password, setPassword] = useState("aloka@2026");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    const matched = SALES_REPS.find(
      (rep) =>
        rep.email.toLowerCase() === normalizedEmail &&
        rep.password === password,
    );

    if (!matched) {
      setError("Invalid email or password. Please use your assigned Aloka Developers credentials.");
      return;
    }

    setError(null);
    onSignIn(matched);
  };

  const handleQuickSelect = (rep: SalesRep) => {
    setEmail(rep.email);
    setPassword(rep.password);
    setError(null);
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center bg-background-full p-4">
      <div className="absolute end-4 top-4">
        <ThemeToggle appearance="sidebar-segmented" />
      </div>

      <div className="w-full max-w-md rounded-3xl border border-border-button-default bg-background-secondary-default p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex flex-col gap-3">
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
                  Sales Rep CRM Sign In
                </h1>
              </div>
            </div>
            <Chip variant="subtle" color="blue">
              Rep Portal
            </Chip>
          </div>
          <p className="text-body-regular text-text-tertiary">
            Sign in with your assigned sales representative credentials to view and manage your assigned plot leads.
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
            Sign In to My Leads
          </Button>
        </form>

        <div className="mt-6 border-t border-separator-border pt-4">
          <div className="mb-2.5 flex items-center gap-1.5 text-caption-1-semibold text-text-secondary">
            <RiShieldCheckLine className="size-4 text-foreground-icon-secondary" aria-hidden />
            <span>Sales Rep Demo Credentials</span>
          </div>
          <div className="flex flex-col gap-2">
            {SALES_REPS.map((rep) => {
              const isSelected = email.trim().toLowerCase() === rep.email.toLowerCase();
              return (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => handleQuickSelect(rep)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 text-start transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring ${
                    isSelected
                      ? "border-accent-500 bg-background-primary-default"
                      : "border-border-button-default bg-background-primary-default/50 hover:bg-background-primary-hover"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar size="sm" color={rep.avatarColor} initials={rep.initials} />
                    <div className="min-w-0">
                      <p className="truncate text-body-medium text-text-primary">
                        {rep.name}
                      </p>
                      <p className="truncate text-caption-1-regular text-text-tertiary">
                        {rep.email}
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
