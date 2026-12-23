<div align="center">
  <a href="https://crm.alokadevelopers.com">
    <img src="docs/assets/hero-cover.png" alt="Aloka CRM — Real-time plotted development Lead CRM & Sales Operations workspace" width="100%" />
  </a>

  <br /><br />

  <h1>Aloka CRM</h1>
  <p>
    <strong>Real-time plotted development Lead CRM &amp; Sales Operations workspace</strong><br />
    Built with <strong>BoardUI</strong>, <strong>Next.js 16</strong>, <strong>Tailwind CSS v4</strong>, <strong>React Aria</strong>, and <strong>Supabase</strong>.
  </p>

  <p>
    <a href="https://crm.alokadevelopers.com"><strong>Live Workspace →</strong></a>
    &nbsp;·&nbsp;
    <a href="#product-showcase">Showcase</a>
    &nbsp;·&nbsp;
    <a href="#core-capabilities">Features</a>
    &nbsp;·&nbsp;
    <a href="#boardui-design-system">Design System</a>
    &nbsp;·&nbsp;
    <a href="#architecture">Architecture</a>
    &nbsp;·&nbsp;
    <a href="#getting-started">Getting Started</a>
  </p>

  <p>
    <a href="https://github.com/ran9an/LeadCRM/releases/tag/v2.5.2"><img src="https://img.shields.io/badge/Release-v2.5.2-2563EB?style=flat-square" alt="Release v2.5.2" /></a>
    <img src="https://img.shields.io/badge/Next.js-16.5.2-000000?style=flat-square&logo=nextdotjs" alt="Next.js 16.5.2" />
    <img src="https://img.shields.io/badge/React-19.3.1-149ECA?style=flat-square&logo=react" alt="React 19.3.1" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/UI-BoardUI_%2B_React_Aria-6366F1?style=flat-square" alt="BoardUI + React Aria" />
    <img src="https://img.shields.io/badge/Backend-Supabase_Realtime-3ECF8E?style=flat-square&logo=supabase" alt="Supabase Realtime" />
  </p>
</div>

---

## Overview

**Aloka CRM** replaces fragmented spreadsheets with a unified, role-scoped sales operations portal for **Aloka Developers** (`Aloka Green County`, `Bhumika Panorama Enclave Phase I`). Every call log, stage change, site visit, reminder, Meta CAPI conversion signal, and incoming webhook syncs in real time across Admin and Sales Representative sessions.

---

## Product Showcase

### Plot Projects Directory &amp; Modular 4-Tab Editor
Hero banners, status &amp; lead-count pills, live `₹ L`/`₹ Cr` indicative pricing tiles, purple nearby landmark rows, sentence-cased amenities, cover photo selection, and cross-tab form validation.

<p align="center">
  <img src="docs/assets/showcase-projects.png" alt="Aloka CRM Plot Projects Directory and 4-Tab Editor" width="100%" />
</p>

### Sales Representatives V2 — Light, Dark &amp; Mobile Sheet
BoardUI `StatCards` with drill-downs, ARIA data table with load bars and uniform `88px` action pills, `Auto-assign` &amp; `Workload by rep` right rail, and a focus-trapped mobile bottom detail drawer.

<p align="center">
  <img src="docs/assets/showcase-reps.png" alt="Aloka CRM Sales Representatives V2 in Light, Dark, and Mobile Bottom Sheet" width="100%" />
</p>

---

## Core Capabilities

