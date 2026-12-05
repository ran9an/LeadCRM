"use client";

import { useMemo, useState } from "react";
import {
  RiAddLine,
  RiBuilding2Line,
  RiDeleteBinLine,
  RiEditLine,
  RiFileCopyLine,
  RiMapPinLine,
  RiShieldCheckLine,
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
  location: string;
  reraNumber: string;
  totalPlots: string;
  availablePlots: string;
  pricePerSqFt: string;
  plotSizesText: string;
  status: ProjectStatus;
  amenitiesText: string;
  highlights: string;
}

const EMPTY_FORM: ProjectFormState = {
  name: "",
  location: "",
  reraNumber: "",
  totalPlots: "120",
  availablePlots: "40",
  pricePerSqFt: "₹4,000 / sq.ft",
  plotSizesText: "30×40 (1200 sq.ft), 40×60 (2400 sq.ft)",
  status: "Active",
  amenitiesText: "Clubhouse, Concrete Roads, Underground Cabling, 24/7 Security",
  highlights: "",
};

function toFormState(project: ProjectDetail): ProjectFormState {
  return {
    name: project.name,
    location: project.location,
    reraNumber: project.reraNumber,
    totalPlots: String(project.totalPlots),
    availablePlots: String(project.availablePlots),
    pricePerSqFt: project.pricePerSqFt,
    plotSizesText: project.plotSizes.join(", "),
    status: project.status,
    amenitiesText: project.amenities.join(", "),
    highlights: project.highlights,
  };
}

function splitTags(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ProjectsPanel({
  projects,
  leads,
  isAdmin,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
}: {
  projects: ProjectDetail[];
  leads: Lead[];
  isAdmin: boolean;
  onAddProject: (project: ProjectDetail) => void;
  onUpdateProject: (project: ProjectDetail) => void;
  onDeleteProject: (projectId: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | ProjectStatus>("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectDetail | null>(null);
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "All" && p.status !== statusFilter) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.reraNumber.toLowerCase().includes(q) ||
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

    const payload: ProjectDetail = {
      id: editingProject?.id ?? `PRJ-${Math.floor(105 + Math.random() * 890)}`,
      name,
      location,
      reraNumber: form.reraNumber.trim() || "RERA Pending",
      totalPlots,
      availablePlots,
      pricePerSqFt: form.pricePerSqFt.trim() || "On Request",
      plotSizes: plotSizes.length > 0 ? plotSizes : ["30×40 (1200 sq.ft)"],
      status: form.status,
      amenities: amenities.length > 0 ? amenities : ["Gated Layout"],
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
    const summary = [
      `${project.name} — ${project.location}`,
      `Status: ${project.status} | Price: ${project.pricePerSqFt}`,
      `Available Plots: ${project.availablePlots} / ${project.totalPlots}`,
      `Plot Sizes: ${project.plotSizes.join(", ")}`,
      `RERA: ${project.reraNumber}`,
      `Highlights: ${project.highlights}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(summary);
      toast.success("Project brief copied", {
        description: `${project.name} details copied for quick sharing.`,
      });
    } catch {
      toast.info(project.name, {
        description: `${project.location} · ${project.pricePerSqFt} · ${project.availablePlots} plots available.`,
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
              {projects.length} Projects
            </Chip>
            <Chip variant="subtle" color="lime">
              {totalAvailable} Plots Available
            </Chip>
          </div>
          <p className="text-caption-1-regular text-text-tertiary">
            {isAdmin
              ? "Add new projects or update plot availability, RERA IDs, and pricing. Changes appear immediately for all sales reps."
              : "Quick-reference project specs, RERA numbers, plot sizes, pricing, and availability for prospect calls."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SearchField
            aria-label="Search projects"
            placeholder="Search project, city, or RERA..."
            size="small"
            value={search}
            onChange={setSearch}
            className="w-60"
          />
          {isAdmin && (
            <Button
              variant="primary"
              size="small"
              leadingIcon={RiAddLine}
              onClick={openCreateModal}
            >
              Add Project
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
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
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
                          <Chip variant="subtle" color="neutral">
                            {leadCount} {leadCount === 1 ? "Lead" : "Leads"}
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

                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-separator-border bg-background-secondary-default p-2.5">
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
                  <span className="font-medium text-text-primary">Quick Pitch: </span>
                  {project.highlights}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onOpenChange={setModalOpen}
        size="md"
        aria-label={editingProject ? "Edit project" : "Add new project"}
      >
        {({ close }) => (
          <>
            <ModalHeader
              title={editingProject ? `Edit ${editingProject.name}` : "Add New Plot Project"}
              description="Published projects are immediately visible in every sales rep's Projects quick-reference menu."
            />
            <ModalBody className="flex flex-col gap-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Project Name"
                  isRequired
                  placeholder="e.g., Emerald Greens"
                  value={form.name}
                  onChange={(v) => {
                    setForm((prev) => ({ ...prev, name: v }));
                    if (formError) setFormError(null);
                  }}
                />
                <Input
                  label="Location"
                  isRequired
                  placeholder="e.g., Devanahalli, Bengaluru"
                  value={form.location}
                  onChange={(v) => {
                    setForm((prev) => ({ ...prev, location: v }));
                    if (formError) setFormError(null);
                  }}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="RERA / Approval Number"
                  placeholder="PRM/KA/RERA/..."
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

              <Input
                label="Key Amenities (comma-separated)"
                placeholder="Clubhouse, Concrete Roads, 24/7 Security"
                value={form.amenitiesText}
                onChange={(v) => setForm((prev) => ({ ...prev, amenitiesText: v }))}
              />

              <Textarea
                label="Sales Pitch & Highlights"
                placeholder="USP, connectivity, facing availability, payment schedule..."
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
                onClick={handleSave}
              >
                {editingProject ? "Save Project" : "Publish Project"}
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>
    </section>
  );
}
