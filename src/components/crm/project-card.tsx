"use client";

import { useId, useState, type ReactNode } from "react";
import { Focusable } from "react-aria-components";
import {
  RiBuilding2Line,
  RiCheckLine,
  RiDeleteBinLine,
  RiDownloadLine,
  RiEditLine,
  RiExternalLinkLine,
  RiFileCopyLine,
  RiFileTextLine,
  RiGroupLine,
  RiImageLine,
  RiLayoutGridLine,
  RiMapPinLine,
  RiShieldCheckLine,
  RiShieldLine,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { ProgressTrack } from "@/components/base/progress/progress";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
import type { ProjectDetail } from "@/data/crm-data";
import { cx } from "@/utils/cx";
import {
  formatIndicativePrice,
  formatIndianNumber,
  formatLeadCount,
  isSafeDataUrl,
  isSafeHttpUrl,
  parseBaseRate,
  parseNearbyLocation,
  parseReraInfo,
  splitPlotSizes,
  toDisplaySentenceCase,
} from "./project-card-helpers";

export interface ProjectCardProps {
  project: ProjectDetail;
  leadCount: number;
  isAdmin: boolean;
  priorityHero?: boolean;
  onCopyPitch: (project: ProjectDetail) => void;
  onEdit?: (project: ProjectDetail) => void;
  onDelete?: (projectId: string) => void;
  onOpenDocument: (title: string, url: string, fileName?: string) => void;
  onPreviewImage?: (title: string, url: string) => void;
  className?: string;
}

function SectionHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h4
      id={id}
      className="text-caption-1-semibold uppercase tracking-[0.05em] text-text-secondary"
    >
      {children}
    </h4>
  );
}

