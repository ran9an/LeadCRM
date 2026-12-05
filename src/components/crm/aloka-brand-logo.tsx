"use client";

import { cx } from "@/utils/cx";

export function AlokaBrandLogo({
  variant = "full",
  className,
}: {
  variant?: "full" | "mark";
  className?: string;
}) {
  if (variant === "mark") {
    return (
      <div
        className={cx(
          "flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-separator-border bg-brand-logo-surface p-1",
          className,
        )}
      >
        <img
          src="/brand/aloka-logo.png"
          alt="Aloka CRM"
          width={1024}
          height={247}
          className="h-full w-full object-cover object-left"
        />
      </div>
    );
  }

  return (
    <div
      className={cx(
        "inline-flex items-center overflow-hidden rounded-xl border border-separator-border bg-brand-logo-surface px-2.5 py-1.5",
        className,
      )}
    >
      <img
        src="/brand/aloka-logo.png"
        alt="Aloka Developers Private Limited"
        width={1024}
        height={247}
        className="h-7 w-auto object-contain"
      />
    </div>
  );
}
