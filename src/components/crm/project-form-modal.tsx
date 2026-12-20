"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  RiAddLine,
  RiBuilding2Line,
  RiCheckLine,
} from "@remixicon/react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import {
  Modal,
  ModalBody,
  ModalFooter,
} from "@/components/base/modal/modal";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { toast } from "@/components/base/toast/toast";
import type { ProjectDetail, ProjectStatus } from "@/data/crm-data";
import { cx } from "@/utils/cx";
import { isSafeHttpUrl } from "./project-card-helpers";
import {
  ProjectMediaSection,
  ProjectNearbyAmenitiesSection,
} from "./project-form-details-section";
import {
  ProjectBasicsSection,
  ProjectPricingSection,
  type ProjectFormState,
} from "./project-form-sections";

type FormTab = "basics" | "pricing" | "details" | "media";

const STATUS_CHIP_COLOR: Record<ProjectStatus, ChipColor> = {
  Active: "lime",
  "Pre-Launch": "blue",
  "Sold Out": "rose",
};

const EMPTY_FORM: ProjectFormState = {
  name: "",
  shortCode: "",
  routingKeywords: [],
  location: "",
  reraNumber: "",
  totalPlots: "",
  availablePlots: "",
  pricePerSqFt: "",
  plotSizes: ["30×40 (1200 sq.ft)", "30×50 (1500 sq.ft)"],
  status: "Active",
  amenities: ["Gated Entry", "Street Lighting", "Drainage"],
  nearbyLocations: [],
  images: [],
  googleMapUrl: "",
  brochureUrl: "",
  brochureName: "",
  layoutPlanUrl: "",
  layoutPlanName: "",
  highlights: "",
};

