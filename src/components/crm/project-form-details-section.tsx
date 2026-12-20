"use client";

import { useState, type ChangeEvent } from "react";
import {
  RiAddLine,
  RiCheckLine,
  RiCloseLine,
  RiDeleteBinLine,
  RiFileTextLine,
  RiImageAddLine,
  RiLayoutGridLine,
  RiStarLine,
  RiUpload2Line,
} from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { cx } from "@/utils/cx";
import {
  isSafeHttpUrl,
  parseNearbyLocation,
  toDisplaySentenceCase,
} from "./project-card-helpers";
import { SectionCard, type ProjectFormState } from "./project-form-sections";

const SUGGESTED_AMENITIES = [
  "9m Asphalt Roads",
  "Underground Drainage (UGD)",
  "Rainwater Harvesting",
  "LED Streetlights",
  "Compound Wall",
  "24/7 CCTV Surveillance",
  "Grand Entrance Arch",
  "Gated Entry",
  "Avenue Plantation",
  "Street Lighting",
  "Drainage",
  "Clubhouse",
];

const SUGGESTED_NEARBY = [
  "STRR / Highway",
  "Town / Market",
  "Tech Park",
  "School",
  "Hospital",
  "Transit Hub",
];

/* ───────────────── Tab 3: Nearby & Amenities ───────────────── */

