<div align="center">
  <img src="public/brand/aloka-logo.png" alt="Aloka Developers" width="56" height="56" />
  <h1>Aloka CRM</h1>
  <p>
    <strong>Real-time plotted development Lead CRM &amp; Sales Operations workspace</strong><br />
    Built with <strong>BoardUI</strong>, <strong>Next.js 16</strong>, <strong>Tailwind CSS v4</strong>, <strong>React Aria</strong>, and <strong>Supabase</strong>.
  </p>
  <p>
    <a href="https://crm.alokadevelopers.com"><strong>Live Workspace →</strong></a>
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
    <img src="https://img.shields.io/badge/Next.js-16.5.0-000000?style=flat-square&logo=nextdotjs" alt="Next.js 16.5.0" />
    <img src="https://img.shields.io/badge/React-19.3.1-149ECA?style=flat-square&logo=react" alt="React 19.3.1" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/UI-BoardUI_%2B_React_Aria-6366F1?style=flat-square" alt="BoardUI + React Aria" />
    <img src="https://img.shields.io/badge/Backend-Supabase_Realtime-3ECF8E?style=flat-square&logo=supabase" alt="Supabase Realtime" />
  </p>
</div>

---

## Overview

**Aloka CRM** replaces fragmented spreadsheets with a unified, role-scoped sales operations portal for **Aloka Developers** (`Aloka Green County`, `Bhumika Panorama Enclave Phase I`). Every call log, stage change, site visit, reminder, and incoming webhook syncs in real time across Admin and Sales Representative sessions.

---

## Core Capabilities

| Workspace Area | Capabilities |
| :--- | :--- |
| **Overview & Live Analytics** | Dynamic KPI cards (`Total Pipeline Leads`, `Follow-ups Due`, `Site Visits Scheduled`, `Site Visits Done`) and 12-month `Site Visits Completed` & `Qualified Leads` charts computed live from Postgres rows. |
| **Lead Directory & Filtering** | Paginated TanStack + React Aria data table supporting `3,700+` leads with multi-criteria filtering by **Stage**, **Source** (`Meta Ads`, `Google Ads`, `Housing.com`, `Magicbricks`, `99acres`, `Website`, `WhatsApp`, `Referral`), **Qualification** (`Hot`, `Warm`, `Cold`, `Pending`), **Assigned Rep**, and instant phone/name search. |
| **Kanban Pipeline Board** | Visual stage-by-stage pipeline (`New` → `Contacted` → `Qualified` → `Visit Scheduled` → `Visit Done` → `Booked` / `Not Interested`) with one-click stage progression. |
| **Lead Detail Drawer** | Inline call disposition logging, site visit scheduling with cab pickup toggle, follow-up reminder creation, direct **Call** / **WhatsApp** actions, Admin lead deletion, and on-demand **Real-Time Activity Log**. |
| **Projects Directory** | Centralized reference for plotted developments (`Aloka Green County`, `Bhumika Panorama Enclave Phase I`) with RERA details, plot inventory, amenities, nearby locations, Google Maps links, image galleries, brochures, and layout plan PDFs stored in Supabase Storage. |
| **Admin Rep Management** | Create sales rep accounts, toggle **Active / Paused** status (`admin_set_sales_rep_active`), edit rep **Name**, **Email**, and **Project Access** (`admin_update_sales_rep`), reset rep passwords (`admin_reset_sales_rep_password`), bulk unassign & pause, and drill into per-rep progress metrics. |
| **Google Sheets / CSV Importer** | Admin bulk-import modal with tab-separated Google Sheets paste or `.csv`/`.tsv` upload, smart column mapping, and 10-digit normalized phone deduplication. |
| **Lead Sources & Webhook Gateway** | Live `POST /api/webhooks/leads` endpoint with phone deduplication, repeat-inquiry activity logging, Admin webhook inspection log, and built-in **Test Endpoint** action. |
| **Profile & Security** | Self-service **Profile & Security** modal for both Admins and Sales Reps to update their display name, upload/remove a custom profile photo (`profile-avatars` bucket), and change their sign-in password. |

---

## BoardUI Design System

Aloka CRM follows **BoardUI** design conventions across every surface:

- **Source-Owned Primitives:** Base and application components live under `src/components/base/` and `src/components/application/` (built on `react-aria-components` for keyboard navigation, focus management, and accessible overlays).
- **Semantic Color Tokens Only:** Surfaces, text hierarchy, borders, status chips, and charts (`bg-background-primary-default`, `bg-background-secondary-default`, `text-text-primary`, `border-separator-border`, `accent-*`) adapt automatically between Light and Dark modes via `.dark` on `<html>`.
- **Composite Typography:** Type scales use BoardUI's composite utilities from `src/styles/typography.css` (`text-title-3-semibold`, `text-headline-medium`, `text-body-medium`, `text-caption-1-regular`).
- **Logical Spacing & Icons:** Logical CSS properties (`ps-*`, `pe-*`, `ms-*`, `me-*`), `cx()` class merging from `src/utils/cx.ts` (Tailwind-merge aware of composite typography tokens), and `@remixicon/react` component references.