function toFormState(project: ProjectDetail): ProjectFormState {
  return {
    name: project.name,
    shortCode: project.shortCode ?? "",
    routingKeywords: [...(project.routingKeywords ?? [])],
    location: project.location,
    reraNumber: project.reraNumber,
    totalPlots: String(project.totalPlots),
    availablePlots: String(project.availablePlots),
    pricePerSqFt: project.pricePerSqFt,
    plotSizes: [...project.plotSizes],
    status: project.status,
    amenities: [...project.amenities],
    nearbyLocations: [...project.nearbyLocations],
    images: [...(project.images ?? [])],
    googleMapUrl: project.googleMapUrl ?? "",
    brochureUrl: project.brochureUrl ?? "",
    brochureName: project.brochureName ?? "",
    layoutPlanUrl: project.layoutPlanUrl ?? "",
    layoutPlanName: project.layoutPlanName ?? "",
    highlights: project.highlights,
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function createProjectId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `PRJ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  }
  return `PRJ-${Date.now().toString(36).toUpperCase()}`;
}

export interface ProjectFormModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  editingProject: ProjectDetail | null;
  onSave: (project: ProjectDetail, isEditing: boolean) => void | Promise<void>;
  onUploadAsset?: (file: File, folder: string) => Promise<string>;
}

function ProjectFormContent({
  editingProject,
  onSave,
  onUploadAsset,
  close,
}: {
  editingProject: ProjectDetail | null;
  onSave: (project: ProjectDetail, isEditing: boolean) => void | Promise<void>;
  onUploadAsset?: (file: File, folder: string) => Promise<string>;
  close: () => void;
}) {
  const [form, setForm] = useState<ProjectFormState>(() =>
    editingProject ? toFormState(editingProject) : EMPTY_FORM,
  );
  const [tab, setTab] = useState<FormTab>("basics");
  const [activeUploads, setActiveUploads] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<"name" | "location" | "googleMapUrl", string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const uploadingAsset = activeUploads > 0;

  const setField = <K extends keyof ProjectFormState>(
    key: K,
    value: ProjectFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === "name" || key === "location" || key === "googleMapUrl") {
      const errorKey: "name" | "location" | "googleMapUrl" = key;
      setFieldErrors((prev) => {
        if (!prev[errorKey]) return prev;
        const next = { ...prev };
        delete next[errorKey];
        return next;
      });
    }
    if (formError) setFormError(null);
  };

  const handleUploadImages = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setActiveUploads((n) => n + 1);
    const added: string[] = [];
    try {
      for (const file of files) {
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`${file.name} is over 5 MB`, {
            description: "Please upload images under 5 MB or paste an image URL.",
          });
          continue;
        }
        const url = onUploadAsset
          ? await onUploadAsset(file, "photos")
          : await readFileAsDataUrl(file);
        added.push(url);
      }
      if (added.length > 0) {
        setForm((prev) => ({ ...prev, images: [...prev.images, ...added] }));
      }
    } catch (err) {
      toast.error("Photo upload failed", {
        description: err instanceof Error ? err.message : "Could not upload image.",
      });
    } finally {
      setActiveUploads((n) => Math.max(0, n - 1));
      event.target.value = "";
    }
  };

  const handleUploadDoc = async (
    event: ChangeEvent<HTMLInputElement>,
    kind: "brochure" | "layout",
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error(`${file.name} is over 10 MB`, {
        description: "Upload a file under 10 MB or paste a hosted link instead.",
      });
      event.target.value = "";
      return;
    }
    setActiveUploads((n) => n + 1);
    try {
      const url = onUploadAsset
        ? await onUploadAsset(file, kind === "brochure" ? "brochures" : "layouts")
        : await readFileAsDataUrl(file);
      if (kind === "brochure") {
        setForm((prev) => ({ ...prev, brochureUrl: url, brochureName: file.name }));
      } else {
        setForm((prev) => ({ ...prev, layoutPlanUrl: url, layoutPlanName: file.name }));
      }
    } catch (err) {
      toast.error("File upload failed", {
        description: err instanceof Error ? err.message : "Could not upload file.",
      });
    } finally {
      setActiveUploads((n) => Math.max(0, n - 1));
      event.target.value = "";
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (uploadingAsset || saving) return;

    const errors: Partial<Record<"name" | "location" | "googleMapUrl", string>> = {};
    const name = form.name.trim();
    const location = form.location.trim();
    const mapUrl = form.googleMapUrl.trim();

    if (!name) errors.name = "Project name is required.";
    if (!location) errors.location = "Project location is required.";
    if (mapUrl && !isSafeHttpUrl(mapUrl)) {
      errors.googleMapUrl = "Enter a valid http:// or https:// Google Maps link.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setTab("basics");
      setFormError("Fix the highlighted fields in Basics before saving.");
      return;
    }

    const totalPlots = Math.max(0, Number.parseInt(form.totalPlots, 10) || 0);
    const availablePlots =
      totalPlots > 0
        ? Math.max(0, Math.min(totalPlots, Number.parseInt(form.availablePlots, 10) || 0))
        : 0;

    const payload: ProjectDetail = {
      id: editingProject?.id ?? createProjectId(),
      name,
      shortCode: form.shortCode.trim().toUpperCase() || undefined,
      routingKeywords: form.routingKeywords,
      location,
      reraNumber: form.reraNumber.trim() || "RERA Pending",
      totalPlots,
      availablePlots,
      pricePerSqFt: form.pricePerSqFt.trim() || "On Request",
      plotSizes: form.plotSizes.length > 0 ? form.plotSizes : ["30×40 (1200 sq.ft)"],
      status: form.status,
      amenities: form.amenities.length > 0 ? form.amenities : ["Gated Layout"],
      nearbyLocations: form.nearbyLocations,
      images: form.images,
      googleMapUrl: mapUrl || undefined,
      brochureUrl: form.brochureUrl.trim() || undefined,
      brochureName: form.brochureName.trim() || undefined,
      layoutPlanUrl: form.layoutPlanUrl.trim() || undefined,
      layoutPlanName: form.layoutPlanName.trim() || undefined,
      highlights:
        form.highlights.trim() ||
        "Approved plotted development with clear title and ready infrastructure.",
    };

    setSaving(true);
    try {
      await onSave(payload, Boolean(editingProject));
      close();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save project. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const hasBasicsError = Boolean(
    fieldErrors.name || fieldErrors.location || fieldErrors.googleMapUrl,
  );
  const mediaCount =
    form.images.length +
    (form.brochureUrl.trim() ? 1 : 0) +
    (form.layoutPlanUrl.trim() ? 1 : 0);

  return (
    <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      {/* Header matching redesigned ProjectCard identity */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-separator-border px-5 pb-4 pt-1">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-status-blue-background text-status-blue-text">
            <RiBuilding2Line className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="text-title-3-semibold leading-tight text-text-primary">
              {editingProject
                ? `Edit ${form.name.trim() || editingProject.name}`
                : "Add new plot project"}
            </h2>
            <p className="text-caption-1-regular text-text-tertiary">
              Configure specs, pricing, nearby landmarks, amenities, and media.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Chip variant="caption" color={STATUS_CHIP_COLOR[form.status]} className="rounded-full px-2.5 py-1">
            {form.status}
          </Chip>
          {form.shortCode.trim() && (
            <Chip variant="caption" color="blue" className="rounded-md px-2 py-1">
              <span dir="ltr">{form.shortCode.trim().toUpperCase()}</span>
            </Chip>
          )}
        </div>
      </div>

      {/* Section Switcher */}
      <div className="overflow-x-auto border-b border-separator-border px-5 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <SegmentedControl
          aria-label="Project form sections"
          selectedKeys={[tab]}
          onSelectionChange={(keys) => {
            const next = Array.from(keys)[0] as FormTab | undefined;
            if (next) setTab(next);
          }}
        >
          <SegmentedControlItem id="basics">
            <span className="inline-flex items-center gap-1.5">
              <span>Basics</span>
              {hasBasicsError && (
                <span aria-hidden className="size-1.5 rounded-full bg-text-error-primary" />
              )}
            </span>
          </SegmentedControlItem>
          <SegmentedControlItem id="pricing">
            <span className="inline-flex items-center gap-1.5">
              <span>Pricing & plots</span>
              <span className="text-caption-2-medium text-text-tertiary tabular-nums">
                {form.plotSizes.length}
              </span>
            </span>
          </SegmentedControlItem>
          <SegmentedControlItem id="details">
            <span className="inline-flex items-center gap-1.5">
              <span>Nearby & amenities</span>
              <span className="text-caption-2-medium text-text-tertiary tabular-nums">
                {form.nearbyLocations.length + form.amenities.length}
              </span>
            </span>
          </SegmentedControlItem>
          <SegmentedControlItem id="media">
            <span className="inline-flex items-center gap-1.5">
              <span>Media & docs</span>
              {mediaCount > 0 && (
                <span className="text-caption-2-medium text-text-tertiary tabular-nums">
                  {mediaCount}
                </span>
              )}
            </span>
          </SegmentedControlItem>
        </SegmentedControl>
      </div>

      {/* Scrollable Body */}
      <ModalBody className="flex flex-col gap-4 overflow-x-hidden px-5 py-4">
        {tab === "basics" && (
          <ProjectBasicsSection
            form={form}
            onChange={setField}
            fieldErrors={fieldErrors}
          />
        )}

        {tab === "pricing" && (
          <ProjectPricingSection form={form} onChange={setField} />
        )}

        {tab === "details" && (
          <ProjectNearbyAmenitiesSection form={form} onChange={setField} />
        )}

        {tab === "media" && (
          <ProjectMediaSection
            form={form}
            onChange={setField}
            onUploadImages={handleUploadImages}
            onUploadDoc={handleUploadDoc}
            uploadingAsset={uploadingAsset}
            onInvalidUrl={(msg) =>
              toast.error("Invalid image URL", { description: msg })
            }
          />
        )}
      </ModalBody>

      {formError && (
        <div className="px-5 pb-2">
          <p
            role="alert"
            className={cx(
              "rounded-xl border border-border-error-default/40 bg-background-tertiary-error/40 px-3 py-2 text-caption-1-medium text-text-error-primary",
            )}
          >
            {formError}
          </p>
        </div>
      )}

      {/* Sticky Footer */}
      <ModalFooter className="flex w-full items-center justify-between gap-2 border-t border-separator-border px-5 pt-3">
        <Button type="button" variant="secondary" onClick={close} className="w-full sm:w-auto">
          Cancel
        </Button>

        <Button
          type="submit"
          variant="primary"
          leadingIcon={editingProject ? RiCheckLine : RiAddLine}
          disabled={uploadingAsset || saving}
          className="w-full sm:w-auto"
        >
          {uploadingAsset
            ? "Uploading…"
            : saving
              ? "Saving…"
              : editingProject
                ? "Save changes"
                : "Publish project"}
        </Button>
      </ModalFooter>
    </form>
  );
}

export function ProjectFormModal({
  isOpen,
  onOpenChange,
  editingProject,
  onSave,
  onUploadAsset,
}: ProjectFormModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size="xl"
      aria-label={editingProject ? `Edit ${editingProject.name}` : "Add new plot project"}
    >
      {({ close }) => (
        <ProjectFormContent
          key={editingProject?.id ?? "new-project"}
          editingProject={editingProject}
          onSave={onSave}
          onUploadAsset={onUploadAsset}
          close={close}
        />
      )}
    </Modal>
  );
}
