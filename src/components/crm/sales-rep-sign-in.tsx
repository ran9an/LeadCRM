"use client";

import { useState, type FormEvent } from "react";
import {
  RiErrorWarningLine,
  RiEyeLine,
  RiEyeOffLine,
  RiLockPasswordLine,
  RiLoginBoxLine,
  RiMailLine,
} from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { InputBase, TextField } from "@/components/base/input/input";
import { Label } from "@/components/base/input/label";
import { AlokaBrandLogo } from "@/components/crm/aloka-brand-logo";
import { cx } from "@/utils/cx";

const loginFieldClassName =
  "h-12 rounded-xl bg-login-input-bg px-3.5 text-login-icon ring-1 ring-inset ring-login-input-border hover:bg-login-input-bg-hover hover:ring-login-input-border-hover focus-within:bg-login-input-bg-hover focus-within:ring-2 focus-within:ring-border-focus-ring";

const loginInputClassName =
  "login-input text-body-regular text-login-text-primary placeholder:text-login-text-placeholder focus:placeholder:text-login-text-muted";

export function SalesRepSignIn({
  onSignIn,
}: {
  onSignIn: (email: string, password: string) => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <main className="login-backdrop relative flex min-h-dvh w-full flex-col items-center justify-center overflow-y-auto px-4 py-5 sm:p-6 lg:p-10">
      <div className="my-auto grid w-full max-w-[1040px] grid-cols-1 overflow-hidden rounded-3xl border border-login-panel-border shadow-login-card md:min-h-[560px] md:grid-cols-[1.08fr_0.92fr]">
        {/* Left panel: Aloka branding, welcome copy & architectural villa visual */}
        <section className="login-hero-surface relative flex min-w-0 flex-col justify-between overflow-hidden">
          <div className="relative z-10 flex flex-col items-start px-5 pt-5 sm:px-9 sm:pt-9 md:px-10 md:pt-10">
            <AlokaBrandLogo
              variant="full"
              className="rounded-2xl border-login-panel-border px-3.5 py-2 shadow-md"
            />

            <div className="mt-6 sm:mt-12 md:mt-14">
              <h1 className="text-display-4-regular text-balance text-login-text-primary sm:text-display-3-regular">
                <span className="block">Welcome to{" "}</span>
                <span className="block">
                  <strong className="font-semibold">Aloka</strong> CRM
                </span>
              </h1>
              <p className="mt-2.5 max-w-sm text-body-regular text-login-text-primary/85 sm:mt-3 sm:text-headline-regular">
                Manage leads. Track progress. Grow together.
              </p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none relative -mt-4 w-full shrink-0 sm:-mt-10 md:-mt-12"
          >
            <img
              src="/brand/aloka-login-villa.jpg"
              alt=""
              width={664}
              height={235}
              className="login-villa-mask block h-[160px] w-full object-cover object-bottom select-none sm:h-[235px] md:h-[250px]"
            />
          </div>
        </section>

        {/* Right panel: Dark navy sign-in form */}
        <section
          aria-labelledby="sign-in-heading"
          className="login-panel-surface flex min-w-0 flex-col justify-center px-5 py-7 sm:px-8 sm:py-12 lg:px-12 lg:py-14"
        >
          <div className="mx-auto flex w-full max-w-[380px] flex-col">
            <header className="mb-6 sm:mb-8">
              <h2
                id="sign-in-heading"
                className="text-display-4-bold text-login-text-primary"
              >
                Sign In
              </h2>
              <p className="mt-1.5 text-body-regular text-login-text-secondary">
                Access your CRM workspace
              </p>
            </header>

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 sm:gap-5">
              <TextField
                type="email"
                isRequired
                value={email}
                onChange={(value) => {
                  setEmail(value);
                  if (error) setError(null);
                }}
                autoComplete="email"
                className="gap-2"
              >
                <Label
                  isRequired
                  className="text-body-medium text-login-text-label [&>span]:text-login-error-asterisk"
                >
                  Work Email
                </Label>
                <InputBase
                  dir="ltr"
                  placeholder="name@alokadevelopers.com"
                  leadingIcon={RiMailLine}
                  fieldClassName={loginFieldClassName}
                  className={loginInputClassName}
                />
              </TextField>

              <TextField
                type={showPassword ? "text" : "password"}
                isRequired
                value={password}
                onChange={(value) => {
                  setPassword(value);
                  if (error) setError(null);
                }}
                autoComplete="current-password"
                className="gap-2"
              >
                <Label
                  isRequired
                  className="text-body-medium text-login-text-label [&>span]:text-login-error-asterisk"
                >
                  Password
                </Label>
                <InputBase
                  placeholder="Enter your password"
                  leadingIcon={RiLockPasswordLine}
                  fieldClassName={loginFieldClassName}
                  className={loginInputClassName}
                  trailingAddon={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      className={cx(
                        "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-login-text-muted transition-colors",
                        "hover:text-login-text-primary",
                        "outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                      )}
                    >
                      {showPassword ? (
                        <RiEyeOffLine className="size-[18px]" aria-hidden />
                      ) : (
                        <RiEyeLine className="size-[18px]" aria-hidden />
                      )}
                    </button>
                  }
                />
              </TextField>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-login-error-border bg-login-error-bg px-3.5 py-2.5 text-caption-1-medium text-login-error-text"
                >
                  <RiErrorWarningLine className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{error}</span>
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                size="medium"
                leadingIcon={RiLoginBoxLine}
                disabled={submitting}
                className="mt-2 h-12 w-full justify-center rounded-xl text-headline-medium shadow-md focus-visible:ring-offset-login-panel"
              >
                {submitting ? "Signing in…" : "Sign In"}
              </Button>
            </form>

            <footer className="mt-6 flex items-center gap-3 sm:mt-8">
              <span aria-hidden="true" className="h-px flex-1 bg-login-divider" />
              <p className="text-caption-1-regular whitespace-nowrap text-login-text-muted">
                Aloka Developers Private Limited
              </p>
              <span aria-hidden="true" className="h-px flex-1 bg-login-divider" />
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