function DocumentActionButton({
  label,
  url,
  fileName,
  projectName,
  icon: Icon,
  variant,
  missingTooltip,
  onOpenDocument,
}: {
  label: string;
  url?: string;
  fileName?: string;
  projectName: string;
  icon: typeof RiFileTextLine;
  variant: "dark" | "outlined";
  missingTooltip: string;
  onOpenDocument: (title: string, url: string, fileName?: string) => void;
}) {
  const trimmedUrl = url?.trim() ?? "";
  const hasLink = trimmedUrl.length > 0;
  const isDownload = hasLink && isSafeDataUrl(trimmedUrl, "document") && !isSafeDataUrl(trimmedUrl, "image");
  const TrailingIcon = isDownload ? RiDownloadLine : RiExternalLinkLine;

  const baseClasses = cx(
    "inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl px-2.5 text-body-semibold @[340px]:gap-2 @[340px]:px-3.5",
    "button-press-motion outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background-primary-default",
    variant === "dark"
      ? "bg-text-primary text-background-primary-default hover:opacity-90"
      : "border border-border-button-default bg-background-primary-default text-text-primary hover:border-border-button-hover hover:bg-background-primary-hover",
  );

  if (!hasLink) {
    return (
      <TooltipTrigger delay={150}>
        <Focusable>
          <button
            type="button"
            aria-disabled="true"
            onClick={(e) => e.preventDefault()}
            className={cx(
              baseClasses,
              "cursor-not-allowed opacity-45 hover:opacity-45",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{label}</span>
            <RiExternalLinkLine
              className="hidden size-3.5 shrink-0 opacity-70 @[340px]:block"
              aria-hidden
            />
          </button>
        </Focusable>
        <Tooltip placement="top">{missingTooltip}</Tooltip>
      </TooltipTrigger>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onOpenDocument(`${projectName} ${label}`, trimmedUrl, fileName)}
      className={cx(baseClasses, "cursor-pointer")}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      <span className="truncate">{label}</span>
      <TrailingIcon
        className="hidden size-3.5 shrink-0 opacity-80 @[340px]:block"
        aria-hidden
      />
    </button>
  );
}

export function ProjectCard({
  project,
  leadCount,
  isAdmin,
  priorityHero = false,
  onCopyPitch,
  onEdit,
  onDelete,
  onOpenDocument,
  onPreviewImage,
  className,
}: ProjectCardProps) {
  const headingPrefix = useId();
  const [failedHeroSrc, setFailedHeroSrc] = useState<string | null>(null);

  const rawHeroSrc = project.images?.[0]?.trim() || "";
  const isValidHero =
    rawHeroSrc.length > 0 &&
    (isSafeHttpUrl(rawHeroSrc) || isSafeDataUrl(rawHeroSrc, "image"));
  const heroSrc =
    isValidHero && failedHeroSrc !== rawHeroSrc ? rawHeroSrc : undefined;

  const baseRate = parseBaseRate(project.pricePerSqFt);
  const { sizes: plotDimensions, tags: plotTags } = splitPlotSizes(project.plotSizes);
  const reraInfo = parseReraInfo(project.reraNumber);
  const totalPlots = Number.isFinite(project.totalPlots) ? Math.max(0, project.totalPlots) : 0;
  const rawAvailable = Number.isFinite(project.availablePlots) ? Math.max(0, project.availablePlots) : 0;
  const availablePlots = totalPlots > 0 ? Math.min(totalPlots, rawAvailable) : 0;
  const soldOrHeld = Math.max(0, totalPlots - availablePlots);
  const availabilityPct = totalPlots > 0 ? (availablePlots / totalPlots) * 100 : 0;
  const hasLocation = Boolean(project.location?.trim());
  const mapUrl = isSafeHttpUrl(project.googleMapUrl) ? project.googleMapUrl!.trim() : null;
  const pitch = project.highlights?.trim();
  const hasDimensionsGrid = plotDimensions.length > 0;
  const sizeColsClass =
    plotDimensions.length === 1
      ? "grid-cols-1"
      : plotDimensions.length === 2
        ? "grid-cols-2"
        : "grid-cols-2 @[360px]:grid-cols-3";

  const progressFillColor =
    project.status === "Sold Out"
      ? "text-status-rose-text"
      : project.status === "Pre-Launch"
        ? "text-status-blue-text"
        : "text-status-lime-text";

  const statusPillTint =
    project.status === "Active"
      ? "bg-status-lime-background text-status-lime-text"
      : project.status === "Pre-Launch"
        ? "bg-status-blue-background text-status-blue-text"
        : "bg-status-rose-background text-status-rose-text";

  const dimensionsHeadingId = `${headingPrefix}-dimensions`;
  const nearbyHeadingId = `${headingPrefix}-nearby`;
  const amenitiesHeadingId = `${headingPrefix}-amenities`;

  return (
    <article
      className={cx(
        "@container flex h-full flex-col overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-card transition-colors duration-150 hover:border-border-button-hover",
        className,
      )}
    >
      {/* 1. Hero Image */}
      <div className="group/hero relative aspect-[16/9] max-h-[190px] w-full shrink-0 overflow-hidden bg-background-tertiary-default">
        {heroSrc ? (
          <button
            type="button"
            onClick={() => onPreviewImage?.(`${project.name} — Photo 1`, heroSrc)}
            aria-label={`Preview ${project.name} photo`}
            className="block size-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus-ring"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- Arbitrary admin-uploaded/external project URLs */}
            <img
              src={heroSrc}
              alt={`${project.name} entrance`}
              loading={priorityHero ? "eager" : "lazy"}
              decoding="async"
              onError={() => setFailedHeroSrc(rawHeroSrc)}
              className="size-full object-cover transition-transform duration-300 group-hover/hero:scale-[1.02]"
            />
          </button>
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-1.5 text-text-tertiary">
            <RiImageLine className="size-7 opacity-60" aria-hidden />
            <span className="text-caption-1-medium">No project photo</span>
          </div>
        )}

        {/* Top-left Status Overlay Pill — solid backing prevents photo bleed-through in dark mode */}
        <div className="pointer-events-none absolute start-3.5 top-3.5">
          <span className="inline-flex overflow-hidden rounded-full bg-background-primary-default/95 shadow-xs">
            <span
              className={cx(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-caption-1-semibold",
                statusPillTint,
              )}
            >
              <span className="size-1.5 rounded-full bg-current" aria-hidden />
              <span>{project.status}</span>
            </span>
          </span>
        </div>

        {/* Top-right Lead Count Overlay Pill */}
        <div className="pointer-events-none absolute end-3.5 top-3.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-text-primary/95 px-3 py-1 text-caption-1-semibold text-background-primary-default shadow-xs tabular-nums">
            <RiGroupLine className="size-3.5 shrink-0" aria-hidden />
            <span>{formatLeadCount(leadCount)}</span>
          </span>
        </div>
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col gap-6 p-4 @[440px]:p-6">
        {/* 2. Header Block */}
        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-status-blue-background text-status-blue-text">
              <RiBuilding2Line className="size-5" aria-hidden />
            </div>

            <div className="flex min-w-0 flex-1 items-start justify-between gap-2.5 pt-1">
              <h3 className="min-w-0 flex-1 text-title-2-bold text-text-primary break-words">
                {project.name}
              </h3>
              {project.shortCode && (
                <Chip variant="caption" color="blue" className="shrink-0 rounded-md px-2 py-1">
                  <span dir="ltr">{project.shortCode}</span>
                </Chip>
              )}
            </div>
          </div>

          {/* Location */}
          <div className="flex items-start gap-1.5 text-caption-1-regular">
            <RiMapPinLine
              className={cx(
                "mt-0.5 size-3.5 shrink-0",
                hasLocation ? "text-foreground-icon-secondary" : "text-foreground-icon-tertiary",
              )}
              aria-hidden
            />
            {hasLocation ? (
              mapUrl ? (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open in Google Maps"
                  className="line-clamp-2 rounded-sm text-text-secondary underline-offset-2 transition-colors hover:text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                >
                  {project.location}
                </a>
              ) : (
                <span className="line-clamp-2 text-text-secondary">
                  {project.location}
                </span>
              )
            ) : (
              <span className="text-text-tertiary">Update project location</span>
            )}
          </div>

          {/* Quick Pitch paragraph (label removed) */}
          {pitch && (
            <p className="text-body-regular text-pretty text-text-secondary">
              {pitch}
            </p>
          )}
        </div>

        {/* 3. Key Facts Panel */}
        <section
          aria-label="Key project facts"
          className="flex flex-col gap-3.5 rounded-2xl border border-separator-border bg-background-secondary-default p-4"
        >
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 @[360px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.15fr)]">
            {/* Available Plots */}
            <div className="flex flex-col gap-1">
              <p className="text-caption-1-regular text-text-secondary">
                Available plots
              </p>
              <p className="tabular-nums text-body-regular text-text-secondary">
                <span className="text-title-3-bold text-text-primary">
                  {formatIndianNumber(availablePlots)}
                </span>{" "}
                / {formatIndianNumber(totalPlots)}
              </p>
            </div>

            {/* Base Rate */}
            <div className="flex flex-col gap-1">
              <p className="text-caption-1-regular text-text-secondary">
                Base rate
              </p>
              {baseRate !== null ? (
                <p className="tabular-nums text-caption-1-regular text-text-secondary">
                  <span className="text-title-3-bold text-text-primary">
                    ₹{formatIndianNumber(baseRate)}
                  </span>{" "}
                  / sq.ft
                </p>
              ) : (
                <p className="pt-0.5 text-body-medium text-text-tertiary">
                  Not set
                </p>
              )}
            </div>

            {/* RERA ID */}
            <div className="col-span-2 flex flex-col gap-1 @[360px]:col-span-1">
              <p className="text-caption-1-regular text-text-secondary">
                RERA ID
              </p>
              <div className="flex items-start gap-1.5" dir="ltr">
                {reraInfo.isVerified ? (
                  <RiShieldCheckLine
                    className="mt-0.5 size-4 shrink-0 text-status-lime-text"
                    aria-hidden
                  />
                ) : (
                  <RiShieldLine
                    className="mt-0.5 size-4 shrink-0 text-foreground-icon-tertiary"
                    aria-hidden
                  />
                )}
                <div className="min-w-0 break-words">
                  <p className="text-caption-1-semibold text-text-primary break-words">
                    {reraInfo.primary}
                  </p>
                  {reraInfo.detail && (
                    <p className="mt-0.5 text-caption-1-regular text-text-secondary break-words">
                      {reraInfo.detail}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div aria-hidden="true">
              <ProgressTrack
                percentage={availabilityPct}
                size="sm"
                className={progressFillColor}
              />
            </div>
            <p className="text-caption-1-regular text-text-secondary tabular-nums">
              {totalPlots === 0
                ? "Plot inventory not set"
                : availablePlots >= totalPlots
                  ? `All ${formatIndianNumber(totalPlots)} plots currently available`
                  : `${formatIndianNumber(soldOrHeld)} of ${formatIndianNumber(totalPlots)} plots sold or held`}
            </p>
          </div>
        </section>

        {/* 4. Plot Dimensions */}
        {(hasDimensionsGrid || plotTags.length > 0) && (
          <section aria-labelledby={dimensionsHeadingId} className="flex flex-col gap-2.5">
            <SectionHeading id={dimensionsHeadingId}>Plot dimensions</SectionHeading>

            {hasDimensionsGrid && (
              <div className={cx("grid gap-2.5", sizeColsClass)}>
                {plotDimensions.map((size, idx) => (
                  <div
                    key={`${size.dimension}-${size.areaSqFt}-${idx}`}
                    className="flex flex-col gap-0.5 rounded-xl border border-status-cyan-text/25 bg-status-cyan-background/45 px-3 py-2.5"
                  >
                    <p className="text-headline-semibold text-status-cyan-text tabular-nums">
                      {size.dimension}
                    </p>
                    <p className="text-caption-1-regular text-status-cyan-text/90 tabular-nums">
                      {size.areaLabel}
                    </p>
                    <p className="mt-1 text-caption-1-semibold text-status-cyan-text tabular-nums">
                      {baseRate !== null
                        ? formatIndicativePrice(size.areaSqFt, baseRate)
                        : "—"}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {plotTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {plotTags.map((tag, idx) => (
                  <Chip
                    key={`${tag}-${idx}`}
                    variant="caption"
                    color="cyan"
                    className="rounded-lg px-2.5 py-1"
                  >
                    {toDisplaySentenceCase(tag)}
                  </Chip>
                ))}
              </div>
            )}

            {hasDimensionsGrid && (
              <p className="text-caption-1-regular text-text-tertiary">
                {baseRate !== null
                  ? "Indicative price at base rate, before registration and taxes."
                  : "Add a base rate to see indicative prices."}
              </p>
            )}
          </section>
        )}

        {/* 5. Nearby Locations */}
        {project.nearbyLocations.length > 0 && (
          <section aria-labelledby={nearbyHeadingId} className="flex flex-col gap-2.5">
            <SectionHeading id={nearbyHeadingId}>Nearby locations</SectionHeading>
            <ul className="flex flex-col divide-y divide-separator-border">
              {project.nearbyLocations.map((rawLoc, idx) => {
                const { name, distance, icon: LocIcon } = parseNearbyLocation(rawLoc);
                return (
                  <li
                    key={`${rawLoc}-${idx}`}
                    className="flex items-center gap-3 py-2.5 first:pt-0.5 last:pb-0.5"
                  >
                    <span className="flex size-8.5 shrink-0 items-center justify-center rounded-xl bg-status-purple-background text-status-purple-text">
                      <LocIcon className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1 text-body-medium text-text-primary break-words">
                      {name}
                    </span>
                    <span
                      className={cx(
                        "shrink-0 tabular-nums",
                        distance
                          ? "text-body-semibold text-status-purple-text"
                          : "text-body-medium text-text-tertiary",
                      )}
                    >
                      {distance ?? "Add distance"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* 6. Amenities */}
        {project.amenities.length > 0 && (
          <section aria-labelledby={amenitiesHeadingId} className="flex flex-col gap-2.5">
            <SectionHeading id={amenitiesHeadingId}>Amenities</SectionHeading>
            <ul className="grid grid-cols-1 gap-2 @[320px]:grid-cols-2">
              {project.amenities.map((item, idx) => (
                <li
                  key={`${item}-${idx}`}
                  className="flex items-start gap-2 rounded-xl bg-background-secondary-default px-3 py-2 text-caption-1-medium text-text-secondary"
                >
                  <RiCheckLine
                    className="mt-0.5 size-3.5 shrink-0 text-foreground-icon-secondary"
                    aria-hidden
                  />
                  <span className="min-w-0 break-words">
                    {toDisplaySentenceCase(item)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 7. Footer pinned to bottom */}
        <div className="mt-auto flex flex-col gap-3.5 pt-1">
          <div className="grid grid-cols-1 gap-2.5 @[240px]:grid-cols-2">
            <DocumentActionButton
              label="Brochure"
              url={project.brochureUrl}
              fileName={project.brochureName}
              projectName={project.name}
              icon={RiFileTextLine}
              variant="dark"
              missingTooltip="No brochure uploaded yet"
              onOpenDocument={onOpenDocument}
            />
            <DocumentActionButton
              label="Layout plan"
              url={project.layoutPlanUrl}
              fileName={project.layoutPlanName}
              projectName={project.name}
              icon={RiLayoutGridLine}
              variant="outlined"
              missingTooltip="No layout plan uploaded yet"
              onOpenDocument={onOpenDocument}
            />
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-separator-border pt-3.5">
            <Button
              variant="secondary"
              size="medium"
              leadingIcon={RiFileCopyLine}
              onClick={() => onCopyPitch(project)}
              title="Copy project details for WhatsApp/call"
              className="h-11 rounded-xl px-4"
            >
              Copy
            </Button>

            {isAdmin && (
              <div className="flex items-center gap-2">
                {onEdit && (
                  <Button
                    variant="secondary"
                    size="medium"
                    iconOnly
                    leadingIcon={RiEditLine}
                    aria-label={`Edit ${project.name}`}
                    title={`Edit ${project.name}`}
                    onClick={() => onEdit(project)}
                    className="size-11 rounded-xl p-0"
                  />
                )}
                {onDelete && (
                  <Button
                    variant="secondary"
                    size="medium"
                    iconOnly
                    leadingIcon={RiDeleteBinLine}
                    aria-label={`Delete ${project.name}`}
                    title={`Delete ${project.name}`}
                    onClick={() => onDelete(project.id)}
                    className="size-11 rounded-xl p-0 text-text-destructive hover:border-border-error-default/60 hover:bg-background-tertiary-error/50 hover:text-text-destructive"
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
