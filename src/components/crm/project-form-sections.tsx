"use client";

import { useState, type KeyboardEvent } from "react";
import {
  RiAddLine,
  RiCheckLine,
  RiCloseLine,
  RiMapPinLine,
  RiShieldCheckLine,
  RiShieldLine,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { ProgressTrack } from "@/components/base/progress/progress";
import { Select, SelectItem } from "@/components/base/select/select";
import { Textarea } from "@/components/base/textarea/textarea";
import type { ProjectStatus } from "@/data/crm-data";
import { cx } from "@/utils/cx";
import {
  formatIndicativePrice,
  formatIndianNumber,
  parseBaseRate,
  parseReraInfo,
  splitPlotSizes,
} from "./project-card-helpers";

export interface ProjectFormState {
  name: string;
  shortCode: string;
  routingKeywords: string[];
  location: string;
  reraNumber: string;
  totalPlots: string;
  availablePlots: string;
  pricePerSqFt: string;
  plotSizes: string[];
  status: ProjectStatus;
  amenities: string[];
  nearbyLocations: string[];
  images: string[];
  googleMapUrl: string;
  brochureUrl: string;
  brochureName: string;
  layoutPlanUrl: string;
  layoutPlanName: string;
  highlights: string;
}

const SUGGESTED_PLOT_TAGS = [
  "Corner Plot",
  "East Facing",
  "Park Facing",
  "Odd Site",
];

export function SectionCard({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "flex min-w-0 flex-col gap-3.5 rounded-2xl border border-separator-border bg-background-secondary-default/70 p-4",
        className,
      )}
    >
      <div className="flex flex-col gap-0.5">
        <h3 className="text-caption-1-semibold uppercase tracking-[0.05em] text-text-secondary">
          {title}
        </h3>
        {description && (
          <p className="text-caption-1-regular text-text-tertiary">
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

/* ─────────────────────────── Tab 1: Basics ─────────────────────────── */

export function ProjectBasicsSection({
  form,
  onChange,
  fieldErrors,
}: {
  form: ProjectFormState;
  onChange: <K extends keyof ProjectFormState>(key: K, value: ProjectFormState[K]) => void;
  fieldErrors: Partial<Record<"name" | "location" | "googleMapUrl", string>>;
}) {
  const [keywordInput, setKeywordInput] = useState("");
  const reraInfo = parseReraInfo(form.reraNumber);

  const addKeyword = () => {
    const tokens = keywordInput
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    if (tokens.length === 0) return;
    const next = [...form.routingKeywords];
    for (const token of tokens) {
      if (!next.includes(token)) next.push(token);
    }
    onChange("routingKeywords", next);
    setKeywordInput("");
  };

  const handleKeywordKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addKeyword();
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <SectionCard
        title="Project identity"
        description="Name, short badge code, and current sales status shown on every card."
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
          <Input
            label="Project name"
            isRequired
            placeholder="e.g., Aloka Green County"
            value={form.name}
            isInvalid={Boolean(fieldErrors.name)}
            errorMessage={fieldErrors.name}
            onChange={(v) => onChange("name", v)}
          />
          <Input
            label="Short code"
            placeholder="e.g., AGC"
            value={form.shortCode}
            onChange={(v) => onChange("shortCode", v.toUpperCase())}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select
            label="Project status"
            selectedKey={form.status}
            onSelectionChange={(key) => {
              if (key) onChange("status", String(key) as ProjectStatus);
            }}
          >
            <SelectItem key="Active" id="Active">Active</SelectItem>
            <SelectItem key="Pre-Launch" id="Pre-Launch">Pre-Launch</SelectItem>
            <SelectItem key="Sold Out" id="Sold Out">Sold Out</SelectItem>
          </Select>

          <div className="flex flex-col gap-1">
            <Input
              label="RERA / Approval ID"
              placeholder="e.g., MPA Approved · DC Converted"
              value={form.reraNumber}
              onChange={(v) => onChange("reraNumber", v)}
            />
            {form.reraNumber.trim() && (
              <p className="flex items-center gap-1.5 text-caption-1-regular text-text-secondary">
                {reraInfo.isVerified ? (
                  <RiShieldCheckLine className="size-3.5 shrink-0 text-status-lime-text" aria-hidden />
                ) : (
                  <RiShieldLine className="size-3.5 shrink-0 text-foreground-icon-tertiary" aria-hidden />
                )}
                <span className="truncate">
                  {reraInfo.isVerified ? "Shown as verified badge" : "Shown as pending"}
                  {reraInfo.detail ? ` · ${reraInfo.detail}` : ""}
                </span>
              </p>
            )}
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Location & map">
        <Input
          label="Address / location"
          isRequired
          placeholder="e.g., Arasanahalli, STRR–Whitefield Exit, East Bengaluru"
          leadingIcon={RiMapPinLine}
          value={form.location}
          isInvalid={Boolean(fieldErrors.location)}
          errorMessage={fieldErrors.location}
          onChange={(v) => onChange("location", v)}
        />
        <Input
          label="Google Map link"
          placeholder="https://maps.google.com/?q=…"
          value={form.googleMapUrl}
          isInvalid={Boolean(fieldErrors.googleMapUrl)}
          errorMessage={fieldErrors.googleMapUrl}
          onChange={(v) => onChange("googleMapUrl", v)}
        />
      </SectionCard>

      <SectionCard
        title="Sales pitch & lead routing"
        description="Appears directly under the project title on the card and helps auto-route incoming enquiries."
      >
        <Textarea
          label="Quick pitch & highlights"
          placeholder="e.g., 2.5-acre gated community with 43 villa sites. 100% bank loan eligible (SBI, HDFC, ICICI)."
          value={form.highlights}
          onChange={(v) => onChange("highlights", v)}
          rows={3}
        />

        <div className="flex flex-col gap-2">
          <div className="flex items-end gap-2">
            <Input
              label="Auto-match keywords"
              placeholder="Type keyword (e.g., bhumika, bp1) and press Enter"
              className="min-w-0 flex-1"
              value={keywordInput}
              onChange={setKeywordInput}
              onKeyDown={handleKeywordKeyDown}
            />
            <Button
              variant="secondary"
              size="medium"
              leadingIcon={RiAddLine}
              onClick={addKeyword}
              disabled={!keywordInput.trim()}
            >
              Add
            </Button>
          </div>

          {form.routingKeywords.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {form.routingKeywords.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center gap-1 rounded-lg border border-separator-border bg-background-primary-default px-2.5 py-1 text-caption-1-medium text-text-primary"
                >
                  <span>{kw}</span>
                  <button
                    type="button"
                    aria-label={`Remove keyword ${kw}`}
                    onClick={() =>
                      onChange(
                        "routingKeywords",
                        form.routingKeywords.filter((item) => item !== kw),
                      )
                    }
                    className="flex size-4 cursor-pointer items-center justify-center rounded text-text-tertiary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                  >
                    <RiCloseLine className="size-3.5" aria-hidden />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  );
}

/* ───────────────────── Tab 2: Pricing & Plots ───────────────────── */

export function ProjectPricingSection({
  form,
  onChange,
}: {
  form: ProjectFormState;
  onChange: <K extends keyof ProjectFormState>(key: K, value: ProjectFormState[K]) => void;
}) {
  const [dimInput, setDimInput] = useState("");
  const [areaInput, setAreaInput] = useState("");

  const totalPlots = Math.max(0, Number.parseInt(form.totalPlots, 10) || 0);
  const rawAvail = Math.max(0, Number.parseInt(form.availablePlots, 10) || 0);
  const availablePlots = totalPlots > 0 ? Math.min(totalPlots, rawAvail) : 0;
  const soldOrHeld = Math.max(0, totalPlots - availablePlots);
  const pct = totalPlots > 0 ? (availablePlots / totalPlots) * 100 : 0;
  const baseRate = parseBaseRate(form.pricePerSqFt);

  const { sizes: parsedSizes, tags: parsedTags } = splitPlotSizes(form.plotSizes);

  const addDimension = () => {
    const dim = dimInput.trim().replace(/(\d\s*)[xX](\s*\d)/g, "$1×$2");
    if (!dim) return;

    let area = Number.parseInt(areaInput.replace(/[^\d]/g, ""), 10);
    if (!Number.isFinite(area) || area <= 0) {
      const m = dim.match(/^(\d+(?:\.\d+)?)\s*×\s*(\d+(?:\.\d+)?)$/);
      if (m) area = Math.round(Number.parseFloat(m[1]) * Number.parseFloat(m[2]));
    }

    const label =
      Number.isFinite(area) && area > 0 ? `${dim} (${area} sq.ft)` : dim;

    if (!form.plotSizes.some((s) => s.toLowerCase() === label.toLowerCase())) {
      onChange("plotSizes", [...form.plotSizes, label]);
    }
    setDimInput("");
    setAreaInput("");
  };

  const toggleTag = (tag: string) => {
    const exists = form.plotSizes.some((s) => s.toLowerCase() === tag.toLowerCase());
    if (exists) {
      onChange(
        "plotSizes",
        form.plotSizes.filter((s) => s.toLowerCase() !== tag.toLowerCase()),
      );
    } else {
      onChange("plotSizes", [...form.plotSizes, tag]);
    }
  };

  const removePlotEntry = (indexToRemove: number) => {
    onChange(
      "plotSizes",
      form.plotSizes.filter((_, idx) => idx !== indexToRemove),
    );
  };

  // Match exact indices back to raw plotSizes for safe removal
  const rawEntryIndices = form.plotSizes.map((raw, idx) => {
    const res = splitPlotSizes([raw]);
    return {
      idx,
      raw,
      size: res.sizes[0] ?? null,
      tag: res.tags[0] ?? null,
    };
  });

  const progressFillColor =
    form.status === "Sold Out"
      ? "text-status-rose-text"
      : form.status === "Pre-Launch"
        ? "text-status-blue-text"
        : "text-status-lime-text";

  return (
    <div className="flex flex-col gap-4">
      <SectionCard
        title="Inventory & base rate"
        description="Live preview mirrors the Key Facts panel on the project card."
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            label="Total plots"
            type="number"
            placeholder="e.g., 43"
            value={form.totalPlots}
            onChange={(v) => onChange("totalPlots", v)}
          />
          <Input
            label="Available plots"
            type="number"
            placeholder="e.g., 28"
            value={form.availablePlots}
            onChange={(v) => onChange("availablePlots", v)}
          />
          <Input
            label="Base rate (per sq.ft)"
            placeholder="e.g., ₹3,050 / sq.ft"
            value={form.pricePerSqFt}
            onChange={(v) => onChange("pricePerSqFt", v)}
          />
        </div>

        {/* Live inventory progress preview */}
        <div className="flex flex-col gap-2 rounded-xl border border-separator-border bg-background-primary-default p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-caption-1-medium text-text-secondary tabular-nums">
              {totalPlots === 0
                ? "Plot inventory not set"
                : availablePlots >= totalPlots
                  ? `All ${formatIndianNumber(totalPlots)} plots currently available`
                  : `${formatIndianNumber(soldOrHeld)} of ${formatIndianNumber(totalPlots)} plots sold or held`}
            </span>
            <span className="text-caption-1-semibold text-text-primary tabular-nums">
              {baseRate !== null ? `₹${formatIndianNumber(baseRate)} / sq.ft` : "Rate not set"}
            </span>
          </div>
          <div aria-hidden="true">
            <ProgressTrack percentage={pct} size="sm" className={progressFillColor} />
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Plot dimensions"
        description="Add plot sizes to generate cyan pricing tiles automatically."
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_140px_auto] sm:items-end">
          <Input
            label="Dimension or label"
            placeholder="e.g., 30×40"
            value={dimInput}
            onChange={setDimInput}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addDimension();
              }
            }}
          />
          <Input
            label="Area (sq.ft)"
            type="number"
            placeholder="Auto"
            value={areaInput}
            onChange={setAreaInput}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addDimension();
              }
            }}
          />
          <Button
            variant="secondary"
            size="medium"
            leadingIcon={RiAddLine}
            onClick={addDimension}
            disabled={!dimInput.trim()}
          >
            Add size
          </Button>
        </div>

        {/* Live cyan tile preview */}
        {parsedSizes.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {rawEntryIndices
              .filter((e) => e.size !== null)
              .map(({ idx, size }) => (
                <div
                  key={`${size!.dimension}-${idx}`}
                  className="group relative flex flex-col gap-0.5 rounded-xl border border-status-cyan-text/25 bg-status-cyan-background/45 px-3 py-2.5"
                >
                  <button
                    type="button"
                    aria-label={`Remove plot size ${size!.dimension}`}
                    onClick={() => removePlotEntry(idx)}
                    className="absolute end-1.5 top-1.5 flex size-6 cursor-pointer items-center justify-center rounded-md text-status-cyan-text/70 hover:bg-status-cyan-background hover:text-status-cyan-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                  >
                    <RiCloseLine className="size-3.5" aria-hidden />
                  </button>
                  <p className="pe-6 text-headline-semibold text-status-cyan-text tabular-nums">
                    {size!.dimension}
                  </p>
                  <p className="text-caption-1-regular text-status-cyan-text/90 tabular-nums">
                    {size!.areaLabel}
                  </p>
                  <p className="mt-1 text-caption-1-semibold text-status-cyan-text tabular-nums">
                    {baseRate !== null
                      ? formatIndicativePrice(size!.areaSqFt, baseRate)
                      : "—"}
                  </p>
                </div>
              ))}
          </div>
        )}

        {/* Extra plot tags */}
        <div className="flex flex-col gap-2 pt-1">
          <p className="text-caption-1-medium text-text-secondary">
            Quick plot tags
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_PLOT_TAGS.map((tag) => {
              const selected = form.plotSizes.some((s) => s.toLowerCase() === tag.toLowerCase());
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={cx(
                    "inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-caption-1-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                    selected
                      ? "border-status-cyan-text/35 bg-status-cyan-background text-status-cyan-text"
                      : "border-border-button-default bg-background-primary-default text-text-secondary hover:bg-background-primary-hover hover:text-text-primary",
                  )}
                >
                  {selected ? (
                    <RiCheckLine className="size-3.5" aria-hidden />
                  ) : (
                    <RiAddLine className="size-3.5" aria-hidden />
                  )}
                  <span>{tag}</span>
                </button>
              );
            })}
            {parsedTags
              .filter((t) => !SUGGESTED_PLOT_TAGS.some((s) => s.toLowerCase() === t.toLowerCase()))
              .map((tag) => {
                const entry = rawEntryIndices.find((e) => e.tag === tag);
                return (
                  <Chip key={tag} variant="caption" color="cyan" className="gap-1 rounded-lg px-2.5 py-1">
                    <span>{tag}</span>
                    {entry && (
                      <button
                        type="button"
                        aria-label={`Remove tag ${tag}`}
                        onClick={() => removePlotEntry(entry.idx)}
                        className="cursor-pointer rounded hover:opacity-75"
                      >
                        <RiCloseLine className="size-3" aria-hidden />
                      </button>
                    )}
                  </Chip>
                );
              })}
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
