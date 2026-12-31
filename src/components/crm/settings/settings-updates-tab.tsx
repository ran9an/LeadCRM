"use client";

import {
  SettingsCard,
  SettingsRow,
  SettingsSectionLabel,
} from "@/components/application/settings/settings-rows";
import { Chip } from "@/components/base/badges/chip";
import { Divider } from "@/components/base/divider/divider";
import {
  CRM_CHANGELOG,
  CRM_RELEASE_DATE,
  CRM_VERSION,
} from "@/data/crm-version";

const CHANGE_BADGE_META = {
  new: { label: "New", color: "lime" as const },
  fixed: { label: "Fixed", color: "orange" as const },
  improved: { label: "Improved", color: "blue" as const },
};

export function SettingsUpdatesTab() {
  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex w-full flex-col gap-2">
        <SettingsSectionLabel>Application</SettingsSectionLabel>
        <SettingsCard>
          <SettingsRow
            label="Aloka CRM"
            description="Real estate sales operations & plotted-development CRM"
          >
            <Chip variant="bold" color="blue" className="tabular-nums">
              {CRM_VERSION}
            </Chip>
          </SettingsRow>
          <SettingsRow
            label="Latest release date"
            description="Current deployed version metadata"
          >
            <span className="text-body-2-regular text-text-secondary tabular-nums">
              {CRM_RELEASE_DATE}
            </span>
          </SettingsRow>
        </SettingsCard>
      </div>

      <div className="flex w-full flex-col gap-2">
        <SettingsSectionLabel>Release Notes History</SettingsSectionLabel>
        <div className="flex flex-col gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4">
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
      </div>
    </div>
  );
}
