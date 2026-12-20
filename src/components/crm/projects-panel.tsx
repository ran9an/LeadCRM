"use client";

import { useMemo, useState } from "react";
import { RiAddLine } from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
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
import { toast } from "@/components/base/toast/toast";
import type { Lead, ProjectDetail, ProjectStatus } from "@/data/crm-data";
import { ProjectCard } from "./project-card";
import {
  isImageAssetUrl,
  isSafeDataUrl,
  isSafeHttpUrl,
} from "./project-card-helpers";
import { ProjectFormModal } from "./project-form-modal";

export { ProjectCard } from "./project-card";
export type { ProjectCardProps } from "./project-card";

const STATUS_FILTERS: ("All" | ProjectStatus)[] = [
  "All",
  "Active",
  "Pre-Launch",
  "Sold Out",
];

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
    setModalOpen(true);
  };

  const openEditModal = (project: ProjectDetail) => {
    setEditingProject(project);
    setModalOpen(true);
  };

  const handleSaveProject = async (payload: ProjectDetail, isEditing: boolean) => {
    if (isEditing) {
      await onUpdateProject(payload);
    } else {
      await onAddProject(payload);
    }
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

      {/* Revamped Add / Edit Project Modal */}
      <ProjectFormModal
        isOpen={modalOpen}
        onOpenChange={setModalOpen}
        editingProject={editingProject}
        onSave={handleSaveProject}
        onUploadAsset={onUploadAsset}
      />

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
