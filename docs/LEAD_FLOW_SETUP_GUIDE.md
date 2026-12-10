# Aloka CRM — Native Lead Source Integrations Guide (Zero Third-Party Tools)

Every lead source connects **directly** to **Aloka CRM (`https://crm.alokadevelopers.com`)** without n8n, Zapier, Make, or paid middleware. All endpoints share built-in 10-digit phone deduplication, campaign/project normalization, and Admin-controlled routing (**Unassigned Queue** by default, toggleable to **Round-Robin Auto-Assign** inside `#sources`).

---

## Step 0: Server Readiness (One-Time Hosting Environment Setup)

Before any live webhook can insert rows into Supabase, ensure these environment variables exist on `crm.alokadevelopers.com` (**Hostinger Node.js App → Environment Variables** or hosting dashboard):

| Variable | Required | Where to Get It |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | `https://eqnbdhnoeqtibxjlrlhk.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | **Yes (Server only)** | Supabase → Project Settings → API (`service_role` key) |
| `CRM_WEBHOOK_SECRET` | **Recommended** | Any strong random secret string (e.g., `aloka_wh_2026_...`) |

Check readiness anytime:
```bash
curl https://crm.alokadevelopers.com/api/webhooks/leads
```
Expected when ready: `"ok": true, "serviceRoleConfigured": true, "secretRequired": true`.

---

## Integration 1: Website Forms (`alokadevelopers.com` & `greencounty.alokadevelopers.com`)

**Dedicated Endpoint:** `https://crm.alokadevelopers.com/api/webhooks/website`

