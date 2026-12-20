"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import {
  RiAddLine,
  RiCloseLine,
  RiEditLine,
  RiImageAddLine,
  RiMapPinLine,
  RiUpload2Line,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import {
  AlertDialog,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { SearchField } from "@/components/base/search-field/search-field";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { Select, SelectItem } from "@/components/base/select/select";
import { Textarea } from "@/components/base/textarea/textarea";
import { toast } from "@/components/base/toast/toast";
import type { Lead, ProjectDetail, ProjectStatus } from "@/data/crm-data";
import { ProjectCard } from "./project-card";
import {
  isImageAssetUrl,
  isSafeDataUrl,
  isSafeHttpUrl,
  splitPreservingParens,
} from "./project-card-helpers";

export { ProjectCard } from "./project-card";
export type { ProjectCardProps } from "./project-card";

const STATUS_FILTERS: ("All" | ProjectStatus)[] = [
  "All",
  "Active",
  "Pre-Launch",
  "Sold Out",
];

interface ProjectFormState {
  name: string;
  shortCode: string;
  routingKeywordsText: string;
  location: string;
  reraNumber: string;
  totalPlots: string;
  availablePlots: string;
  pricePerSqFt: string;
  plotSizesText: string;
  status: ProjectStatus;
  amenitiesText: string;
  nearbyLocationsText: string;
  images: string[];
  imageUrlInput: string;
  googleMapUrl: string;
  brochureUrl: string;
  brochureName: string;
  layoutPlanUrl: string;
  layoutPlanName: string;
  highlights: string;
}

const EMPTY_FORM: ProjectFormState = {
  name: "",
  shortCode: "",
  routingKeywordsText: "",
  location: "",
  reraNumber: "",
  totalPlots: "120",
  availablePlots: "40",
  pricePerSqFt: "Update rate / sq.ft",
  plotSizesText: "30×40 (1200 sq.ft), 40×60 (2400 sq.ft)",
  status: "Active",
  amenitiesText: "Gated Community, Concrete Roads, Underground Cabling, 24/7 Security",
  nearbyLocationsText: "Main Highway, School, Hospital",
  images: [],
  imageUrlInput: "",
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
    routingKeywordsText: (project.routingKeywords ?? []).join(", "),
    location: project.location,
    reraNumber: project.reraNumber,
    totalPlots: String(project.totalPlots),
    availablePlots: String(project.availablePlots),
    pricePerSqFt: project.pricePerSqFt,
    plotSizesText: project.plotSizes.join(", "),
    status: project.status,
    amenitiesText: project.amenities.join(", "),
    nearbyLocationsText: project.nearbyLocations.join(", "),
    images: project.images ?? [],
    imageUrlInput: "",
    googleMapUrl: project.googleMapUrl ?? "",
    brochureUrl: project.brochureUrl ?? "",
    brochureName: project.brochureName ?? "",
    layoutPlanUrl: project.layoutPlanUrl ?? "",
    layoutPlanName: project.layoutPlanName ?? "",
    highlights: project.highlights,
  };
}

