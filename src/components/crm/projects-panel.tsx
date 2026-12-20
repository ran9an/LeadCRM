"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import {
  RiAddLine,
  RiBuilding2Line,
  RiCloseLine,
  RiDeleteBinLine,
  RiDownloadLine,
  RiEditLine,
  RiExternalLinkLine,
  RiFileCopyLine,
  RiFileTextLine,
  RiImageAddLine,
  RiLayoutGridLine,
  RiMapPinLine,
  RiShieldCheckLine,
  RiUpload2Line,
} from "@remixicon/react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import {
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

const STATUS_FILTERS: ("All" | ProjectStatus)[] = [
  "All",
  "Active",
  "Pre-Launch",
  "Sold Out",
];

const STATUS_COLOR: Record<ProjectStatus, ChipColor> = {
  Active: "lime",
  "Pre-Launch": "blue",
  "Sold Out": "rose",
};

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
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function isImageUrl(url: string): boolean {
  return url.startsWith("data:image/") || /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(url);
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
  const [uploadingAsset, setUploadingAsset] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [previewAsset, setPreviewAsset] = useState<{
    title: string;
    url: string;
  } | null>(null);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "All" && p.status !== statusFilter) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.reraNumber.toLowerCase().includes(q) ||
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
    setUploadingAsset(true);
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
      setUploadingAsset(false);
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
    setUploadingAsset(true);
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
      setUploadingAsset(false);
      event.target.value = "";
    }
  };

  const handleAddImageUrl = () => {
    const url = form.imageUrlInput.trim();
    if (!url) return;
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
      project.googleMapUrl && !project.googleMapUrl.startsWith("data:")
        ? `Google Map: ${project.googleMapUrl}`
        : "",
      project.brochureUrl && !project.brochureUrl.startsWith("data:")
        ? `Brochure: ${project.brochureUrl}`
        : "",
      project.layoutPlanUrl && !project.layoutPlanUrl.startsWith("data:")
        ? `Layout Plan: ${project.layoutPlanUrl}`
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
    if (isImageUrl(url)) {
      setPreviewAsset({ title, url });
      return;
    }
    if (url.startsWith("data:")) {
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName || `${title.toLowerCase().replace(/\s+/g, "-")}.pdf`;
      link.click();
      return;
    }
    if (/^https?:\/\//i.test(url.trim())) {
      window.open(url.trim(), "_blank", "noopener,noreferrer");
    } else {
      toast.error("Invalid link", {
        description: "Only http:// or https:// links can be opened.",
      });
    }
  };

  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-title-3-semibold text-text-primary">
              Aloka Plot Projects Directory
            </h2>
            <Chip variant="subtle" color="blue">
              {`${projects.length} ${projects.length === 1 ? "Project" : "Projects"}`}
            </Chip>
            <Chip variant="subtle" color="lime">
              {totalAvailable} Plots Available
            </Chip>
          </div>
          <p className="text-caption-1-regular text-text-tertiary">
            {isAdmin
              ? "Manage project photos, Google Maps, brochures, layout plans, nearby locations, and amenities. Changes appear immediately for all sales reps."
              : "Quick-reference project specs, pictures, Google Map, brochure, layout plan, nearby locations, and amenities."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SearchField
            aria-label="Search projects"
            placeholder="Search project, location, nearby…"
            size="small"
            value={search}
            onChange={setSearch}
            className="w-full sm:w-64"
          />
          {isAdmin && (
            <Button
              variant="primary"
              size="small"
              leadingIcon={RiAddLine}
              onClick={openCreateModal}
            >
              Add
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
        <div className="rounded-2xl border border-separator-border bg-background-primary-default p-8 text-center text-body-regular text-text-tertiary">
          No projects match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filteredProjects.map((project) => {
            const leadCount = leads.filter(
              (l) => l.project.toLowerCase() === project.name.toLowerCase(),
            ).length;

            return (
              <article
                key={project.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-separator-border bg-background-primary-default p-4"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-status-blue-background/30 text-status-blue-text">
                        <RiBuilding2Line className="size-5" aria-hidden />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-body-medium text-text-primary">
                            {project.name}
                          </h3>
                          <Chip variant="bold" color={STATUS_COLOR[project.status]}>
                            {project.status}
                          </Chip>
                          {project.shortCode && (
                            <Chip variant="subtle" color="blue">
                              <span dir="ltr">{project.shortCode}</span>
                            </Chip>
                          )}
                          <Chip variant="subtle" color="neutral">
                            {`${leadCount} ${leadCount === 1 ? "Lead" : "Leads"}`}
                          </Chip>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 text-caption-1-regular text-text-tertiary">
                          <RiMapPinLine className="size-3.5 shrink-0" aria-hidden />
                          <span>{project.location}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="small"
                        leadingIcon={RiFileCopyLine}
                        onClick={() => handleCopyPitch(project)}
                        title="Copy project details for WhatsApp/call"
                      >
                        Copy
                      </Button>
                      {isAdmin && (
                        <>
                          <Button
                            variant="secondary"
                            size="small"
                            iconOnly
                            leadingIcon={RiEditLine}
                            aria-label={`Edit ${project.name}`}
                            title={`Edit ${project.name}`}
                            onClick={() => openEditModal(project)}
                          />
                          <Button
                            variant="secondary"
                            size="small"
                            iconOnly
                            leadingIcon={RiDeleteBinLine}
                            aria-label={`Delete ${project.name}`}
                            title={`Delete ${project.name}`}
                            onClick={() => onDeleteProject(project.id)}
                          />
                        </>
                      )}
                    </div>
                  </div>

                  {/* Project Pictures Strip */}
                  {project.images && project.images.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {project.images.map((src, idx) => (
                        <button
                          key={`${project.id}-img-${idx}`}
                          type="button"
                          onClick={() =>
                            setPreviewAsset({
                              title: `${project.name} — Photo ${idx + 1}`,
                              url: src,
                            })
                          }
                          className="group relative h-24 w-36 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-separator-border bg-background-secondary-default transition-colors hover:border-border-button-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                        >
                          <img
                            src={src}
                            alt={`${project.name} photo ${idx + 1}`}
                            width={144}
                            height={96}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Quick Resource Actions: Google Map, Brochure, Layout Plan */}
                  {(project.googleMapUrl || project.brochureUrl || project.layoutPlanUrl) && (
                    <div className="flex flex-wrap items-center gap-2">
                      {project.googleMapUrl && (
                        <Button
                          variant="secondary"
                          size="small"
                          leadingIcon={RiMapPinLine}
                          trailingIcon={RiExternalLinkLine}
                          onClick={() => {
                            const mapUrl = project.googleMapUrl?.trim() ?? "";
                            if (/^https?:\/\//i.test(mapUrl)) {
                              window.open(mapUrl, "_blank", "noopener,noreferrer");
                            } else {
                              toast.error("Invalid map link", {
                                description: "Only http:// or https:// map URLs can be opened.",
                              });
                            }
                          }}
                        >
                          Map
                        </Button>
                      )}
                      {project.brochureUrl && (
                        <Button
                          variant="secondary"
                          size="small"
                          leadingIcon={RiFileTextLine}
                          trailingIcon={
                            project.brochureUrl.startsWith("data:")
                              ? RiDownloadLine
                              : RiExternalLinkLine
                          }
                          onClick={() =>
                            openDocument(
                              `${project.name} Brochure`,
                              project.brochureUrl!,
                              project.brochureName,
                            )
                          }
                        >
                          Brochure
                        </Button>
                      )}
                      {project.layoutPlanUrl && (
                        <Button
                          variant="secondary"
                          size="small"
                          leadingIcon={RiLayoutGridLine}
                          trailingIcon={
                            isImageUrl(project.layoutPlanUrl)
                              ? undefined
                              : project.layoutPlanUrl.startsWith("data:")
                                ? RiDownloadLine
                                : RiExternalLinkLine
                          }
                          onClick={() =>
                            openDocument(
                              `${project.name} Layout Plan`,
                              project.layoutPlanUrl!,
                              project.layoutPlanName,
                            )
                          }
                        >
                          Layout Plan
                        </Button>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 rounded-xl border border-separator-border bg-background-secondary-default p-2.5 sm:grid-cols-3">
                    <div>
                      <p className="text-caption-1-regular text-text-tertiary">
                        Available Plots
                      </p>
                      <p className="text-body-medium text-text-primary">
                        {project.availablePlots} / {project.totalPlots}
                      </p>
                    </div>
                    <div>
                      <p className="text-caption-1-regular text-text-tertiary">
                        Base Rate
                      </p>
                      <p className="text-body-medium text-text-primary">
                        {project.pricePerSqFt}
                      </p>
                    </div>
                    <div>
                      <p className="text-caption-1-regular text-text-tertiary">
                        RERA ID
                      </p>
                      <p
                        dir="ltr"
                        title={project.reraNumber}
                        className="flex items-center gap-1 truncate text-caption-1-medium text-text-primary"
                      >
                        <RiShieldCheckLine className="size-3.5 shrink-0 text-status-lime-text" aria-hidden />
                        <span className="truncate">{project.reraNumber}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <p className="text-caption-1-medium text-text-secondary">
                      Plot Dimensions
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {project.plotSizes.map((size) => (
                        <Chip key={size} variant="subtle" color="cyan">
                          {size}
                        </Chip>
                      ))}
                    </div>
                  </div>

                  {project.nearbyLocations.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <p className="text-caption-1-medium text-text-secondary">
                        Nearby Locations
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {project.nearbyLocations.map((loc) => (
                          <Chip key={loc} variant="subtle" color="purple">
                            {loc}
                          </Chip>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <p className="text-caption-1-medium text-text-secondary">
                      Amenities
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {project.amenities.map((item) => (
                        <Chip key={item} variant="subtle" color="neutral">
                          {item}
                        </Chip>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-separator-border bg-background-secondary-default/70 px-3 py-2 text-caption-1-regular text-text-secondary">
                  <span className="text-caption-1-semibold text-text-primary">Quick Pitch: </span>
                  {project.highlights}
                </div>
              </article>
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
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border-button-default bg-background-secondary-default px-2.5 py-1 text-caption-1-medium text-text-primary hover:bg-background-secondary-hover focus-within:ring-2 focus-within:ring-border-focus-ring">
                    <RiUpload2Line className="size-3.5" aria-hidden />
                    <span>Upload</span>
                    <input
                      type="file"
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
                    size="small"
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
                        key={`form-img-${idx}`}
                        className="relative h-16 w-24 overflow-hidden rounded-xl border border-separator-border"
                      >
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
                          className="absolute end-1 top-1 flex size-5 cursor-pointer items-center justify-center rounded-full bg-background-primary-default/90 text-text-primary shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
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
                    <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-border-button-default bg-background-secondary-default px-2 py-0.5 text-caption-1-medium text-text-primary hover:bg-background-secondary-hover focus-within:ring-2 focus-within:ring-border-focus-ring">
                      <RiUpload2Line className="size-3.5" aria-hidden />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept=".pdf,image/*"
                        onChange={(e) => handleDocUpload(e, "brochure")}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <Input
                    aria-label="Brochure URL"
                    placeholder="https://… or uploaded file"
                    value={form.brochureName || form.brochureUrl}
                    onChange={(v) =>
                      setForm((prev) => ({
                        ...prev,
                        brochureUrl: v,
                        brochureName: "",
                      }))
                    }
                  />
                </div>

                <div className="flex flex-col gap-1.5 rounded-2xl border border-separator-border bg-background-primary-default p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-caption-1-medium text-text-primary">
                      Layout Plan (URL or Image/PDF)
                    </span>
                    <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-border-button-default bg-background-secondary-default px-2 py-0.5 text-caption-1-medium text-text-primary hover:bg-background-secondary-hover focus-within:ring-2 focus-within:ring-border-focus-ring">
                      <RiUpload2Line className="size-3.5" aria-hidden />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => handleDocUpload(e, "layout")}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <Input
                    aria-label="Layout Plan URL"
                    placeholder="https://… or uploaded file"
                    value={form.layoutPlanName || form.layoutPlanUrl}
                    onChange={(v) =>
                      setForm((prev) => ({
                        ...prev,
                        layoutPlanUrl: v,
                        layoutPlanName: "",
                      }))
                    }
                  />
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
                <p className="text-caption-1-medium text-text-error-primary">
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
                <img
                  src={previewAsset.url}
                  alt={previewAsset.title}
                  className="max-h-[70vh] w-auto rounded-xl object-contain"
                />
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