---

## Architecture

```mermaid
flowchart LR
  Sources["Lead Sources<br/>(Websites · Meta/Google Ads · Portals · WhatsApp)"] -->|"POST /api/webhooks/leads"| Webhook["Next.js Route Handler<br/>(10-digit Phone Dedupe)"]
  Sheets["Google Sheets / CSV<br/>(Admin Import Modal)"] -->|"Batch Insert"| DB[("Supabase PostgreSQL<br/>RLS + Realtime")]
  Webhook -->|"Insert / Log Repeat Inquiry"| DB
  DB <-->|"Paginated Query + WebSocket Sync"| Hook["useCrmRealtime()<br/>(src/hooks/use-crm-realtime.ts)"]
  Hook --> AdminUI["Admin Control Panel<br/>(All Leads · Rep Controls · Sources)"]
  Hook --> RepUI["Sales Rep Workspace<br/>(Assigned Leads · Pipeline · Follow-ups)"]
  Storage[("Supabase Storage<br/>project-assets · profile-avatars")] <--> AdminUI
  Storage <--> RepUI
```

### Data & Security Model (Supabase)

- **Tables (`public`):** `profiles`, `projects`, `leads` (with normalized 10-digit `phone_normalized`), `reminders`, `lead_activities`, `webhook_events`.
- **Row-Level Security:** Admins manage all records (`is_admin()`); Sales Representatives only read and update leads/reminders assigned to `auth.uid()`.
- **Security-Definer RPCs:** `admin_create_sales_rep`, `admin_set_sales_rep_active` (also syncs `auth.users.banned_until`), `admin_update_sales_rep`, `admin_reset_sales_rep_password`, `admin_remove_sales_rep`, and `update_my_profile`.
- **Storage Buckets:** `project-assets` (Admin-managed project brochures, layout plans, images) and `profile-avatars` (user-scoped profile photo uploads up to `5 MB`).

---

## Project Structure

```text
src/
├── app/
│   ├── api/webhooks/leads/route.ts   # Inbound lead ingestion & phone deduplication
│   ├── globals.css
│   ├── layout.tsx                    # Inter font + BoardUI Toaster root
│   └── page.tsx                      # Role-scoped Admin & Sales Rep CRM shell
├── components/
│   ├── application/                  # BoardUI dashboard charts, stat cards, theme toggle
│   ├── base/                         # BoardUI primitives (Avatar, Button, Chip, Drawer, Modal, Table, Select...)
│   ├── crm/
│   │   ├── activity-feed-card.tsx    # Due & upcoming follow-up checklist
│   │   ├── admin-reps-panel.tsx      # Active/Inactive toggle, edit rep, reset password, rep KPIs
│   │   ├── lead-detail-drawer.tsx    # Call log, site visit scheduling, activity history
│   │   ├── lead-import-modal.tsx     # Google Sheets / CSV paste & file importer
│   │   ├── lead-search-bar.tsx       # Instant lead lookup
│   │   ├── lead-sources-panel.tsx    # Webhook snippets & ingestion log
│   │   ├── leads-table-card.tsx      # TanStack + React Aria paginated lead directory
│   │   ├── new-lead-modal.tsx        # Walk-in / Referral lead creation
│   │   ├── pipeline-board-view.tsx   # Kanban pipeline view
│   │   ├── pipeline-summary-card.tsx # Stage distribution summary
│   │   ├── profile-settings-modal.tsx# Self-service name, avatar & password settings
│   │   ├── projects-panel.tsx        # Plot projects, brochures, maps & gallery
│   │   ├── sales-rep-sidebar.tsx     # Collapsible BoardUI sidebar + user profile footer
│   │   └── sales-rep-sign-in.tsx     # Admin & Rep authentication portal
│   └── foundations/                  # DirectionProvider, ScrollFade, icons
├── data/crm-data.ts                  # CRM domain types, stage/source configs, trend builders
├── hooks/use-crm-realtime.ts         # Paginated data loader, Supabase Realtime & mutations
├── lib/supabase/                     # Browser client & DB-to-UI row mappers
├── styles/                           # theme.css & typography.css (BoardUI tokens)
└── utils/                            # cx(), directional-icon, outside-press helpers
```

---

## Webhook API

Send leads from landing pages, WordPress/PHP forms, or **n8n** workflows to `POST /api/webhooks/leads`:

```bash
curl -X POST https://crm.alokadevelopers.com/api/webhooks/leads \
  -H "Content-Type: application/json" \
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

- **Deduplication:** Matches on the last 10 phone digits (`phone_normalized`). Repeat inquiries append a `repeat_inquiry` entry to `lead_activities` instead of creating duplicate leads.
- **Optional Auth:** Set `CRM_WEBHOOK_SECRET` in environment variables and pass it via the `x-webhook-secret` request header.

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

### 2. Install & Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Typecheck, Lint & Production Build

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run start
```
