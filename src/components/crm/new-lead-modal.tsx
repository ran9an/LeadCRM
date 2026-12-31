"use client";

import { useState } from "react";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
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
  type Lead,
  type LeadSource,
  type PlotProject,
  type PlotSizePref,
  type QualificationStatus,
  type SalesRep,
} from "@/data/crm-data";

const SOURCES: LeadSource[] = [
  "Referral",
  "Website",
  "WhatsApp",
  "Social Media",
  "Meta Ads",
  "Google Ads",
  "Housing.com",
  "Magicbricks",
  "99acres",
];
const PLOT_SIZES: PlotSizePref[] = [
  "30×40 (1200 sq.ft)",
  "30×50 (1500 sq.ft)",
  "40×60 (2400 sq.ft)",
  "50×80 (4000 sq.ft)",
  "Corner Plot",
];
const QUALIFICATIONS: QualificationStatus[] = ["Hot", "Warm", "Cold", "Junk", "Pending"];

export function NewLeadModal({
  isOpen,
  onOpenChange,
  onCreate,
  assignedToId,
  salesReps,
  projectNames = DEFAULT_PROJECT_NAMES,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (lead: Lead) => void;
  assignedToId: string;
  salesReps?: SalesRep[];
  projectNames?: PlotProject[];
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState<LeadSource>("Referral");
  const [project, setProject] = useState<PlotProject>(
    projectNames[0] ?? DEFAULT_PROJECT_NAMES[0],
  );
  const [plotSize, setPlotSize] = useState<PlotSizePref>("30×40 (1200 sq.ft)");
  const [qualification, setQualification] = useState<QualificationStatus>("Warm");
  const [selectedRepId, setSelectedRepId] = useState<string>(assignedToId);
  const [notes, setNotes] = useState("");

  const canSubmit = name.trim().length > 0 && phone.trim().length > 0;

  const resetForm = () => {
    setName("");
    setPhone("");
    setCity("Bengaluru");
    setAddress("");
    setEmail("");
    setSource("Referral");
    setProject(projectNames[0] ?? DEFAULT_PROJECT_NAMES[0]);
    setPlotSize("30×40 (1200 sq.ft)");
    setQualification("Warm");
    setNotes("");
  };

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size="lg"
      aria-label="Log walk-in or referral lead"
    >
      {({ close }) => (
        <>
          <ModalHeader
            title="Log Walk-in / Referral Lead"
            description="Add a direct site walk-in or referral inquiry to your assigned list."
          />
          <ModalBody className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Prospect Name"
                placeholder="e.g. Siddharth Nair"
                value={name}
                onChange={setName}
                isRequired
              />
              <Input
                label="Phone Number"
                placeholder="e.g. +91 98450 11223"
                value={phone}
                onChange={setPhone}
                isRequired
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="City"
                placeholder="e.g. Bengaluru"
                value={city}
                onChange={setCity}
              />
              <Input
                label="Email (Optional)"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={setEmail}
              />
            </div>

            <Input
              label="Address (Optional)"
              placeholder="Street, area, or landmark"
              value={address}
              onChange={setAddress}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Lead Source"
                selectedKey={source}
                onSelectionChange={(key) => {
                  if (key) setSource(String(key) as LeadSource);
                }}
              >
                {SOURCES.map((s) => (
                  <SelectItem key={s} id={s} textValue={s}>
                    <SourceLogo source={s} size="sm" />
                    <span>{s}</span>
                  </SelectItem>
                ))}
              </Select>

              <Select
                label="Qualification"
                selectedKey={qualification}
                onSelectionChange={(key) => {
                  if (key) setQualification(String(key) as QualificationStatus);
                }}
              >
                {QUALIFICATIONS.map((q) => (
                  <SelectItem key={q} id={q}>
                    {q}
                  </SelectItem>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Interested Project"
                selectedKey={project}
                onSelectionChange={(key) => {
                  if (key) setProject(String(key) as PlotProject);
                }}
              >
                {projectNames.map((p) => (
                  <SelectItem key={p} id={p}>
                    {p}
                  </SelectItem>
                ))}
              </Select>

              <Select
                label="Plot Size Preference"
                selectedKey={plotSize}
                onSelectionChange={(key) => {
                  if (key) setPlotSize(String(key) as PlotSizePref);
                }}
              >
                {PLOT_SIZES.map((sz) => (
                  <SelectItem key={sz} id={sz}>
                    {sz}
                  </SelectItem>
                ))}
              </Select>
            </div>

            <Textarea
              label="Initial Remarks"
              placeholder="Facing preference, site visit availability, or referral details…"
              value={notes}
              onChange={setNotes}
              rows={3}
            />

            {salesReps && (
              <Select
                label="Assign to Sales Representative"
                selectedKey={selectedRepId}
                onSelectionChange={(key) => {
                  if (key) setSelectedRepId(String(key));
                }}
              >
                <SelectItem key="unassigned" id="unassigned">
                  Unassigned (Queue)
                </SelectItem>
                {salesReps
                  .filter((rep) => rep.isActive)
                  .map((rep) => (
                    <SelectItem key={rep.id} id={rep.id}>
                      {rep.name} ({rep.email})
                    </SelectItem>
                  ))}
              </Select>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!canSubmit}
              onClick={() => {
                const targetAssignee = salesReps ? selectedRepId : assignedToId;
                const newLead: Lead = {
                  id: generateLeadId(),
                  name: name.trim(),
                  phone: phone.trim(),
                  email: email.trim() || "not-provided@prospect.in",
                  city: city.trim() || "Bengaluru",
                  address: address.trim(),
                  source,
                  stage: "New",
                  qualification,
                  project,
                  plotSize,
                  assignedTo: targetAssignee,
                  assignedBy: salesReps ? "Rakesh Sharma (Admin)" : "Self-logged",
                  assignedAt: "Just now",
                  lastCallOutcome: "Not Called Yet",
                  lastContact: "Just now",
                  nextFollowUp: "Today, 4:00 PM",
                  followUpUrgency: "Due Today",
                  siteVisit: { status: "None" },
                  notes: notes.trim() || "Added by sales representative.",
                  avatarColor: "blue",
                };
                onCreate(newLead);
                resetForm();
                close();
              }}
            >
              Add
            </Button>
          </ModalFooter>
        </>
      )}
    </Modal>
  );
}
