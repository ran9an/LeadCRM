# Aloka CRM — Lead Source Automation & Webhook Setup Guide

This guide explains how to connect every inbound marketing and property-portal channel so leads flow automatically into **Aloka CRM** (`https://crm.alokadevelopers.com`) in real time.

---

## 1. How Automatic Lead Ingestion Works

1. Every external source sends an `HTTP POST` request (JSON or `application/x-www-form-urlencoded`) to:
   ```text
   https://crm.alokadevelopers.com/api/webhooks/leads
   ```
2. **Authentication:** Requests include the shared secret via:
   - Header `x-webhook-secret: <YOUR_CRM_WEBHOOK_SECRET>`, OR
   - Google Ads `google_key` field, OR
   - Query parameter `?secret=<YOUR_CRM_WEBHOOK_SECRET>` (for legacy tools that cannot set custom headers).
3. **10-Digit Deduplication:** The API normalizes phone numbers to their last 10 digits.
   - **New phone:** Creates a lead in `stage = "New"` and logs a `created` activity + `webhook_events` row.
   - **Existing phone:** Appends a `repeat_inquiry` activity on the existing lead timeline, updates `updated_at`, and logs `deduplicated` in `webhook_events` (zero duplicate rows).
4. **Routing (Admin-Controlled):**
   - By default (`webhook_routing.autoAssign = false`), new leads enter the **Unassigned Queue** so Admin / Head of Sales can triage them.
   - An Admin can toggle **"Auto-assign incoming leads to active project reps"** directly inside **Lead Sources** (`#sources`), or override per source by adding `?autoAssign=true` / `?autoAssign=false` to the webhook URL.
   - When auto-assign is active, the endpoint picks the active Sales Representative assigned to that project with the **fewest active leads** (balanced round-robin).

---

## 2. One-Time Server Prerequisite (Vercel Env Vars)