export function ProjectNearbyAmenitiesSection({
  form,
  onChange,
}: {
  form: ProjectFormState;
  onChange: <K extends keyof ProjectFormState>(key: K, value: ProjectFormState[K]) => void;
}) {
  const [placeInput, setPlaceInput] = useState("");
  const [distInput, setDistInput] = useState("");
  const [amenityInput, setAmenityInput] = useState("");

  const addNearby = () => {
    const place = placeInput.trim();
    if (!place) return;
    const dist = distInput.trim();
    const formatted = dist ? `${place} (${dist})` : place;
    if (!form.nearbyLocations.some((l) => l.toLowerCase() === formatted.toLowerCase())) {
      onChange("nearbyLocations", [...form.nearbyLocations, formatted]);
    }
    setPlaceInput("");
    setDistInput("");
  };

  const addAmenity = (value?: string) => {
    const raw = (value ?? amenityInput).trim();
    if (!raw) return;
    const exists = form.amenities.some((a) => a.toLowerCase() === raw.toLowerCase());
    if (!exists) {
      onChange("amenities", [...form.amenities, raw]);
    }
    if (!value) setAmenityInput("");
  };

  const toggleSuggestedAmenity = (item: string) => {
    const exists = form.amenities.some((a) => a.toLowerCase() === item.toLowerCase());
    if (exists) {
      onChange(
        "amenities",
        form.amenities.filter((a) => a.toLowerCase() !== item.toLowerCase()),
      );
    } else {
      onChange("amenities", [...form.amenities, item]);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <SectionCard
        title="Nearby locations"
        description="Leave distance blank to show the muted 'Add distance' prompt on the card."
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_140px_auto] sm:items-end">
          <Input
            label="Place / landmark"
            placeholder="e.g., STRR / NH-648"
            value={placeInput}
            onChange={setPlaceInput}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addNearby();
              }
            }}
          />
          <Input
            label="Distance / time"
            placeholder="e.g., 2 km"
            value={distInput}
            onChange={setDistInput}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addNearby();
              }
            }}
          />
          <Button
            variant="secondary"
            size="medium"
            leadingIcon={RiAddLine}
            onClick={addNearby}
            disabled={!placeInput.trim()}
          >
            Add
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_NEARBY.filter(
            (s) => !form.nearbyLocations.some((l) => l.toLowerCase().startsWith(s.toLowerCase())),
          ).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => setPlaceInput(suggestion)}
              className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-full border border-dashed border-border-button-default bg-background-primary-default px-2.5 py-0.5 text-caption-1-regular text-text-secondary hover:border-border-button-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <RiAddLine className="size-3" aria-hidden />
              <span>{suggestion}</span>
            </button>
          ))}
        </div>

        {form.nearbyLocations.length > 0 && (
          <ul className="divide-y divide-separator-border rounded-xl border border-separator-border bg-background-primary-default px-3">
            {form.nearbyLocations.map((rawLoc, idx) => {
              const { name, distance, icon: LocIcon } = parseNearbyLocation(rawLoc);
              return (
                <li key={`${rawLoc}-${idx}`} className="flex items-center gap-3 py-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-status-purple-background text-status-purple-text">
                    <LocIcon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1 text-body-medium text-text-primary break-words">
                    {name}
                  </span>
                  <span
                    className={cx(
                      "shrink-0 tabular-nums",
                      distance
                        ? "text-caption-1-semibold text-status-purple-text"
                        : "text-caption-1-medium text-text-tertiary",
                    )}
                  >
                    {distance ?? "Add distance"}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${name}`}
                    onClick={() =>
                      onChange(
                        "nearbyLocations",
                        form.nearbyLocations.filter((_, i) => i !== idx),
                      )
                    }
                    className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-tertiary hover:bg-background-tertiary-error/50 hover:text-text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                  >
                    <RiDeleteBinLine className="size-3.5" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="Amenities"
        description="Toggle common amenities below or type a custom one. Cards display labels in sentence case."
      >
        <div className="flex items-end gap-2">
          <Input
            label="Add custom amenity"
            placeholder="e.g., EV charging station"
            className="min-w-0 flex-1"
            value={amenityInput}
            onChange={setAmenityInput}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addAmenity();
              }
            }}
          />
          <Button
            variant="secondary"
            size="medium"
            leadingIcon={RiAddLine}
            onClick={() => addAmenity()}
            disabled={!amenityInput.trim()}
          >
            Add
          </Button>
        </div>

        {form.amenities.length > 0 && (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {form.amenities.map((item, idx) => (
              <li
                key={`${item}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-primary-default px-3 py-2 text-caption-1-medium text-text-primary"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <RiCheckLine className="size-3.5 shrink-0 text-status-lime-text" aria-hidden />
                  <span className="truncate">{toDisplaySentenceCase(item)}</span>
                </span>
                <button
                  type="button"
                  aria-label={`Remove amenity ${item}`}
                  onClick={() =>
                    onChange(
                      "amenities",
                      form.amenities.filter((_, i) => i !== idx),
                    )
                  }
                  className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-tertiary hover:bg-background-tertiary-error/50 hover:text-text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                >
                  <RiCloseLine className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap gap-1.5 pt-1">
          {SUGGESTED_AMENITIES.filter(
            (s) => !form.amenities.some((a) => a.toLowerCase() === s.toLowerCase()),
          ).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => toggleSuggestedAmenity(item)}
              className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-full border border-dashed border-border-button-default bg-background-primary-default px-2.5 py-0.5 text-caption-1-regular text-text-secondary hover:border-border-button-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <RiAddLine className="size-3" aria-hidden />
              <span>{toDisplaySentenceCase(item)}</span>
            </button>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

/* ────────────────── Tab 4: Media & Documents ────────────────── */

export function ProjectMediaSection({
  form,
  onChange,
  onUploadImages,
  onUploadDoc,
  uploadingAsset,
  onInvalidUrl,
}: {
  form: ProjectFormState;
  onChange: <K extends keyof ProjectFormState>(key: K, value: ProjectFormState[K]) => void;
  onUploadImages: (event: ChangeEvent<HTMLInputElement>) => void;
  onUploadDoc: (event: ChangeEvent<HTMLInputElement>, kind: "brochure" | "layout") => void;
  uploadingAsset: boolean;
  onInvalidUrl: (message: string) => void;
}) {
  const [imageUrlInput, setImageUrlInput] = useState("");

  const addImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    if (!isSafeHttpUrl(url)) {
      onInvalidUrl("Enter a valid http:// or https:// image link.");
      return;
    }
    onChange("images", [...form.images, url]);
    setImageUrlInput("");
  };

  const makeCover = (idx: number) => {
    if (idx <= 0 || idx >= form.images.length) return;
    const picked = form.images[idx];
    const rest = form.images.filter((_, i) => i !== idx);
    onChange("images", [picked, ...rest]);
  };

  return (
    <div className="flex flex-col gap-4">
      <SectionCard
        title="Project photos"
        description="The first photo is used as the hero banner on the project card."
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Input
            label="Paste image URL"
            placeholder="https://…"
            value={imageUrlInput}
            onChange={setImageUrlInput}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addImageUrl();
              }
            }}
          />
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="secondary"
              size="medium"
              onClick={addImageUrl}
              disabled={!imageUrlInput.trim()}
            >
              Add URL
            </Button>
            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-2lg border border-border-button-default bg-background-primary-default px-3 text-body-medium text-text-primary shadow-xs transition-colors hover:border-border-button-hover hover:bg-background-primary-hover focus-within:ring-2 focus-within:ring-border-focus-ring">
              <RiUpload2Line className="size-4" aria-hidden />
              <span>{uploadingAsset ? "Uploading…" : "Upload"}</span>
              <input
                type="file"
                aria-label="Upload project photos"
                accept="image/*"
                multiple
                disabled={uploadingAsset}
                onChange={onUploadImages}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        {form.images.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border-button-default bg-background-primary-default py-8 text-center text-text-tertiary">
            <RiImageAddLine className="size-6 opacity-60" aria-hidden />
            <p className="text-body-medium text-text-secondary">No project photos yet</p>
            <p className="text-caption-1-regular">Upload up to 5 MB images or paste a hosted link.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {form.images.map((src, idx) => (
              <div
                key={`${src.slice(0, 64)}-${idx}`}
                className={cx(
                  "group relative aspect-[16/10] overflow-hidden rounded-xl border bg-background-primary-default",
                  idx === 0 ? "border-status-lime-text/60 ring-1 ring-status-lime-text/30" : "border-separator-border",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- Arbitrary admin-uploaded/external preview URL */}
                <img
                  src={src}
                  alt={`Project photo ${idx + 1}`}
                  className="size-full object-cover"
                />

                {idx === 0 ? (
                  <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-background-primary-default/95 px-2 py-0.5 text-caption-2-semibold text-status-lime-text shadow-xs">
                    <RiStarLine className="size-3" aria-hidden />
                    Cover
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => makeCover(idx)}
                    className="absolute start-2 top-2 cursor-pointer rounded-full bg-background-primary-default/90 px-2 py-0.5 text-caption-2-medium text-text-primary opacity-100 shadow-xs transition-opacity hover:bg-background-primary-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  >
                    Set cover
                  </button>
                )}

                <button
                  type="button"
                  aria-label={`Remove photo ${idx + 1}`}
                  onClick={() =>
                    onChange(
                      "images",
                      form.images.filter((_, i) => i !== idx),
                    )
                  }
                  className="absolute end-2 top-2 flex size-6 cursor-pointer items-center justify-center rounded-full bg-background-primary-default/95 text-text-destructive shadow-xs hover:bg-background-primary-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                >
                  <RiCloseLine className="size-3.5" aria-hidden />
                </button>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SectionCard title="Brochure" description="PDF or hosted URL (max 10 MB).">
          <div className="flex items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-text-primary text-background-primary-default">
              <RiFileTextLine className="size-4" aria-hidden />
            </span>
            <label className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border-button-default bg-background-primary-default px-3 text-body-medium text-text-primary hover:border-border-button-hover hover:bg-background-primary-hover focus-within:ring-2 focus-within:ring-border-focus-ring">
              <RiUpload2Line className="size-4" aria-hidden />
              <span>Upload brochure</span>
              <input
                type="file"
                aria-label="Upload brochure file"
                accept=".pdf,image/*"
                disabled={uploadingAsset}
                onChange={(e) => onUploadDoc(e, "brochure")}
                className="sr-only"
              />
            </label>
          </div>
          {form.brochureName ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-primary-default px-3 py-2">
              <span className="truncate text-caption-1-medium text-text-primary">
                {form.brochureName}
              </span>
              <button
                type="button"
                aria-label="Clear uploaded brochure"
                onClick={() => {
                  onChange("brochureUrl", "");
                  onChange("brochureName", "");
                }}
                className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-tertiary hover:bg-background-tertiary-default hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                <RiCloseLine className="size-3.5" aria-hidden />
              </button>
            </div>
          ) : (
            <Input
              aria-label="Brochure URL"
              placeholder="Or paste https://… link"
              value={form.brochureUrl}
              onChange={(v) => onChange("brochureUrl", v)}
            />
          )}
        </SectionCard>

        <SectionCard title="Layout plan" description="Image, PDF, or hosted URL (max 10 MB).">
          <div className="flex items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border-button-default bg-background-primary-default text-text-primary">
              <RiLayoutGridLine className="size-4" aria-hidden />
            </span>
            <label className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border-button-default bg-background-primary-default px-3 text-body-medium text-text-primary hover:border-border-button-hover hover:bg-background-primary-hover focus-within:ring-2 focus-within:ring-border-focus-ring">
              <RiUpload2Line className="size-4" aria-hidden />
              <span>Upload layout</span>
              <input
                type="file"
                aria-label="Upload layout plan file"
                accept="image/*,.pdf"
                disabled={uploadingAsset}
                onChange={(e) => onUploadDoc(e, "layout")}
                className="sr-only"
              />
            </label>
          </div>
          {form.layoutPlanName ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-primary-default px-3 py-2">
              <span className="truncate text-caption-1-medium text-text-primary">
                {form.layoutPlanName}
              </span>
              <button
                type="button"
                aria-label="Clear uploaded layout plan"
                onClick={() => {
                  onChange("layoutPlanUrl", "");
                  onChange("layoutPlanName", "");
                }}
                className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-tertiary hover:bg-background-tertiary-default hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                <RiCloseLine className="size-3.5" aria-hidden />
              </button>
            </div>
          ) : (
            <Input
              aria-label="Layout Plan URL"
              placeholder="Or paste https://… link"
              value={form.layoutPlanUrl}
              onChange={(v) => onChange("layoutPlanUrl", v)}
            />
          )}
        </SectionCard>
      </div>
    </div>
  );
}
