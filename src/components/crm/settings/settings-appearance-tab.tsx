"use client";

import { RiCheckboxCircleFill, RiMoonLine, RiSunLine } from "@remixicon/react";
import {
  SettingsCard,
  SettingsRow,
  SettingsSectionLabel,
} from "@/components/application/settings/settings-rows";
import {
  applyThemeWithTransition,
  ThemeToggle,
  useThemeMode,
  type ThemeMode,
} from "@/components/application/theme/theme-toggle";
import { cx } from "@/utils/cx";

const THEME_OPTIONS: {
  mode: ThemeMode;
  label: string;
  description: string;
  icon: typeof RiSunLine;
}[] = [
  {
    mode: "light",
    label: "Light",
    description: "Bright, crisp surfaces optimized for daytime sales operations.",
    icon: RiSunLine,
  },
  {
    mode: "dark",
    label: "Dark",
    description: "Low-glare dark surfaces for evening reviews and dim rooms.",
    icon: RiMoonLine,
  },
];

export function SettingsAppearanceTab() {
  const theme = useThemeMode();

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex w-full flex-col gap-2">
        <SettingsSectionLabel>Theme</SettingsSectionLabel>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const selected = theme === option.mode;
            return (
              <button
                key={option.mode}
                type="button"
                aria-pressed={selected}
                onClick={(event) => {
                  if (selected) return;
                  const origin =
                    event.clientX === 0 && event.clientY === 0
                      ? null
                      : { x: event.clientX, y: event.clientY };
                  void applyThemeWithTransition(option.mode, {
                    origin,
                    element: event.currentTarget,
                  });
                }}
                className={cx(
                  "flex cursor-pointer flex-col gap-3 rounded-2xl border p-4 text-start transition-colors",
                  "outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                  selected
                    ? "border-accent-500 bg-background-secondary-default shadow-xs"
                    : "border-separator-border bg-background-primary-default hover:bg-background-secondary-default",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-background-tertiary-default text-foreground-icon-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  {selected && (
                    <RiCheckboxCircleFill
                      className="size-5 text-accent-500"
                      aria-hidden
                    />
                  )}
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-body-medium text-text-primary">
                    {option.label}
                  </span>
                  <span className="text-body-2-regular text-text-secondary">
                    {option.description}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex w-full flex-col gap-2">
        <SettingsSectionLabel>Quick Switch</SettingsSectionLabel>
        <SettingsCard>
          <SettingsRow
            label="Appearance mode"
            description="Changes apply immediately and are saved in this browser"
          >
            <ThemeToggle appearance="segmented" size="small" />
          </SettingsRow>
        </SettingsCard>
      </div>
    </div>
  );
}
