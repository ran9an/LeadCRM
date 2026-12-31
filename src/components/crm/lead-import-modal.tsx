"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import {
  RiDownload2Line,
  RiFileExcel2Line,
  RiUpload2Line,
} from "@remixicon/react";
import { Chip } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/base/modal/modal";
import { Select, SelectItem } from "@/components/base/select/select";
import { SourceLogo } from "@/components/crm/source-badge";
import { Textarea } from "@/components/base/textarea/textarea";
import {
  DEFAULT_PROJECT_NAMES,
  generateLeadId,
  normalizePhoneDigits,
  type Lead,
  type LeadSource,
  type LeadStage,
  type PlotSizePref,
  type QualificationStatus,
  type SalesRep,
} from "@/data/crm-data";

const SOURCES: LeadSource[] = [
  "Website",
  "WhatsApp",
  "Social Media",
  "Meta Ads",
  "Google Ads",
  "Magicbricks",
  "99acres",
  "Housing.com",
  "Referral",
];

const VALID_STAGES: LeadStage[] = [
  "New",
  "Contacted",
  "Qualified",
  "Visit Scheduled",
  "Visit Done",
  "Booked",
  "Not Interested",
];

const VALID_QUAL: QualificationStatus[] = ["Hot", "Warm", "Cold", "Junk", "Pending"];

function parseTabularLine(line: string, delimiter: "\t" | ","): string[] {
  if (delimiter === "\t") {
    return line.split("\t").map((cell) => cell.trim());
  }
  const cells: string[] = [];
  let curr = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        curr += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(curr.trim());
      curr = "";
    } else {
      curr += ch;
    }
  }
  cells.push(curr.trim());
  return cells;
}

function matchHeader(header: string): string {
  const h = header.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (["name", "fullname", "leadname", "customername", "clientname"].includes(h)) return "name";
  if (["phone", "phonenumber", "mobile", "mobilenumber", "contact", "whatsapp"].includes(h)) return "phone";
  if (["email", "emailid", "mail"].includes(h)) return "email";
  if (["city", "location", "area"].includes(h)) return "city";
  if (["project", "projectname", "property"].includes(h)) return "project";
  if (["plotsize", "dimension", "size"].includes(h)) return "plotSize";
  if (["source", "leadsource", "channel"].includes(h)) return "source";
  if (["stage", "status"].includes(h)) return "stage";
  if (["qualification", "qual", "priority", "tag"].includes(h)) return "qualification";
  if (["assignedrep", "assigned", "rep", "assignedto", "owner", "salesrep"].includes(h)) return "assignedRep";
  if (["notes", "note", "remarks", "remark", "comment", "comments"].includes(h)) return "notes";
  return "";
}

function normalizeSource(raw: string, fallback: LeadSource): LeadSource {
  const lower = raw.toLowerCase();
  if (lower.includes("meta") || lower.includes("facebook") || lower.includes("insta")) return "Meta Ads";
  if (lower.includes("google")) return "Google Ads";
  if (lower.includes("magic")) return "Magicbricks";
  if (lower.includes("99")) return "99acres";
  if (lower.includes("housing")) return "Housing.com";
  if (lower.includes("whatsapp") || lower.includes("wa")) return "WhatsApp";
  if (lower.includes("social") || lower.includes("youtube") || lower.includes("linkedin") || lower.includes("twitter")) return "Social Media";
  if (lower.includes("ref")) return "Referral";
  if (lower.includes("web")) return "Website";
  return fallback;
}