### A. WordPress Form Plugins (Fluent Forms, WPForms, Gravity Forms, Elementor Pro)
1. Open your form's **Settings → Webhooks** (or Actions After Submit → Webhook in Elementor Pro).
2. Set Method = **`POST`**, Format = **`JSON`** (form-encoded is also supported).
3. Set Webhook URL = `https://crm.alokadevelopers.com/api/webhooks/website?project=Aloka+Green+County` (for Green County) or `https://crm.alokadevelopers.com/api/webhooks/website` (when `project` is a form field).
4. Add header `x-webhook-secret: YOUR_CRM_WEBHOOK_SECRET` (or append `&secret=YOUR_CRM_WEBHOOK_SECRET` if the plugin doesn't support custom headers).
5. Map fields: `name`, `phone`, `email`, `city`, `project`, `message`.

### B. Custom PHP Form (`index.php`)
```php
<?php
$payload = [
  "name"         => trim($_POST["name"] ?? ""),
  "phone"        => trim($_POST["phone"] ?? ""),
  "email"        => trim($_POST["email"] ?? ""),
  "city"         => trim($_POST["city"] ?? ""),
  "project"      => $_POST["project"] ?? "Aloka Green County",
  "notes"        => trim($_POST["message"] ?? "Website enquiry"),
  "utm_source"   => $_POST["utm_source"] ?? "",
  "utm_campaign" => $_POST["utm_campaign"] ?? "",
  "gclid"        => $_POST["gclid"] ?? "",
];

$ch = curl_init("https://crm.alokadevelopers.com/api/webhooks/website");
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

### C. Optional Google Ads / UTM Capture Snippet (`<head>`)
Paste inside `<head>` on landing pages and add hidden form fields named `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, and `gclid` (available to copy in `#sources → Website Forms`).

---

## Integration 2: Property Portals (`Magicbricks`, `99acres`, `Housing.com`)

| Portal | Native CRM Endpoint |
| --- | --- |
| **Magicbricks** | `https://crm.alokadevelopers.com/api/webhooks/magicbricks?secret=YOUR_CRM_WEBHOOK_SECRET` |
| **99acres** | `https://crm.alokadevelopers.com/api/webhooks/99acres?secret=YOUR_CRM_WEBHOOK_SECRET` |
| **Housing.com** | `https://crm.alokadevelopers.com/api/webhooks/housing?secret=YOUR_CRM_WEBHOOK_SECRET` |

### Magicbricks Setup
1. Log in to **Magicbricks CRM** → **Settings → Lead Distribution**.
2. Click **Add a CRM integration**.
3. Paste `https://crm.alokadevelopers.com/api/webhooks/magicbricks?secret=YOUR_CRM_WEBHOOK_SECRET`.
4. Set Format = **`JSON`** and click **Save**. *(If CRM integration isn't visible in your Magicbricks account, ask your Magicbricks relationship manager to enable Lead Distribution CRM Push for JSON webhooks.)*

### 99acres & Housing.com Setup
Provide the portal-specific URL above (`POST` JSON or form-encoded/GET callback) to your 99acres / Housing.com account manager or CRM distribution settings panel.

---

## Integration 3: Meta Lead Ads (Direct Facebook & Instagram — Zero Zapier)

**Native Callback URL:** `https://crm.alokadevelopers.com/api/webhooks/meta`

1. **Create a Parallel Meta Business App (`developers.facebook.com`):** Create a dedicated CRM Business App inside your Business Manager (keeping any existing n8n Meta App untouched). Add the **Webhooks** product (`Page` object, subscribe to `leadgen` field) with Callback URL `https://crm.alokadevelopers.com/api/webhooks/meta` and your Verify Token.
2. **Add App to Business Manager:** In **Meta Business Suite → Settings → Apps → Add → Connect an App ID**, connect your Meta App ID.
3. **Grant Leads & Ads Access:** In **Meta Business Suite → Settings → Leads Access**, confirm your Meta App has permission to read leads and campaign metadata for your Facebook Page (`leads_retrieval`, `pages_manage_metadata`, `ads_read`).
4. **Save Tokens in Aloka CRM (`#sources → Meta Lead Ads`):** Paste your **App ID**, **App Secret**, **Verify Token**, **Page Name / ID**, and long-lived **Page Access Token** and click **Save**.
5. **Verify Live:** Open Meta's **Lead Ads Testing Tool**, submit a test lead on your Page form, and confirm it appears in Aloka CRM `#leads` tagged `Meta Ads` with `campaign_id`, `campaign_name`, `adset_id`, `ad_id`, `form_id`, and `placement` within seconds.

---

## Integration 4: Google Ads Lead Form Extensions (Direct Webhook)

1. In **Google Ads → Campaigns → Assets → Lead Form → Lead delivery option → Webhook integration**.
2. **Webhook URL:** `https://crm.alokadevelopers.com/api/webhooks/google-ads`
3. **Key:** Paste your exact `CRM_WEBHOOK_SECRET`.
4. Click **Send test data** and verify the lead lands tagged `Google Ads`.

---

## Integration 5: Self-Hosted OpenWA (Click-to-WhatsApp Ads) & WhatsApp Cloud API

1. **OpenWA Gateway (CTWA Attribution):**
   - Configure your OpenWA server webhook (or `onMessage` forwarder) to POST inbound messages to:
     `https://crm.alokadevelopers.com/api/webhooks/whatsapp`
   - Pass header `x-webhook-secret: <CRM_WEBHOOK_SECRET>` (or append `?secret=<CRM_WEBHOOK_SECRET>`).
   - Outgoing/group/status events are automatically ignored. When `ctwaContext.sourceId` (Meta `ad_id`) is present, Aloka CRM calls Meta Graph API (`ads_read`) to resolve `campaign_id`, `campaign_name`, `adset_id`, `adset_name`, and `ad_name`, tagging the lead **`Meta Ads`** (`Meta CTWA (WhatsApp)`).
2. **WhatsApp Cloud API (Optional Direct Meta App):**
   - In your Meta Developer App → **WhatsApp → Configuration → Webhook**:
     - **Callback URL:** `https://crm.alokadevelopers.com/api/webhooks/whatsapp`
     - **Verify Token:** Matches your `META_VERIFY_TOKEN` / `CRM_WEBHOOK_SECRET`
     - Subscribe to **`messages`**.
3. Organic inbound messages without ad referral create or update leads tagged **`WhatsApp`** (`Direct WhatsApp`).
