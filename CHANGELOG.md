# Changelog

All notable changes to **Aloka CRM** follow [Semantic Versioning](https://semver.org/) (`major.minor.patch`):

- **MAJOR** (`X.0.0`) — Breaking changes to database schema, API contracts, auth, or workflows.
- **MINOR** (`x.Y.0`) — New backwards-compatible features or major UI module redesigns.
- **PATCH** (`x.y.Z`) — Backwards-compatible bug fixes, visual polish, and small tweaks.

---

## [v2.9.0] — 2026-12-31

**Read-Only CRM Bridge API for Marketing Funnel Reporting**

### Added (New)
- Added read-only `GET /api/bridge/marketing-funnel` (`src/app/api/bridge/marketing-funnel/route.ts`) returning top-level `{ newLeads, qualifiedLeads, visitsScheduled, visitsCompleted, bookings }` plus `totalLeads`, `notInterested`, `stageCounts`, `byCampaign`, `bySource`, and `byDate` breakdowns without exposing any lead PII.
- Added pure validation and aggregation helpers (`src/lib/crm/marketing-funnel.ts`) supporting `Asia/Kolkata` date filters (`from`/`startDate`/`dateFrom`, `to`/`endDate`/`dateTo`, `dateField=created|visit`) and attribution filters (`campaignId`, `campaignName`/`campaign`, `adsetId`, `adId`, `formId`, `source`, `project`).
- Added API integration guide (`docs/CRM_BRIDGE_API.md`) covering environment variables, auth headers, parameters, metric definitions, and sample responses.

### Security & Reliability
- Enforced fail-closed `CRM_BRIDGE_API_KEY` authentication (`503` if unset, `401` if invalid) using SHA-256 + `crypto.timingSafeEqual` across `Authorization: Bearer`, `x-api-key`, and `x-bridge-api-key`.
- Added 1,000-row pagination (capped at 50,000 leads), escaped `ILIKE` wildcards, `Cache-Control: no-store`, and `GET, OPTIONS`-only CORS headers.

---

## [v2.8.0] — 2026-12-31

**Centralized Settings Hub, Cleaner Sidebar & Social/Referral Webhooks**

### Added (New)
- Added a centered **Settings Hub** (`src/components/crm/settings/crm-settings-modal.tsx`) opened from the sidebar settings gear (expanded & collapsed) with a grouped inner sidebar rail: **Workspace** (General, Profile, Appearance), **Integrations** (Connections, Integrations, Meta CAPI, Project Routing — Admin only), and **Logs & System** (Webhook Logs — Admin only, Updates & About).
- Added **Appearance** settings tab with Light/Dark selection cards and quick segmented theme switcher using BoardUI transitions.
- Added status filter pills (`All`, `Created`, `Deduplicated`, `Errors`), search bar, and inner-rail error count badge for **Webhook Ingestion Logs**.
- Added **Social Media** canonical lead source across `crm-data.ts`, `source-badge.tsx`, `ingest-lead.ts`, `lead-import-modal.tsx`, `new-lead-modal.tsx`, and `unified-filter-drawer.tsx`, plus dedicated webhook endpoints `/api/webhooks/social` and `/api/webhooks/referral`.

### Changed (Updated)
- Removed **Lead Sources** from the primary sidebar so daily tabs stay visible and uncluttered; `#sources` now opens Settings → **Connections**, and `#settings/<tab>` deep-links directly into the matching tab.
- Removed the app version/updates pill from the bottom corner of the homepage sidebar (`src/components/crm/sales-rep-sidebar.tsx`); version metadata and changelog history now live inside **Settings → Updates & About** and **Settings → General**.
- Refactored the monolithic `LeadSourcesPanel` into modular tab components under `src/components/crm/settings/` and consolidated `ProfileSettingsModal` and the standalone changelog modal into `CrmSettingsModal`.

---

## [v2.7.0] — 2026-12-30

**Independent Round-Robin Toggle & Sales Rep Actions Menu**

### Added (New)
- Added `profiles.round_robin_enabled` (default `true`) and `admin_set_sales_rep_round_robin(p_rep_id, p_round_robin_enabled)` RPC in Supabase so admins can pause round-robin lead distribution for a rep without blocking CRM login.
- Added a second **Round-Robin** toggle alongside **Active** across the Sales Reps desktop table, Overview compact leaderboard, Edit Rep modal, and mobile detail sheet (plus `RR On` / `RR Off` chips on mobile list rows).
- Added shared three-dot `RepActionsMenu` (`src/components/crm/rep-actions-menu.tsx`) replacing the Eye/Edit buttons with View Leads, Edit Profile & Projects, Reset Password, Pause/Enable Round-Robin, Deactivate/Activate Account, Pause & Unassign Leads, and Delete Rep.

### Changed (Updated)
- Updated `next_round_robin_rep(p_project)` RPC and the TypeScript fallback in `src/lib/crm/ingest-lead.ts` to assign auto-routed leads only to reps with both `is_active = true` and `round_robin_enabled = true` (falling back to Unassigned if none match).
- Updated Sales Reps stat strip, Auto-assign mobile card, and right-rail summary to show how many active reps are included in round-robin.

---

## [v2.6.0] — 2026-12-28

**Split-Panel Login Redesign & Mobile Header Cleanup**

### Changed (Updated)
- Redesigned the sign-in screen with a split-panel layout featuring Aloka Developers hero imagery (`public/brand/aloka-login-villa.jpg`, `src/components/crm/sales-rep-sign-in.tsx`, merged from PR #2).
- Removed the `Live` / `Syncing…` / `Offline` status chip from the CRM top bar header (`src/app/page.tsx`) for a cleaner toolbar.

### Fixed
- Fixed mobile top bar layout (`< 640px`) in `src/app/page.tsx` by separating the hamburger menu + search field row from the `Filter` / `Import` / `Add Lead` action row, preventing header controls from stacking over the menu icon.

---

## [v2.5.2] — 2026-12-23

**Branded GitHub Hero Cover & Showcase README**

### Added (New)
- Branded GitHub hero cover (`docs/assets/hero-cover.png`, `1600×860`) showcasing the Aloka Developers brand mark, key metrics, and 5 real layered CRM screens (Sales Reps V2 Light & Dark, Plot Projects Directory, 4-Tab Editor, and Mobile Bottom Sheet).
- Product showcase gallery images: `docs/assets/showcase-projects.png` and `docs/assets/showcase-reps.png`.

### Changed (Updated)
- Refreshed `README.md` with the hero cover banner, showcase gallery, updated badges (`v2.5.2`, `Next.js 16.5.2`), `Junk` qualification, Meta CAPI architecture diagram, and current file tree.

---

## [v2.5.1] — 2026-12-23

**Junk Qualification, Call Outcome Cleanup & DisqualifiedLead CAPI Sync**

### Added (New)
- Added **`Junk`** to `QualificationStatus` in exact order: **`Hot`, `Warm`, `Cold`, `Junk`, `Pending`** (`purple` semantic badge), synced across Lead Detail Drawer, Unified Filter Drawer, New Lead Modal, CSV Import validation, and URL query params.

### Changed (Updated)
- Selecting **`Junk`** in the Lead Detail Drawer now opens the **Junk / Not Interested Reason** picker (preset reasons + `"Other"` custom pain-point input) and saves to `not_interested_reason`.
- Updated Meta CAPI `DisqualifiedLead` trigger (`src/lib/meta/capi.ts`) to fire when a lead transitions into **either** `stage === "Not Interested"` **or** `qualification === "Junk"` (deduplicated so switching between the two does not double-fire), with `"Junk"` as fallback `disqualification_reason`.

### Fixed
- Removed **`Negotiation / Token Discussed`** from `CallDisposition` / `CALL_DISPOSITIONS` and removed its dead auto-qualification branch (`0` existing DB rows used it).

---

## [v2.5.0] — 2026-12-22

**Plot Projects Redesign, 4-Tab Project Form & Sales Reps V2**

### Added (New)
- Redesigned **Plot Projects** directory and `ProjectCard` with hero image banners, opaque-backed status pill, lead-count overlay (`4,216 leads` / `1 lead`), wrapped location/map link, pitch paragraph, key facts panel with availability bar, cyan plot-dimension tiles with indicative `₹ L`/`₹ Cr` pricing, purple nearby-location rows, sentence-cased amenities, and pinned footer actions (`Brochure`, `Layout plan`, `Copy`, `Edit`, `Delete`).
- Revamped **Add / Edit Project modal** into a modular 4-tab form (`Basics`, `Pricing & plots`, `Nearby & amenities`, `Media & docs`) with live inventory bar, interactive plot-size and tag builders, landmark/amenity chip builders, cover photo picker, and cross-tab validation jumping to `Basics` with a pinned alert banner.
- Redesigned **Sales Representatives (`#reps`)** to the V2 layout using BoardUI `StatCards` (`Active reps`, `Unassigned`, `Hot / qualified`, `Booked`), ARIA data table with load bars and uniform `88px` `View` pills, `Auto-assign` and `Workload by rep` right rail, mobile compact list, and bottom `RepDetailSheet` (`28px` top radius, focus trap, `Escape` close + focus restoration).
- Added automated GitHub Release workflow (`.github/workflows/release.yml`) triggered on `v*.*.*` tags.

### Changed (Updated)
- Added `AlertDialog` confirmation before deleting a plot project.
- Added client-side rep search (`Search reps…`), underline filter tabs (`All` / `Active` / `Inactive`), and `"No reps in this filter"` empty state.
- Separated uploaded filename display from document URL inputs in the project form so editing doesn't clobber stored URLs.
- Removed the duplicate **Unassigned leads** card from the `#reps` right rail (switching `1024px–1359px` to 2 balanced columns) and hid the duplicate page title strip on `#reps`.
- Preserved `#overview` compact leaderboard, Supabase API contracts, permissions, and `Visits` (`scheduled/completed`) format unchanged.

### Fixed
- **Bulk CSV import (`leads_pkey`):** Generated collision-free lead IDs, added `assigned` and `remark`/`note` header aliases, stripped leading `p:` phone prefixes, and chunked inserts into 100-row batches (`b712f14`).
- **Repeat tag placement:** Kept the `Repeat` badge exclusively inside `LeadDetailDrawer` (`57e3ddf`).
- **Dark-mode contrast:** Updated BoardUI `Switch` unchecked track and load bar tracks to `bg-border-button-default` so OFF toggles and tracks remain crisp in dark mode (`989a845`).
- **Responsive layout & Tailwind v4 ordering:** Fixed `1280px` `#reps` table action clipping, mutually exclusive `lg:max-[1359px]:grid-cols-2 min-[1360px]:grid-cols-1` rail breakpoints, `360px` mobile project footer label truncation, `360px` modal scrollbar/overflow polish, and `noValidate` custom form validation (`60ea7df`, `40897e5`, `989a845`).
- **Security & parser hardening:** Enforced strict `new URL` HTTP(S) checks and MIME-allowlisted `data:` URIs (PDF/raster images only), fixed comma-inside-parentheses plot-size splitting, tightened base-rate/RERA/nearby-location parsers, fixed stale `heroError` state, and wrapped disabled doc buttons with React Aria `<Focusable>` so tooltips open (`60ea7df`).
- **Next.js security patch:** Upgraded `next` from `16.5.0` to `16.5.2` (PR #1 / `cb8fae2`).

---

## [v2.4.0] — 2026-12-20

**Round-Robin Fix, Repeat Lead Tags & Rep Deletion**

### Added
- Hard-delete sales reps from the database with choice to preserve former rep name or unassign leads.
- Repeat lead badge in `LeadDetailDrawer` with repeat count and previous source trail (827 existing repeat leads backfilled).
- CRM version indicator and release notes viewer below the sidebar profile section.

### Changed
- Repeat inquiries update the lead source to the latest channel while keeping the previously assigned sales rep.

### Fixed
- Atomic sequential round-robin assignment across active reps via `next_round_robin_rep` RPC locking `crm_settings.round_robin_cursor`.

---

## [v2.3.0] — 2026-12-20

**Source Brand Logos, Call Outcomes & Toolbar Refresh**

### Added
- Original brand logos for Meta Ads, WhatsApp, Google Ads, Housing.com, Magicbricks, 99acres, Website, and Referral across tables, filters, and connectors.
- In-place Refresh button on the All Leads toolbar without resetting filters or pagination.

### Changed
- Expanded `Last Call Outcome` dispositions with subtle semantic button tints.

---

## [v2.2.0] — 2026-12-17

**Lead Detail Drawer Redesign**

### Changed
- Single `Draft` state, sticky summary header, Contact + Campaign Attribution split, grouped qualification controls, and dirty-state save protection.

### Fixed
- Replaced static `"Just now"` contact text with accurate IST `"Last updated"` timestamp from the lead activity log.

---

## [v2.1.0] — 2026-12-16

**Meta CAPI Sync & Project Segregation**

### Added
- Native Meta Conversions API (CAPI) sync with toggleable stage events and Not Interested pain-point reasons.

### Changed
- Dynamic project segregation via campaign codes (`AGC` / `BP1` / `BP2`) with strict fallback to `General Enquiry`.

### Fixed
- Mapped `business_messaging` `Lead` events to `LeadSubmitted`, skipped portal leads from website pixel events, and added IP/UA forwarding for higher EMQ.

---

## [v2.0.0] — 2026-12-09

**Native Integrations & Deduplication**

### Added
- Native webhooks for Websites, Meta Lead Ads, OpenWA CTWA WhatsApp, Magicbricks, Housing.com, 99acres, and Google Ads.

### Fixed
- Eliminated concurrent webhook duplicate races with per-phone locking and 24-hour WhatsApp message log suppression.