export function LeadImportModal({
  isOpen,
  onOpenChange,
  existingLeads,
  salesReps,
  projectNames = DEFAULT_PROJECT_NAMES,
  onImport,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  existingLeads: Lead[];
  salesReps: SalesRep[];
  projectNames?: string[];
  onImport: (leads: Lead[]) => Promise<void>;
}) {
  const [rawText, setRawText] = useState("");
  const [defaultProject, setDefaultProject] = useState(
    projectNames[0] ?? DEFAULT_PROJECT_NAMES[0],
  );
  const [defaultSource, setDefaultSource] = useState<LeadSource>("Website");
  const [defaultRepId, setDefaultRepId] = useState<string>("unassigned");
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedPreview = useMemo(() => {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trimEnd())
      .filter((l) => l.trim().length > 0);

    if (lines.length < 2) {
      return { ready: [] as Lead[], duplicates: 0, invalid: 0 };
    }

    const delimiter: "\t" | "," = lines[0].includes("\t") ? "\t" : ",";
    const headers = parseTabularLine(lines[0], delimiter).map(matchHeader);

    const existingPhones = new Set(
      existingLeads
        .map((l) => normalizePhoneDigits(l.phone))
        .filter((p) => p.length >= 10),
    );
    const seenBatchPhones = new Set<string>();

    const ready: Lead[] = [];
    let duplicates = 0;
    let invalid = 0;

    for (let idx = 1; idx < lines.length; idx += 1) {
      const cols = parseTabularLine(lines[idx], delimiter);
      const record: Record<string, string> = {};
      headers.forEach((key, colIdx) => {
        if (key && cols[colIdx]) record[key] = cols[colIdx];
      });

      const name = record.name?.trim() ?? "";
      const phone = (record.phone ?? "").replace(/^p:\s*/i, "").trim();
      const normPhone = normalizePhoneDigits(phone);

      if (!name || normPhone.length < 7) {
        invalid += 1;
        continue;
      }

      if (
        normPhone.length >= 10 &&
        (existingPhones.has(normPhone) || seenBatchPhones.has(normPhone))
      ) {
        duplicates += 1;
        continue;
      }
      if (normPhone.length >= 10) seenBatchPhones.add(normPhone);

      const repMatch = record.assignedRep
        ? salesReps.find(
            (r) =>
              r.email.toLowerCase() === record.assignedRep.toLowerCase() ||
              r.name.toLowerCase() === record.assignedRep.toLowerCase(),
          )
        : undefined;

      const stageMatch = VALID_STAGES.find(
        (s) => s.toLowerCase() === (record.stage ?? "").toLowerCase(),
      );
      const qualMatch = VALID_QUAL.find(
        (q) => q.toLowerCase() === (record.qualification ?? "").toLowerCase(),
      );

      ready.push({
        id: generateLeadId(idx),
        name,
        phone,
        email: record.email?.trim() ?? "",
        city: record.city?.trim() ?? "Bengaluru",
        source: record.source
          ? normalizeSource(record.source, defaultSource)
          : defaultSource,
        stage: stageMatch ?? "New",
        qualification: qualMatch ?? "Pending",
        project: record.project?.trim() || defaultProject,
        plotSize: (record.plotSize?.trim() || "30×40 (1200 sq.ft)") as PlotSizePref,
        assignedTo: repMatch?.id ?? defaultRepId,
        assignedBy: "Google Sheets Import",
        assignedAt: "Just now",
        lastCallOutcome: "Not Called Yet",
        lastContact: "Not contacted",
        nextFollowUp: "Pending review",
        followUpUrgency: "Due Today",
        siteVisit: { status: "None" },
        notes: record.notes?.trim() || "Imported from Google Sheets.",
        avatarColor: "blue",
      });
    }

    return { ready, duplicates, invalid };
  }, [
    rawText,
    existingLeads,
    salesReps,
    defaultProject,
    defaultSource,
    defaultRepId,
  ]);

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawText(text);
    setError(null);
    event.target.value = "";
  };

  const handleDownloadTemplate = () => {
    const csv = [
      "Name,Phone,Email,City,Project,Plot Size,Source,Stage,Qualification,Assigned Rep,Notes",
      "Suresh Kumar,+91 98450 11223,suresh@example.com,Bengaluru,Aloka Green County,30×40 (1200 sq.ft),Website,New,Warm,ranjan@alokadevelopers.com,Interested in East-facing plot",
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "aloka-crm-leads-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = async (close: () => void) => {
    if (parsedPreview.ready.length === 0) return;
    setImporting(true);
    setError(null);
    try {
      // Regenerate guaranteed-unique lead IDs at submit time to prevent leads_pkey collisions
      const usedIds = new Set(existingLeads.map((l) => l.id));
      const freshLeads = parsedPreview.ready.map((lead, i) => {
        let id = generateLeadId(i);
        while (usedIds.has(id)) {
          id = generateLeadId(i + Math.floor(Math.random() * 1000));
        }
        usedIds.add(id);
        return { ...lead, id };
      });
      await onImport(freshLeads);
      setRawText("");
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to import leads.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size="lg"
      aria-label="Import real leads from Google Sheets or CSV"
    >
      {({ close }) => (
        <>
          <ModalHeader
            title="Import Existing Leads (Google Sheets / CSV)"
            description="Copy rows directly from Google Sheets (including the header row) and paste below, or upload an exported .csv file."
          />
          <ModalBody className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  title="Upload .csv or .tsv file"
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border-button-default bg-background-primary-default px-2.5 text-body-medium text-text-primary shadow-xs hover:border-border-button-hover hover:bg-background-primary-hover focus-within:ring-2 focus-within:ring-border-focus-ring focus-within:ring-offset-2"
                >
                  <RiUpload2Line className="size-[18px]" aria-hidden />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept=".csv,.tsv,.txt"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
                <Button
                  variant="secondary"
                  size="small"
                  leadingIcon={RiDownload2Line}
                  onClick={handleDownloadTemplate}
                >
                  Template
                </Button>
              </div>
              <span className="flex items-center gap-1 text-caption-1-regular text-text-tertiary">
                <RiFileExcel2Line className="size-4" aria-hidden />
                <span>Duplicate phone numbers are skipped automatically</span>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Select
                label="Default Project"
                selectedKey={defaultProject}
                onSelectionChange={(key) => {
                  if (key) setDefaultProject(String(key));
                }}
              >
                {projectNames.map((proj) => (
                  <SelectItem key={proj} id={proj}>
                    {proj}
                  </SelectItem>
                ))}
              </Select>

              <Select
                label="Default Source"
                selectedKey={defaultSource}
                onSelectionChange={(key) => {
                  if (key) setDefaultSource(String(key) as LeadSource);
                }}
              >
                {SOURCES.map((src) => (
                  <SelectItem key={src} id={src} textValue={src}>
                    <SourceLogo source={src} size="sm" />
                    <span>{src}</span>
                  </SelectItem>
                ))}
              </Select>

              <Select
                label="Default Assignee"
                selectedKey={defaultRepId}
                onSelectionChange={(key) => {
                  if (key) setDefaultRepId(String(key));
                }}
              >
                <SelectItem key="unassigned" id="unassigned">
                  Unassigned (Queue)
                </SelectItem>
                {salesReps.map((rep) => (
                  <SelectItem key={rep.id} id={rep.id}>
                    {rep.name}
                  </SelectItem>
                ))}
              </Select>
            </div>

            <Textarea
              label="Paste from Google Sheets or CSV"
              placeholder={
                "Name\tPhone\tEmail\tCity\tProject\tSource\tNotes\nRamesh Nair\t+91 98450 12345\tramesh@gmail.com\tBengaluru\tAloka Green County\tMeta Ads\tLooking for 30x40 plot"
              }
              value={rawText}
              onChange={(val) => {
                setRawText(val);
                if (error) setError(null);
              }}
              rows={6}
            />

            {rawText.trim().length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-separator-border bg-background-primary-default p-3">
                <Chip variant="bold" color="lime">
                  {parsedPreview.ready.length} Ready to Import
                </Chip>
                <Chip variant="subtle" color="orange">
                  {parsedPreview.duplicates} Duplicates Skipped
                </Chip>
                <Chip variant="subtle" color="rose">
                  {parsedPreview.invalid} Invalid / Incomplete
                </Chip>
              </div>
            )}

            {error && (
              <p className="text-caption-1-medium text-text-error-primary">
                {error}
              </p>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={importing || parsedPreview.ready.length === 0}
              onClick={() => handleConfirmImport(close)}
            >
              {importing
                ? "Importing…"
                : parsedPreview.ready.length > 0
                  ? `Import (${parsedPreview.ready.length})`
                  : "Import"}
            </Button>
          </ModalFooter>
        </>
      )}
    </Modal>
  );
}