In **Vercel → LeadCRM Project → Settings → Environment Variables**, ensure both **Production** and **Preview** have:

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL (`https://eqnbdhnoeqtibxjlrlhk.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Browser auth & realtime client key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Yes (Server only)** | Required by `/api/webhooks/leads` to write leads & settings safely |
| `CRM_WEBHOOK_SECRET` | **Strongly recommended** | Shared secret string verified on incoming webhooks |

> After adding/updating environment variables in Vercel, trigger a **Redeploy** and open **Lead Sources (`#sources`)** inside the CRM — the health chips should show **Server Key Active** and **Secret Protected**.

### Quick Health & Connectivity Check (`curl`)

```bash
# Check server configuration status (safe public booleans only)
curl https://crm.alokadevelopers.com/api/webhooks/leads

# Send a test lead with secret header
curl -X POST "https://crm.alokadevelopers.com/api/webhooks/leads" \
  -H "Content-Type: application/json" \
  -H "x-webhook-secret: YOUR_CRM_WEBHOOK_SECRET" \
  -d '{
    "name": "Test Prospect",
    "phone": "+91 98450 11223",
    "email": "test@example.com",
    "city": "Bengaluru",
    "source": "Website",
    "project": "Aloka Green County",
    "notes": "Test curl lead"
  }'
```

---

## 3. Channel-by-Channel Connection Recipes

### A. Websites (`alokadevelopers.com` & `greencounty.alokadevelopers.com`)

> Never expose `CRM_WEBHOOK_SECRET` in frontend browser JavaScript or HTML forms. Always post from your backend (`index.php`, Node API, or Contact Form 7 / WPForms webhook).

Add this right after your PHP contact/brochure form validation on Hostinger:

```php
<?php
$payload = [
  "name"     => trim($_POST["name"] ?? ""),
  "phone"    => trim($_POST["phone"] ?? ""),
  "email"    => trim($_POST["email"] ?? ""),
  "city"     => trim($_POST["city"] ?? ""),
  "source"   => "Website",
  "project"  => $_POST["project"] ?? "Aloka Green County", // or "Bhumika Panorama Enclave Phase I"
  "plotSize" => $_POST["plot_size"] ?? "30×40 (1200 sq.ft)",
  "notes"    => trim($_POST["message"] ?? "Submitted via website inquiry form"),
];

$ch = curl_init("https://crm.alokadevelopers.com/api/webhooks/leads");
curl_setopt_array($ch, [
  CURLOPT_POST           => true,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT        => 8,
  CURLOPT_HTTPHEADER     => [
    "Content-Type: application/json",
    "x-webhook-secret: YOUR_CRM_WEBHOOK_SECRET",
  ],
  CURLOPT_POSTFIELDS     => json_encode($payload),
]);
curl_exec($ch);
curl_close($ch);
```

- On **`greencounty.alokadevelopers.com`**, set `"project" => "Aloka Green County"`.
- On **`alokadevelopers.com`**, pass the selected project dropdown (`"Aloka Green County"` or `"Bhumika Panorama Enclave Phase I"`).

---

### B. Meta Lead Ads (Facebook & Instagram via n8n)

1. Open your n8n workspace (e.g., `https://n8n-bcko.srv1763383.hstgr.cloud`).
2. Create workflow **"Aloka CRM — Meta Lead Ads"**.
3. Node 1: **Facebook Lead Ads Trigger** → authenticate Meta Business account → select Page and Form (`ALL`).
4. Node 2: **HTTP Request** →
   - **Method:** `POST`
   - **URL:** `https://crm.alokadevelopers.com/api/webhooks/leads`
   - **Headers:** `Content-Type: application/json` and `x-webhook-secret: YOUR_CRM_WEBHOOK_SECRET`
   - **JSON Body:**
     ```json
     {
       "name": "{{$json.full_name || $json.name}}",
       "phone": "{{$json.phone_number}}",
       "email": "{{$json.email}}",
       "city": "{{$json.city}}",
       "source": "Meta Ads",
       "campaign_name": "{{$json.campaign_name || $json.adset_name}}",
       "notes": "Meta Lead Form: {{$json.form_name || $json.ad_name}}"
     }
     ```
5. Turn the workflow **Active**. Any campaign containing `bhumika` or `panorama` automatically maps to **Bhumika Panorama Enclave Phase I**; others default to **Aloka Green County**.

---

### C. Google Ads Lead Form Extensions (Direct Webhook)

`/api/webhooks/leads` natively unpacks Google Ads `user_column_data`, so no third-party middleware is required:

1. In Google Ads → **Campaigns → Assets → Lead Form**.
2. Expand **Lead delivery option → Webhook integration**.
3. **Webhook URL:**
   ```text
   https://crm.alokadevelopers.com/api/webhooks/leads?source=Google+Ads
   ```
4. **Key:** Paste your exact `CRM_WEBHOOK_SECRET` (sent automatically as `google_key`).
5. Click **Send test data** in Google Ads and check **Lead Sources → Recent Webhook Ingestion Log** in Aloka CRM.

---

### D. Property Portals (`Magicbricks`, `99acres`, `Housing.com`)

You can connect property portals in two ways:

1. **Portal Webhook Push (with Account Manager):**
   - Ask your portal support team to push CRM leads (JSON or `x-www-form-urlencoded`) to:
     - `https://crm.alokadevelopers.com/api/webhooks/leads?source=Magicbricks&secret=YOUR_CRM_WEBHOOK_SECRET`
     - `https://crm.alokadevelopers.com/api/webhooks/leads?source=99acres&secret=YOUR_CRM_WEBHOOK_SECRET`
     - `https://crm.alokadevelopers.com/api/webhooks/leads?source=Housing.com&secret=YOUR_CRM_WEBHOOK_SECRET`
2. **Instant Email-to-Webhook Workflow in n8n (Zero Portal Wait):**
   - Trigger: **Gmail / IMAP Trigger** watching your inquiry inbox for senders matching `magicbricks.com`, `99acres.com`, or `housing.com`.
   - Transform: n8n **Code** / **Information Extractor** node extracts Name, 10-digit Mobile, Email, and Project.
   - Destination: **HTTP Request** `POST https://crm.alokadevelopers.com/api/webhooks/leads` with `source` set to `"Magicbricks"`, `"99acres"`, or `"Housing.com"`.

---

### E. WhatsApp Business (`WATI`, `Interakt`, `AiSensy`, or Cloud API)

1. Configure an automation rule in your WhatsApp BSP on **"New Contact Created"** or **"First Inbound Inquiry"**.
2. Point the webhook to `https://crm.alokadevelopers.com/api/webhooks/leads` with header `x-webhook-secret`:
   ```json
   {
     "name": "{{contact.name}}",
     "phone": "{{contact.phone}}",
     "source": "WhatsApp",
     "project": "Aloka Green County",
     "notes": "Inbound WhatsApp message: {{message.text}}"
   }
   ```

---

## 4. Field Normalization Reference

The endpoint automatically maps common field aliases:

| Canonical Field | Accepted Input Keys |
| --- | --- |
| `name` (required) | `name`, `full_name`, `lead_name`, `customer_name`, Meta `field_data`, Google `FULL_NAME` |
| `phone` (required) | `phone`, `phone_number`, `mobile`, `contact_no`, Google `PHONE_NUMBER` |
| `email` | `email`, `email_id`, Google `EMAIL` |
| `city` | `city`, `location`, Google `CITY` |
| `source` | `source` body or `?source=` query param (normalized to `Meta Ads`, `Google Ads`, `Housing.com`, `Magicbricks`, `99acres`, `Website`, `WhatsApp`, `Referral`) |
| `project` | `project`, `campaign_name`, or `?project=` (`"bhumika"`/`"panorama"` → `Bhumika Panorama Enclave Phase I`, otherwise `Aloka Green County`) |
| `plotSize` | `plotSize`, `plot_size` (defaults to `30×40 (1200 sq.ft)`) |
| `notes` | `notes`, `message`, `comments` |
| `autoAssign` | `true` / `false` (optional override over the CRM Admin toggle) |

---

## 5. Troubleshooting HTTP Status Codes

| Status | Meaning & Fix |
| --- | --- |
| `201 Created` | New lead inserted and logged in `webhook_events` + `lead_activities`. |
| `200 Deduplicated` | Existing 10-digit phone matched; repeat inquiry added to the lead's activity log. |
| `400 Bad Request` | Missing `name` or `phone` in payload, or malformed JSON. |
| `401 Unauthorized` | `x-webhook-secret` / `?secret=` / `google_key` does not match `CRM_WEBHOOK_SECRET` in Vercel. |
| `503 Service Unavailable` | `SUPABASE_SERVICE_ROLE_KEY` is missing from Vercel Environment Variables. |