| Workspace Area | Capabilities |
| :--- | :--- |
| **Overview &amp; Live Analytics** | Dynamic KPI cards (`Total Pipeline Leads`, `Follow-ups Due`, `Site Visits Scheduled`, `Site Visits Done`) and 12-month `Site Visits Completed` &amp; `Qualified Leads` charts computed live from Postgres rows. |
| **Lead Directory &amp; Filtering** | Paginated TanStack + React Aria data table supporting `4,200+` leads with unified filtering by **Stage**, **Source** (`Meta Ads`, `Google Ads`, `Housing.com`, `Magicbricks`, `99acres`, `Website`, `WhatsApp`, `Referral` with original brand logos), **Qualification** (`Hot`, `Warm`, `Cold`, `Junk`, `Pending`), **Assigned Rep**, **Date range**, and instant phone/name search. |
| **Kanban Pipeline Board** | Visual stage-by-stage pipeline (`New` → `Contacted` → `Qualified` → `Visit Scheduled` → `Visit Done` → `Booked` / `Not Interested`) with one-click stage progression. |
| **Lead Detail Drawer** | Single `Draft` state with dirty-save guard, **Repeat** badge &amp; previous source trail, **Call** / **WhatsApp** actions, call disposition logging, **Junk / Not Interested Reason** picker (presets + custom `"Other"` pain point), site visit scheduling, follow-up reminder creation, campaign attribution, and IST activity log. |
| **Plot Projects Directory** | Redesigned `ProjectCard` showcase (`Aloka Green County`, `Bhumika Phase I`) with hero banners, RERA details, availability bar, cyan pricing tiles, nearby locations, amenities, brochures, layout plans, `AlertDialog` delete confirmation, and a **4-tab Add/Edit Project modal**. |
| **Sales Representatives V2** | BoardUI `StatCards`, ARIA table with client-side search &amp; underline tabs, atomic sequential **round-robin** auto-assign toggle, `Workload by rep` bars, edit **Name/Email/Projects**, reset passwords, hard-delete rep with keep-name or unassign choice, and mobile bottom detail sheet. |
| **Native Integrations &amp; Meta CAPI** | 7 native webhook endpoints (Websites, Meta Lead Ads, OpenWA CTWA WhatsApp, Magicbricks, Housing.com, 99acres, Google Ads) with per-phone locking, plus **Meta Conversions API (CAPI)** sync firing `LeadSubmitted`, `QualifiedLead`, `Schedule`, `SiteVisitDone`, `Purchase`, and `DisqualifiedLead` (on both `Not Interested` and `Junk`). |
| **Google Sheets / CSV Importer** | Admin bulk-import modal with tab-separated paste or `.csv`/`.tsv` upload, smart column aliases, collision-free lead IDs, and batched 100-row Supabase inserts. |
| **Profile &amp; Versioning** | Self-service **Profile &amp; Security** modal (name, avatar upload, password change) plus in-app sidebar version indicator and release notes viewer synced with SemVer releases. |

---

## BoardUI Design System

Aloka CRM follows **BoardUI** design conventions across every surface:

- **Source-Owned Primitives:** Base and application components live under `src/components/base/` and `src/components/application/` (built on `react-aria-components` for keyboard navigation, focus management, and accessible overlays).
- **Semantic Color Tokens Only:** Surfaces, text hierarchy, borders, status chips, and charts (`bg-background-primary-default`, `bg-background-secondary-default`, `text-text-primary`, `border-separator-border`, `accent-*`) adapt automatically between Light and Dark modes via `.dark` on `<html>`.
- **Composite Typography:** Type scales use BoardUI's composite utilities from `src/styles/typography.css` (`text-title-3-semibold`, `text-headline-medium`, `text-body-medium`, `text-caption-1-regular`).
- **Logical Spacing &amp; Icons:** Logical CSS properties (`ps-*`, `pe-*`, `ms-*`, `me-*`), `cx()` class merging from `src/utils/cx.ts`, and `@remixicon/react` component references.

---

## Architecture

```mermaid
flowchart LR
  Sources["Lead Sources<br/>(Websites · Meta/Google Ads · Portals · WhatsApp)"] -->|"POST /api/webhooks/*"| Webhook["Next.js Route Handlers<br/>(10-digit Phone Dedupe + Round-Robin)"]
  Sheets["Google Sheets / CSV<br/>(Admin Import Modal)"] -->|"Batched Insert (100 rows)"| DB[("Supabase PostgreSQL<br/>RLS + Realtime + RPCs")]
  Webhook -->|"Insert / Update Repeat Inquiry"| DB
  DB <-->|"Paginated Query + WebSocket Sync"| Hook["useCrmRealtime()<br/>(src/hooks/use-crm-realtime.ts)"]
  Hook --> AdminUI["Admin Control Panel<br/>(All Leads · Rep Controls · Sources)"]
  Hook --> RepUI["Sales Rep Workspace<br/>(Assigned Leads · Pipeline · Follow-ups)"]
  Hook -.->|"Stage / Junk Signals"| CAPI["Meta CAPI Sync<br/>(/api/meta/capi)"]
  Storage[("Supabase Storage<br/>project-assets · profile-avatars")] <--> AdminUI
  Storage <--> RepUI
```

### Data &amp; Security Model (Supabase)