function splitTags(raw: string): string[] {
  return splitPreservingParens(raw);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function ProjectsPanel({
  projects,
  leads,
  isAdmin,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onUploadAsset,
}: {
  projects: ProjectDetail[];
  leads: Lead[];
  isAdmin: boolean;
  onAddProject: (project: ProjectDetail) => void | Promise<void>;
  onUpdateProject: (project: ProjectDetail) => void | Promise<void>;
  onDeleteProject: (projectId: string) => void | Promise<void>;
  onUploadAsset?: (file: File, folder: string) => Promise<string>;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | ProjectStatus>("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectDetail | null>(null);
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);
  const [activeUploads, setActiveUploads] = useState(0);
  const uploadingAsset = activeUploads > 0;
  const [formError, setFormError] = useState<string | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<ProjectDetail | null>(null);
  const [previewAsset, setPreviewAsset] = useState<{
    title: string;
    url: string;
  } | null>(null);

  const leadCountByProject = useMemo(() => {
    const map = new Map<string, number>();
    for (const lead of leads) {
      const key = lead.project.trim().toLowerCase();
      if (!key) continue;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [leads]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "All" && p.status !== statusFilter) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          (p.shortCode?.toLowerCase().includes(q) ?? false) ||
          (p.routingKeywords?.some((k) => k.toLowerCase().includes(q)) ?? false) ||
          p.location.toLowerCase().includes(q) ||
          p.reraNumber.toLowerCase().includes(q) ||
          p.plotSizes.some((s) => s.toLowerCase().includes(q)) ||
          p.amenities.some((a) => a.toLowerCase().includes(q)) ||
          p.nearbyLocations.some((n) => n.toLowerCase().includes(q)) ||
          p.highlights.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [projects, search, statusFilter]);

  const totalAvailable = useMemo(
    () => projects.reduce((sum, p) => sum + p.availablePlots, 0),
    [projects],
  );

  const openCreateModal = () => {
    setEditingProject(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (project: ProjectDetail) => {
    setEditingProject(project);
    setForm(toFormState(project));
    setFormError(null);
    setModalOpen(true);
  };

  const handleImageFiles = async (event: ChangeEvent<HTMLInputElement>) => {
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

  const handleDocUpload = async (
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
        setForm((prev) => ({
          ...prev,
          brochureUrl: url,
          brochureName: file.name,
        }));
      } else {
        setForm((prev) => ({
          ...prev,
          layoutPlanUrl: url,
          layoutPlanName: file.name,
        }));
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

  const handleAddImageUrl = () => {
    const url = form.imageUrlInput.trim();
    if (!url) return;
    if (!isSafeHttpUrl(url)) {
      toast.error("Invalid image URL", {
        description: "Enter a valid http:// or https:// image link.",
      });
      return;
    }
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, url],
      imageUrlInput: "",
    }));
  };

  const handleSave = () => {
    const name = form.name.trim();
    const location = form.location.trim();
    if (!name || !location) {
      setFormError("Project name and location are required.");
      return;
    }

    const totalPlots = Math.max(1, Number.parseInt(form.totalPlots, 10) || 0);
    const availablePlots = Math.max(
      0,
      Math.min(totalPlots, Number.parseInt(form.availablePlots, 10) || 0),
    );
    const plotSizes = splitTags(form.plotSizesText);
    const amenities = splitTags(form.amenitiesText);
    const nearbyLocations = splitTags(form.nearbyLocationsText);

    const payload: ProjectDetail = {
      id: editingProject?.id ?? `PRJ-${Math.floor(105 + Math.random() * 890)}`,
      name,
      shortCode: form.shortCode.trim().toUpperCase() || undefined,
      routingKeywords: splitTags(form.routingKeywordsText).map((k) => k.toLowerCase()),
      location,
      reraNumber: form.reraNumber.trim() || "RERA Pending",
      totalPlots,
      availablePlots,
      pricePerSqFt: form.pricePerSqFt.trim() || "On Request",
      plotSizes: plotSizes.length > 0 ? plotSizes : ["30×40 (1200 sq.ft)"],
      status: form.status,
      amenities: amenities.length > 0 ? amenities : ["Gated Layout"],
      nearbyLocations,
      images: form.images,
      googleMapUrl: form.googleMapUrl.trim() || undefined,
      brochureUrl: form.brochureUrl.trim() || undefined,
      brochureName: form.brochureName.trim() || undefined,
      layoutPlanUrl: form.layoutPlanUrl.trim() || undefined,
      layoutPlanName: form.layoutPlanName.trim() || undefined,
      highlights:
        form.highlights.trim() ||
        "Approved plotted development with clear title and ready infrastructure.",
    };

    if (editingProject) {
      onUpdateProject(payload);
    } else {
      onAddProject(payload);
    }
    setModalOpen(false);
  };

  const handleCopyPitch = async (project: ProjectDetail) => {
    const lines = [
      `${project.name} — ${project.location}`,
      `Status: ${project.status} | Rate: ${project.pricePerSqFt}`,
      `Available Plots: ${project.availablePlots} / ${project.totalPlots}`,
      `Plot Sizes: ${project.plotSizes.join(", ")}`,
      `RERA: ${project.reraNumber}`,
      project.nearbyLocations.length > 0
        ? `Nearby: ${project.nearbyLocations.join(", ")}`
        : "",
      isSafeHttpUrl(project.googleMapUrl)
        ? `Google Map: ${project.googleMapUrl!.trim()}`
        : "",
      isSafeHttpUrl(project.brochureUrl)
        ? `Brochure: ${project.brochureUrl!.trim()}`
        : "",
      isSafeHttpUrl(project.layoutPlanUrl)
        ? `Layout Plan: ${project.layoutPlanUrl!.trim()}`
        : "",
      `Highlights: ${project.highlights}`,
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Project brief copied", {
        description: `${project.name} details copied for quick sharing.`,
      });
    } catch {
      toast.info(project.name, {
        description: `${project.location} (${project.pricePerSqFt}, ${project.availablePlots} plots available).`,
      });
    }
  };

  const openDocument = (title: string, url: string, fileName?: string) => {
    const trimmed = url.trim();
    if (isImageAssetUrl(trimmed)) {
      setPreviewAsset({ title, url: trimmed });
      return;
    }
    if (isSafeDataUrl(trimmed, "document")) {
      const link = document.createElement("a");
      link.href = trimmed;
      link.download = fileName || `${title.toLowerCase().replace(/\s+/g, "-")}.pdf`;
      link.click();
      return;
    }
    if (isSafeHttpUrl(trimmed)) {
      window.open(trimmed, "_blank", "noopener,noreferrer");
    } else {
      toast.error("Invalid link", {
        description: "Only http:// or https:// links and PDF/image uploads can be opened.",
      });
    }
  };

  return (
    <section className="flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-title-3-semibold text-text-primary">
              Aloka Plot Projects Directory
            </h2>
            <Chip variant="caption" color="blue" className="rounded-md px-2 py-0.5">
              {`${projects.length} ${projects.length === 1 ? "Project" : "Projects"}`}
            </Chip>
            <Chip variant="caption" color="lime" className="rounded-md px-2 py-0.5">
              {totalAvailable} Plots Available
            </Chip>
          </div>
          <p className="max-w-2xl text-body-regular text-text-secondary">
            {isAdmin
              ? "Manage project photos, Google Maps, brochures, layout plans, nearby locations, and amenities. Changes appear immediately for all sales reps."
              : "Quick-reference project specs, pictures, Google Map, brochure, layout plan, nearby locations, and amenities."}
          </p>
        </div>

        <div className="flex w-full shrink-0 flex-wrap items-center gap-2.5 lg:w-auto">
          <SearchField
            aria-label="Search projects"
            placeholder="Search project, location…"
            size="medium"
            value={search}
            onChange={setSearch}
            className="w-full sm:w-64"
          />
          {isAdmin && (
            <Button
              variant="primary"
              size="medium"
              leadingIcon={RiAddLine}
              onClick={openCreateModal}
              className="rounded-xl px-4"
            >
              Add project
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <SegmentedControl
          aria-label="Filter projects by status"
          selectedKeys={[statusFilter]}
          onSelectionChange={(keys) => {
            const first = Array.from(keys)[0] as "All" | ProjectStatus | undefined;
            if (first) setStatusFilter(first);
          }}
        >
          {STATUS_FILTERS.map((st) => (
            <SegmentedControlItem key={st} id={st}>
              {st}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-10 text-center text-body-regular text-text-tertiary">
          No projects match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-2">
          {filteredProjects.map((project, idx) => {
            const leadCount = leadCountByProject.get(project.name.trim().toLowerCase()) ?? 0;

            return (
              <ProjectCard
                key={project.id}
                project={project}
                leadCount={leadCount}
                isAdmin={isAdmin}
                priorityHero={idx < 2}
                onCopyPitch={handleCopyPitch}
                onEdit={isAdmin ? openEditModal : undefined}
                onDelete={isAdmin ? () => setProjectToDelete(project) : undefined}
                onOpenDocument={openDocument}
                onPreviewImage={(title, url) => setPreviewAsset({ title, url })}
              />
            );
          })}
        </div>
      )}

      {/* Admin Add / Edit Project Modal */}
      <Modal
        isOpen={modalOpen}
        onOpenChange={setModalOpen}
        size="lg"
        aria-label={editingProject ? "Edit project" : "Add new project"}
      >
        {({ close }) => (
          <>
            <ModalHeader
              title={editingProject ? `Edit ${editingProject.name}` : "Add New Plot Project"}
              description="Add project photos, Google Map link, brochure, layout plan, nearby locations, and amenities."
            />
            <ModalBody className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Project Name"
                  isRequired
                  placeholder="e.g., Aloka Green County"
                  value={form.name}
                  onChange={(v) => {
                    setForm((prev) => ({ ...prev, name: v }));
                    if (formError) setFormError(null);
                  }}
                />
                <Input
                  label="Location"
                  isRequired
                  placeholder="e.g., Bhubaneswar, Odisha"
                  value={form.location}
                  onChange={(v) => {
                    setForm((prev) => ({ ...prev, location: v }));
                    if (formError) setFormError(null);
                  }}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="RERA / ORERA Number"
                  placeholder="ORERA / RERA ID"
                  value={form.reraNumber}
                  onChange={(v) => setForm((prev) => ({ ...prev, reraNumber: v }))}
                />
                <Select
                  label="Project Status"
                  selectedKey={form.status}
                  onSelectionChange={(key) => {
                    if (key) {
                      setForm((prev) => ({
                        ...prev,
                        status: String(key) as ProjectStatus,
                      }));
                    }
                  }}
                >
                  <SelectItem key="Active" id="Active">
                    Active
                  </SelectItem>
                  <SelectItem key="Pre-Launch" id="Pre-Launch">
                    Pre-Launch
                  </SelectItem>
                  <SelectItem key="Sold Out" id="Sold Out">
                    Sold Out
                  </SelectItem>
                </Select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input
                  label="Total Plots"
                  type="number"
                  value={form.totalPlots}
                  onChange={(v) => setForm((prev) => ({ ...prev, totalPlots: v }))}
                />
                <Input
                  label="Available Plots"
                  type="number"
                  value={form.availablePlots}
                  onChange={(v) => setForm((prev) => ({ ...prev, availablePlots: v }))}
                />
                <Input
                  label="Price / sq.ft"
                  placeholder="₹4,500 / sq.ft"
                  value={form.pricePerSqFt}
                  onChange={(v) => setForm((prev) => ({ ...prev, pricePerSqFt: v }))}
                />
              </div>

              <Input
                label="Available Plot Sizes (comma-separated)"
                placeholder="30×40 (1200 sq.ft), 40×60 (2400 sq.ft)"
                value={form.plotSizesText}
                onChange={(v) => setForm((prev) => ({ ...prev, plotSizesText: v }))}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Meta Campaign Short Code"
                  placeholder="e.g., AGC, BP1, BP2"
                  value={form.shortCode}
                  onChange={(v) =>
                    setForm((prev) => ({ ...prev, shortCode: v.toUpperCase() }))
                  }
                />
                <Input
                  label="Auto-Match Keywords (comma-separated)"
                  placeholder="e.g., bhumika, panorama, bp2, 36.60L"
                  value={form.routingKeywordsText}
                  onChange={(v) =>
                    setForm((prev) => ({ ...prev, routingKeywordsText: v }))
                  }
                />
              </div>

              <Input
                label="Nearby Locations (comma-separated)"
                placeholder="NH-16 Highway (5 mins), Airport (20 mins), School (10 mins)"
                value={form.nearbyLocationsText}
                onChange={(v) =>
                  setForm((prev) => ({ ...prev, nearbyLocationsText: v }))
                }
              />

              <Input
                label="Amenities (comma-separated)"
                placeholder="Clubhouse, Concrete Roads, Underground Cabling, 24/7 Security"
                value={form.amenitiesText}
                onChange={(v) => setForm((prev) => ({ ...prev, amenitiesText: v }))}
              />

              {/* Project Pictures */}
              <div className="flex flex-col gap-2 rounded-2xl border border-separator-border bg-background-primary-default p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-caption-1-medium text-text-primary">
                    <RiImageAddLine className="size-4 text-foreground-icon-secondary" aria-hidden />
                    <span>Project Pictures</span>
                  </span>
                  <label className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border-button-default bg-background-secondary-default px-2.5 py-1 text-caption-1-medium text-text-primary hover:bg-background-secondary-hover focus-within:ring-2 focus-within:ring-border-focus-ring">
                    <RiUpload2Line className="size-3.5" aria-hidden />
                    <span>Upload</span>
                    <input
                      type="file"
                      aria-label="Upload project photos"
                      accept="image/*"
                      multiple
                      onChange={handleImageFiles}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="flex items-end gap-2">
                  <Input
                    label="Or paste image URL"
                    placeholder="https://…"
                    value={form.imageUrlInput}
                    onChange={(v) =>
                      setForm((prev) => ({ ...prev, imageUrlInput: v }))
                    }
                  />
                  <Button
                    variant="secondary"
                    size="medium"
                    onClick={handleAddImageUrl}
                    disabled={!form.imageUrlInput.trim()}
                  >
                    Add
                  </Button>
                </div>

                {form.images.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {form.images.map((src, idx) => (
                      <div
                        key={`${src.slice(0, 64)}-${idx}`}
                        className="relative h-16 w-24 overflow-hidden rounded-xl border border-separator-border"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- Arbitrary admin-uploaded/external preview URL */}
                        <img
                          src={src}
                          alt={`Upload ${idx + 1}`}
                          width={96}
                          height={64}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label={`Remove photo ${idx + 1}`}
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute end-1 top-1 flex size-6 cursor-pointer items-center justify-center rounded-full bg-background-primary-default/90 text-text-primary shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                        >
                          <RiCloseLine className="size-3.5" aria-hidden />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Google Map, Brochure & Layout Plan */}
              <Input
                label="Google Map Link"
                placeholder="https://maps.google.com/?q=…"
                leadingIcon={RiMapPinLine}
                value={form.googleMapUrl}
                onChange={(v) => setForm((prev) => ({ ...prev, googleMapUrl: v }))}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5 rounded-2xl border border-separator-border bg-background-primary-default p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-caption-1-medium text-text-primary">
                      Brochure (URL or PDF/Image)
                    </span>
                    <label className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-border-button-default bg-background-secondary-default px-2.5 py-1 text-caption-1-medium text-text-primary hover:bg-background-secondary-hover focus-within:ring-2 focus-within:ring-border-focus-ring">
                      <RiUpload2Line className="size-3.5" aria-hidden />
                      <span>Upload</span>
                      <input
                        type="file"
                        aria-label="Upload brochure file"
                        accept=".pdf,image/*"
                        onChange={(e) => handleDocUpload(e, "brochure")}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  {form.brochureName ? (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-separator-border bg-background-secondary-default px-2.5 py-1.5">
                      <span className="truncate text-caption-1-medium text-text-primary">
                        {form.brochureName}
                      </span>
                      <button
                        type="button"
                        aria-label="Clear uploaded brochure"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            brochureUrl: "",
                            brochureName: "",
                          }))
                        }
                        className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-secondary hover:bg-background-tertiary-default hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                      >
                        <RiCloseLine className="size-3.5" aria-hidden />
                      </button>
                    </div>
                  ) : (
                    <Input
                      aria-label="Brochure URL"
                      placeholder="https://…"
                      value={form.brochureUrl}
                      onChange={(v) =>
                        setForm((prev) => ({
                          ...prev,
                          brochureUrl: v,
                        }))
                      }
                    />
                  )}
                </div>

                <div className="flex flex-col gap-1.5 rounded-2xl border border-separator-border bg-background-primary-default p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-caption-1-medium text-text-primary">
                      Layout Plan (URL or Image/PDF)
                    </span>
                    <label className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-border-button-default bg-background-secondary-default px-2.5 py-1 text-caption-1-medium text-text-primary hover:bg-background-secondary-hover focus-within:ring-2 focus-within:ring-border-focus-ring">
                      <RiUpload2Line className="size-3.5" aria-hidden />
                      <span>Upload</span>
                      <input
                        type="file"
                        aria-label="Upload layout plan file"
                        accept="image/*,.pdf"
                        onChange={(e) => handleDocUpload(e, "layout")}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  {form.layoutPlanName ? (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-separator-border bg-background-secondary-default px-2.5 py-1.5">
                      <span className="truncate text-caption-1-medium text-text-primary">
                        {form.layoutPlanName}
                      </span>
                      <button
                        type="button"
                        aria-label="Clear uploaded layout plan"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            layoutPlanUrl: "",
                            layoutPlanName: "",
                          }))
                        }
                        className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-secondary hover:bg-background-tertiary-default hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                      >
                        <RiCloseLine className="size-3.5" aria-hidden />
                      </button>
                    </div>
                  ) : (
                    <Input
                      aria-label="Layout Plan URL"
                      placeholder="https://…"
                      value={form.layoutPlanUrl}
                      onChange={(v) =>
                        setForm((prev) => ({
                          ...prev,
                          layoutPlanUrl: v,
                        }))
                      }
                    />
                  )}
                </div>
              </div>

              <Textarea
                label="Sales Pitch & Highlights"
                placeholder="USP, facing availability, payment schedule…"
                value={form.highlights}
                onChange={(v) => setForm((prev) => ({ ...prev, highlights: v }))}
                rows={3}
              />

              {formError && (
                <p role="alert" className="text-caption-1-medium text-text-error-primary">
                  {formError}
                </p>
              )}
            </ModalBody>
            <ModalFooter>
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button
                variant="primary"
                leadingIcon={editingProject ? RiEditLine : RiAddLine}
                disabled={uploadingAsset}
                onClick={handleSave}
              >
                {uploadingAsset
                  ? "Uploading…"
                  : editingProject
                    ? "Save"
                    : "Publish"}
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>

      {/* Confirm Delete Project Dialog */}
      <AlertDialog
        isOpen={Boolean(projectToDelete)}
        onOpenChange={(open) => {
          if (!open) setProjectToDelete(null);
        }}
        title={projectToDelete ? `Delete ${projectToDelete.name}?` : "Delete project?"}
        description="This permanently removes the project from the directory. Existing leads linked to this project are not deleted."
        confirmLabel="Delete project"
        cancelLabel="Cancel"
        pendingLabel="Deleting…"
        onConfirm={async () => {
          if (!projectToDelete) return;
          const id = projectToDelete.id;
          await onDeleteProject(id);
          setProjectToDelete(null);
        }}
      />

      {/* Lightbox Modal for Project Photos & Image Layout Plans */}
      <Modal
        isOpen={Boolean(previewAsset)}
        onOpenChange={(open) => {
          if (!open) setPreviewAsset(null);
        }}
        size="lg"
        aria-label={previewAsset?.title ?? "Asset preview"}
      >
        {({ close }) => (
          <>
            <ModalHeader title={previewAsset?.title ?? "Preview"} />
            <ModalBody className="flex items-center justify-center">
              {previewAsset && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- Arbitrary admin-uploaded/external asset preview */}
                  <img
                    src={previewAsset.url}
                    alt={previewAsset.title}
                    className="max-h-[70vh] w-auto rounded-xl object-contain"
                  />
                </>
              )}
            </ModalBody>
            <ModalFooter>
              <Button variant="secondary" onClick={close}>
                Close
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>
    </section>
  );
}
