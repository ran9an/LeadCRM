export interface CrmChangelogEntry {
  version: string;
  date: string;
  title: string;
  highlights: {
    type: "new" | "fixed" | "improved";
    text: string;
  }[];
}

export const CRM_VERSION = "v2.4.0";
export const CRM_RELEASE_DATE = "Dec 20, 2026";

export const CRM_CHANGELOG: CrmChangelogEntry[] = [
  {
    version: "v2.4.0",
    date: "Dec 20, 2026",
    title: "Round-Robin Fix, Repeat Lead Tags & Rep Deletion",
    highlights: [
      {
        type: "fixed",
        text: "True atomic sequential round-robin assignment across active reps (replaces least-count balancing that skewed toward newly added reps).",
      },
      {
        type: "new",
        text: "Hard-delete sales reps from the database with choice to keep the former rep name on existing leads or mark them Unassigned.",
      },
      {
        type: "new",
        text: "Repeat lead badge in the Leads table and Lead Detail Drawer with repeat count and previous source trail (backfilled across existing repeats).",
      },
      {
        type: "improved",
        text: "Repeat inquiries automatically update the lead source to the latest channel while keeping the previously assigned sales rep.",
      },
      {
        type: "new",
        text: "Added CRM version indicator and release notes viewer below the sidebar profile section.",
      },
    ],
  },
  {
    version: "v2.3.0",
    date: "Dec 20, 2026",
    title: "Source Brand Logos, Call Outcomes & Toolbar Refresh",
    highlights: [
      {
        type: "new",
        text: "Original brand logos for Meta Ads, WhatsApp, Google Ads, Housing.com, Magicbricks, 99acres, Website, and Referral across tables, filters, and connectors.",
      },
      {
        type: "new",
        text: "Added in-place Refresh button on the All Leads toolbar without resetting active filters or pagination.",
      },
      {
        type: "improved",
        text: "Expanded Last Call Outcome dispositions (Basic/Detailed Discussion, Brochure Shared, Negotiation, Busy, Invalid, Broker) with subtle semantic button tints.",
      },
    ],
  },
  {
    version: "v2.2.0",
    date: "Dec 17, 2026",
    title: "Lead Detail Drawer Redesign",
    highlights: [
      {
        type: "improved",
        text: "Single Draft state, sticky summary header, Contact + Campaign Attribution split, grouped qualification controls, and dirty-state save protection.",
      },
      {
        type: "fixed",
        text: "Replaced static 'Just now' contact text with accurate IST 'Last updated' timestamp from the lead activity log.",
      },
    ],
  },
  {
    version: "v2.1.0",
    date: "Dec 16, 2026",
    title: "Meta CAPI Sync & Project Segregation",
    highlights: [
      {
        type: "new",
        text: "Native Meta Conversions API (CAPI) sync with toggleable stage events and Not Interested pain-point reasons.",
      },
      {
        type: "fixed",
        text: "Mapped business_messaging Lead events to LeadSubmitted, skipped portal leads from website pixel events, and added IP/UA forwarding for higher EMQ.",
      },
      {
        type: "improved",
        text: "Dynamic project segregation via campaign codes (AGC / BP1 / BP2) and strict #projects-only fallback to General Enquiry.",
      },
    ],
  },
  {
    version: "v2.0.0",
    date: "Dec 09, 2026",
    title: "Native Integrations & Deduplication",
    highlights: [
      {
        type: "new",
        text: "Native webhooks for Websites, Meta Lead Ads, OpenWA CTWA WhatsApp, Magicbricks, Housing.com, 99acres, and Google Ads.",
      },
      {
        type: "fixed",
        text: "Eliminated concurrent webhook duplicate races with per-phone locking and 24-hour WhatsApp message log spam suppression.",
      },
    ],
  },
];