- **Tables (`public`):** `profiles`, `projects`, `leads` (with normalized 10-digit `phone_normalized`, repeat tracking, and campaign attribution), `reminders`, `lead_activities`, `webhook_events`, `crm_settings`.
- **Row-Level Security:** Admins manage all records (`is_admin()`); Sales Representatives only read and update leads/reminders assigned to `auth.uid()`.
- **Security-Definer RPCs:** `next_round_robin_rep`, `admin_create_sales_rep`, `admin_set_sales_rep_active`, `admin_update_sales_rep`, `admin_reset_sales_rep_password`, `admin_remove_sales_rep`, `admin_delete_sales_rep`, and `update_my_profile`.
- **Storage Buckets:** `project-assets` (Admin-managed brochures, layout plans, images) and `profile-avatars` (user-scoped avatars up to `5 MB`).

---

## Project Structure

```text
docs/
├── assets/                           # Branded README hero cover & showcase images
└── releases/                         # SemVer release notes (auto-published on tag push)
src/
├── app/
│   ├── api/
│   │   ├── meta/capi/route.ts        # Meta Conversions API dispatcher
│   │   ├── projects/re-route/        # Project auto-routing endpoint
│   │   └── webhooks/                 # leads, website, meta, whatsapp, housing, magicbricks, 99acres, google-ads
│   ├── layout.tsx                    # Inter font + BoardUI Toaster root
│   └── page.tsx                      # Role-scoped Admin & Sales Rep CRM shell
├── components/
│   ├── application/                  # BoardUI dashboard charts, stat cards, theme toggle
│   ├── base/                         # BoardUI primitives (Avatar, Button, Chip, Drawer, Modal, Switch, Table...)
│   ├── crm/
│   │   ├── admin-reps-panel.tsx      # Sales Reps V2 + overview compact leaderboard + rep modals
│   │   ├── reps-v2-*.tsx             # Helpers, BoardUI StatCards rail, ARIA table & mobile list
│   │   ├── rep-detail-sheet.tsx      # Mobile bottom sheet drawer with focus trap
│   │   ├── projects-panel.tsx        # Plot Projects directory container
│   │   ├── project-card*.tsx         # Redesigned ProjectCard & parsing helpers
│   │   ├── project-form-*.tsx        # Modular 4-tab Add/Edit Project modal
│   │   ├── lead-detail-drawer.tsx    # Call log, Junk/Not Interested reasons, visits, attribution
│   │   ├── lead-import-modal.tsx     # Batched Google Sheets / CSV importer
│   │   ├── leads-table-card.tsx      # Paginated TanStack + React Aria lead directory
│   │   ├── lead-sources-panel.tsx    # Native webhook connectors & delivery log
│   │   ├── source-badge.tsx          # Original brand logos for lead sources
│   │   └── unified-filter-drawer.tsx # Combined Rep/Source/Qual/Stage/Project/Date filter
│   └── foundations/                  # DirectionProvider, ScrollFade, icons
├── data/
│   ├── crm-data.ts                   # Domain types, stage/qual/source configs, dispositions
│   └── crm-version.ts                # Live CRM version & in-app changelog
├── hooks/use-crm-realtime.ts         # Paginated loader, Supabase Realtime & mutations
├── lib/
│   ├── crm/                          # Lead ingestion, round-robin & project routing
│   ├── meta/capi.ts                  # Meta CAPI event mapping & EMQ hashing
│   └── supabase/                     # Browser client & DB-to-UI row mappers
└── styles/                           # BoardUI theme.css & typography.css tokens
```

---

## Webhook API

Send leads from landing pages, WordPress/PHP forms, or **n8n** workflows to `POST /api/webhooks/leads`:

```bash
curl -X POST https://crm.alokadevelopers.com/api/webhooks/leads \
  -H "Content-Type: application/json" \
  -H "x-webhook-secret: YOUR_CRM_WEBHOOK_SECRET" \
  -d '{
    "name": "Prospect Name",
    "phone": "+91 98450 00000",
    "email": "prospect@example.com",
    "city": "Bengaluru",
    "source": "Website",
    "project": "Aloka Green County",
    "notes": "Website brochure inquiry"
  }'
```

- **Deduplication:** Matches on the last 10 phone digits (`phone_normalized`). Repeat inquiries increment `repeat_count`, update the latest source, preserve the existing assigned rep, and append a `repeat_inquiry` activity log entry.
- **Release Workflow:** Pushing any `v*.*.*` tag triggers [`.github/workflows/release.yml`](.github/workflows/release.yml) to publish a GitHub Release automatically from `docs/releases/<tag>.md`. See [`CHANGELOG.md`](CHANGELOG.md) for full release history.

---

## Getting Started

### 1. Environment Variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
CRM_WEBHOOK_SECRET=optional-shared-webhook-secret
```

### 2. Install &amp; Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Typecheck, Lint &amp; Production Build

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run start
```
