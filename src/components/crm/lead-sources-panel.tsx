"use client";

import { useState } from "react";
import {
  RiCheckLine,
  RiFileCopyLine,
  RiGlobalLine,
  RiLinksLine,
  RiRefreshLine,
  RiSendPlane2Line,
} from "@remixicon/react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { Button } from "@/components/base/buttons/button";
import { toast } from "@/components/base/toast/toast";
import type { WebhookEvent } from "@/data/crm-data";

const WEBHOOK_ENDPOINT = "https://crm.alokadevelopers.com/api/webhooks/leads";

const STATUS_COLOR: Record<WebhookEvent["status"], ChipColor> = {
  created: "lime",
  deduplicated: "orange",
  error: "rose",
};

const SOURCE_CARDS = [
  {
    id: "greencounty",
    title: "1. greencounty.alokadevelopers.com",
    tag: "Landing Page",
    description:
      "Post inquiry form submissions directly to the CRM webhook with source='Website' and project='Aloka Green County'.",
    sample: `{
  "name": "Prospect Name",
  "phone": "+91 98450 00000",
  "email": "prospect@example.com",
  "source": "Website",
  "project": "Aloka Green County",
  "notes": "Green County landing page inquiry"
}`,
  },
  {
    id: "main-site",
    title: "2. alokadevelopers.com",
    tag: "Main Website",
    description:
      "Forward contact, site visit, and brochure download leads server-side from index.php into the CRM webhook.",
    sample: `{
  "name": "Prospect Name",
  "phone": "+91 98450 00000",
  "email": "prospect@example.com",
  "city": "Bengaluru",
  "source": "Website",
  "project": "Bhumika Panorama Enclave Phase I"
}`,
  },
  {
    id: "meta-google",
    title: "3. Meta Lead Ads & Google Ads",
    tag: "Paid Ads (n8n)",
    description:
      "Connect Meta Lead Gen & Google Ads Lead Form triggers in n8n to map campaign name to project and post here.",
    sample: `{
  "name": "{{$json.full_name}}",
  "phone": "{{$json.phone_number}}",
  "email": "{{$json.email}}",
  "source": "Meta Ads",
  "project": "Aloka Green County"
}`,
  },
  {
    id: "portals",
    title: "4. Magicbricks, 99acres & Housing.com",
    tag: "Property Portals",
    description:
      "Connect portal webhook forwarding or email-parser workflow in n8n so every inquiry lands in Unassigned queue.",
    sample: `{
  "name": "{{$json.name}}",
  "phone": "{{$json.mobile}}",
  "source": "Magicbricks",
  "project": "Aloka Green County"
}`,
  },
];

export function LeadSourcesPanel({
  events,
  onRefresh,
}: {
  events: WebhookEvent[];
  onRefresh: () => Promise<void>;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [testing, setTesting] = useState(false);

  const copyText = async (id: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
      toast.success(`${label} copied`);
    } catch {
      toast.info(label, { description: value });
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    try {
      const res = await fetch("/api/webhooks/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Webhook Test Lead",
          phone: "+91 90000 12345",
          source: "Website",
          project: "Aloka Green County",
          notes: "Connectivity test from Lead Sources panel (safe to delete).",
        }),
      });
      const json = (await res.json()) as { status?: string; error?: string; leadId?: string };
      if (!res.ok) {
        toast.error("Webhook test failed", {
          description: json.error ?? `HTTP ${res.status}`,
        });
      } else {
        toast.success(`Webhook ${json.status ?? "ok"}`, {
          description: `Lead ${json.leadId ?? ""} logged. Refreshing event log...`,
        });
        await onRefresh();
      }
    } catch (err) {
      toast.error("Webhook test error", {
        description: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-title-3-semibold text-text-primary">
                Live Lead Ingestion Webhook
              </h2>
              <Chip variant="subtle" color="blue">
                Unassigned Queue Default
              </Chip>
            </div>
            <p className="text-caption-1-regular text-text-tertiary">
              Connect each lead-flowing source one by one to this endpoint. Duplicate 10-digit phone numbers automatically merge into the existing lead&apos;s activity log.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="small"
              leadingIcon={copiedId === "url" ? RiCheckLine : RiFileCopyLine}
              onClick={() => copyText("url", WEBHOOK_ENDPOINT, "Webhook URL")}
            >
              {copiedId === "url" ? "Copied URL" : "Copy Webhook URL"}
            </Button>
            <Button
              variant="primary"
              size="small"
              leadingIcon={RiSendPlane2Line}
              disabled={testing}
              onClick={handleSendTest}
            >
              {testing ? "Testing..." : "Test Endpoint"}
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-separator-border bg-background-primary-default px-3 py-2 text-caption-1-medium text-text-primary">
          <RiLinksLine className="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden />
          <code dir="ltr" className="truncate">
            POST {WEBHOOK_ENDPOINT}
          </code>
        </div>

        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {SOURCE_CARDS.map((card) => (
            <div
              key={card.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4"
            >
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <RiGlobalLine className="size-4 text-accent-600" aria-hidden />
                    <h3 className="text-body-medium text-text-primary">{card.title}</h3>
                  </div>
                  <Chip variant="subtle" color="neutral">
                    {card.tag}
                  </Chip>
                </div>
                <p className="text-caption-1-regular text-text-tertiary">
                  {card.description}
                </p>
              </div>

              <div className="relative rounded-xl border border-separator-border bg-background-secondary-default p-2.5">
                <pre dir="ltr" className="overflow-x-auto text-caption-1-regular text-text-secondary">
                  {card.sample}
                </pre>
                <div className="mt-2 flex justify-end">
                  <Button
                    variant="secondary"
                    size="small"
                    leadingIcon={copiedId === card.id ? RiCheckLine : RiFileCopyLine}
                    onClick={() => copyText(card.id, card.sample, `${card.title} JSON`)}
                  >
                    {copiedId === card.id ? "Copied" : "Copy Payload"}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-title-3-semibold text-text-primary">
              Recent Webhook Ingestion Log
            </h2>
            <p className="text-caption-1-regular text-text-tertiary">
              Last 50 incoming requests received by /api/webhooks/leads.
            </p>
          </div>
          <Button
            variant="secondary"
            size="small"
            leadingIcon={RiRefreshLine}
            disabled={refreshing}
            onClick={handleRefresh}
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </Button>
        </div>

        {events.length === 0 ? (
          <div className="rounded-2xl border border-separator-border bg-background-primary-default p-6 text-center text-caption-1-regular text-text-tertiary">
            No webhook events recorded yet. Once a source sends a lead (or you click Test Endpoint), events appear here.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-separator-border bg-background-primary-default px-3 py-2 text-caption-1-regular"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <Chip variant="bold" color={STATUS_COLOR[ev.status]}>
                    {ev.status}
                  </Chip>
                  <span className="font-medium text-text-primary">{ev.source}</span>
                  {ev.leadName && (
                    <span className="text-text-secondary">
                      {ev.leadName} ({ev.phone})
                    </span>
                  )}
                  <span className="text-text-tertiary">{ev.message}</span>
                </div>
                <span className="text-text-tertiary">
                  {new Date(ev.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
