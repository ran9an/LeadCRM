export interface CrmChangelogEntry {
  version: string;
  date: string;
  title: string;
  highlights: {
    type: "new" | "fixed" | "improved";
    text: string;
  }[];
}

export const CRM_VERSION = "v2.9.0";
export const CRM_RELEASE_DATE = "Dec 31, 2026";

export const CRM_CHANGELOG: CrmChangelogEntry[] = [
  {
    version: "v2.9.0",
    date: "Dec 31, 2026",
    title: "Read-Only CRM Bridge API for Marketing Funnel Reporting",
    highlights: [
      {
        type: "new",
        text: "Added read-only GET /api/bridge/marketing-funnel endpoint returning cumulative { newLeads, qualifiedLeads, visitsScheduled, visitsCompleted, bookings } plus byCampaign, bySource, byDate, and stageCounts breakdowns with zero PII.",
      },
      {
        type: "new",
        text: "Added IST (Asia/Kolkata) date-range filtering (from/to, dateField=created|visit) and campaign/ad/form/source/project query filters with paginated Supabase fetching (up to 50,000 leads).",
      },
      {
        type: "improved",
        text: "Secured bridge requests with constant-time SHA-256 verification against CRM_BRIDGE_API_KEY (fail-closed 503/401, Bearer / x-api-key / x-bridge-api-key headers, Cache-Control: no-store) and documented setup in docs/CRM_BRIDGE_API.md.",
      },
    ],
  },
  {
    version: "v2.8.0",
    date: "Dec 31, 2026",
    title: "Centralized Settings Hub, Cleaner Sidebar & Social/Referral Webhooks",
    highlights: [
      {
        type: "new",
        text: "Added a centered Settings Hub modal (CrmSettingsModal) with a grouped inner sidebar rail containing General, Profile & Security, Appearance, Connections, Integrations, Meta CAPI, Project Routing, Webhook Logs, and Updates & About.",
      },
      {
        type: "new",
        text: "Added Social Media lead source support (icon, filters, import & manual-entry mapping) and dedicated /api/webhooks/social and /api/webhooks/referral webhook endpoints.",
      },
      {
        type: "new",
        text: "Added status filter pills, search, and error count badges to Webhook Ingestion Logs inside Settings.",
      },
      {
        type: "improved",
        text: "Moved Lead Sources and the bottom-corner version pill out of the primary sidebar so daily navigation stays focused; #sources and #settings/<tab> deep-links open directly into the Settings Hub.",
      },
      {
        type: "improved",
        text: "Refactored LeadSourcesPanel into modular tab components under src/components/crm/settings/ and kept LeadSourcesPanel as a thin backwards-compatible wrapper.",
      },
    ],
  },
  {
    version: "v2.7.0",
    date: "Dec 30, 2026",
    title: "Independent Round-Robin Toggle & Sales Rep Actions Menu",
    highlights: [
      {
        type: "new",
        text: "Added an independent Round-Robin toggle per sales rep (backed by profiles.round_robin_enabled and admin_set_sales_rep_round_robin RPC) separate from Active login access.",
      },
      {
        type: "improved",
        text: "Updated round-robin lead assignment (next_round_robin_rep RPC and fallback) to only assign incoming leads to reps who are both Active and Round-Robin enabled.",
      },
      {
        type: "new",
        text: "Added a unified three-dot RepActionsMenu across the Sales Reps table, Overview leaderboard, and mobile detail sheet with View Leads, Edit Profile & Projects, Reset Password, Round-Robin toggle, Active toggle, Pause & Unassign, and Delete Rep actions.",
      },
    ],
  },
  {
    version: "v2.6.0",
    date: "Dec 28, 2026",
    title: "Split-Panel Login Redesign & Mobile Header Cleanup",
    highlights: [
      {
        type: "improved",
        text: "Redesigned the sign-in screen with a split-panel layout featuring Aloka Developers hero imagery (merged from PR #2).",
      },
      {
        type: "fixed",
        text: "Refactored the top header bar on mobile viewports into a clean two-row layout so the menu icon, search field, and action buttons never stack or overlap.",
      },
      {
        type: "improved",
        text: "Removed the Live connection status chip from the CRM header for a cleaner, more compact toolbar.",
      },
    ],
  },
  {
    version: "v2.5.2",
    date: "Dec 23, 2026",
    title: "Branded GitHub Hero Cover & Showcase README",
    highlights: [
      {
        type: "new",
        text: "Added branded GitHub hero cover (docs/assets/hero-cover.png) featuring multi-screen light, dark, project, editor, and mobile CRM mockups.",
      },
      {
        type: "new",
        text: "Added Plot Projects and Sales Reps V2 showcase gallery images (showcase-projects.png, showcase-reps.png) embedded in README.md.",
      },
      {
        type: "improved",
        text: "Refreshed README.md with updated v2.5.2 badges, Junk qualification, Meta CAPI architecture, and current project module structure.",
      },
    ],
  },
  {
    version: "v2.5.1",
    date: "Dec 23, 2026",
    title: "Junk Qualification, Call Outcome Cleanup & DisqualifiedLead CAPI Sync",
    highlights: [
      {
        type: "new",
        text: "Added Junk to Lead Qualification in exact order: Hot, Warm, Cold, Junk, Pending (synced across Lead Detail Drawer, Filters, New Lead modal, CSV import, and URL params).",
      },
      {
        type: "improved",
        text: "Selecting Junk in the Lead Detail Drawer displays the Junk / Not Interested Reason selector with preset reasons and custom Other pain-point input.",
      },
      {
        type: "improved",
        text: "Meta CAPI DisqualifiedLead now fires on transitions into either stage Not Interested or qualification Junk without double-firing, passing Junk as fallback disqualification_reason.",
      },
      {
        type: "fixed",
        text: "Removed Negotiation / Token Discussed from Last Call Outcome options and cleaned up its auto-qualification branch.",
      },
    ],
  },
  {
    version: "v2.5.0",
    date: "Dec 22, 2026",
    title: "Plot Projects Redesign, 4-Tab Project Form & Sales Reps V2",
    highlights: [
      {
        type: "new",
        text: "Redesigned Plot Projects directory and ProjectCard with hero image banners, status/lead-count overlay pills, key facts panel with availability bar, cyan plot-dimension tiles with indicative ₹ L/Cr pricing, purple nearby landmark rows, sentence-cased amenities, and pinned Brochure/Layout Plan/Copy/Edit/Delete footer.",
      },
      {
        type: "new",
        text: "Revamped Add/Edit Project modal into a modular 4-tab form (Basics, Pricing & plots, Nearby & amenities, Media & docs) with live pricing tile preview, chip/tag builders, cover photo selection, and cross-tab validation.",
      },
      {
        type: "new",
        text: "Redesigned Sales Representatives (#reps) page to V2 layout using BoardUI StatCards (Active reps, Unassigned, Hot / qualified, Booked), ARIA table with load bars, Auto-assign & Workload by rep right rail, mobile compact list, and bottom RepDetailSheet with focus restoration.",
      },
      {
        type: "improved",
        text: "Added AlertDialog delete confirmation on projects, client-side rep search and underline status tabs, filename-safe document inputs, and consistent uniform action pill alignment across breakpoints.",
      },
      {
        type: "improved",
        text: "Removed duplicate Unassigned leads card from the #reps sidebar and duplicate page title strip on #reps, keeping the Overview compact leaderboard intact.",
      },
      {
        type: "fixed",
        text: "Prevented duplicate key errors (leads_pkey) during bulk CSV import with unique ID generation, header aliases, phone prefix cleanup, and batched 100-row Supabase inserts.",
      },
      {
        type: "fixed",
        text: "Shown Repeat lead badge only inside LeadDetailDrawer instead of repeating it in the Leads table rows.",
      },
      {
        type: "fixed",
        text: "Fixed dark-mode OFF toggle switch track contrast (bg-border-button-default) and Tailwind v4 responsive layer ordering on the #reps right rail and table columns.",
      },
      {
        type: "fixed",
        text: "Hardened project URL/data-URI validation, parenthesized plot-size splitting, base-rate/RERA/nearby-location parsers, stale hero error reset, and disabled document tooltips.",
      },
      {
        type: "fixed",
        text: "Patched Next.js security vulnerabilities (upgraded next to 16.5.2).",
      },
    ],
  },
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
