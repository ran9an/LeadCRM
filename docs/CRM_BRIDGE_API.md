# Aloka CRM Bridge API — Marketing Funnel

Read-only endpoint exposing aggregated lead funnel metrics for external reporting tools, with **date-wise** and **campaign-wise** filtering and **zero PII** (no names, phone numbers, emails, addresses, or notes).

## Environment Variables

### 1. Aloka CRM Server (`crm.alokadevelopers.com` & local `.env.local`)
```env
CRM_BRIDGE_API_KEY=<generate-a-long-random-secret>
```

Generate a cryptographically secure key:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 2. Reporting Tool Environment
```env
CRM_BRIDGE_API_URL=https://crm.alokadevelopers.com/api/bridge/marketing-funnel
CRM_BRIDGE_API_KEY=<same-secret-configured-on-crm-server>
```

## Endpoint

```
GET /api/bridge/marketing-funnel
```

### Authentication (any one header)
- `Authorization: Bearer <CRM_BRIDGE_API_KEY>`
- `x-api-key: <CRM_BRIDGE_API_KEY>`
- `x-bridge-api-key: <CRM_BRIDGE_API_KEY>`

Requests fail closed with `503` if `CRM_BRIDGE_API_KEY` is not configured on the server, and `401` if the header is missing or invalid.

### Query Parameters (all optional)
| Parameter | Aliases | Description |
| --- | --- | --- |
| `from` | `startDate`, `dateFrom` | Inclusive start date (`YYYY-MM-DD` in `Asia/Kolkata`, or ISO-8601) |
| `to` | `endDate`, `dateTo` | Inclusive end date (`YYYY-MM-DD` in `Asia/Kolkata`, or ISO-8601) |
| `dateField` | — | `created` (default, uses lead `created_at`) or `visit` (uses `site_visit.date`) |
| `campaignId` | `campaign_id` | Exact Meta/ad campaign ID |
| `campaignName` | `campaign_name`, `campaign` | Case-insensitive substring match on campaign name |
| `adsetId` | `adset_id` | Exact ad set ID |
| `adId` | `ad_id` | Exact ad ID |
| `formId` | `form_id` | Exact lead form ID |
| `source` | — | Exact source match (case-insensitive), e.g. `Meta Ads`, `Google Ads`, `Website`, `WhatsApp`, `Social Media` |
| `project` | — | Exact project match (case-insensitive), e.g. `Aloka Green County` |

### Funnel Metric Definitions (Cumulative Cohort)
- `newLeads` — total matching leads created in the window (including ones later marked `Not Interested`).
- `qualifiedLeads` — leads in stage `Qualified`, `Visit Scheduled`, `Visit Done`, or `Booked`, or `qualification === "Hot"`.
- `visitsScheduled` — leads in stage `Visit Scheduled`, `Visit Done`, or `Booked`, or `site_visit.status` in `Scheduled`, `Rescheduled`, or `Completed`.
- `visitsCompleted` — leads in stage `Visit Done` or `Booked`, or `site_visit.status === "Completed"`.
- `bookings` — leads in stage `Booked`.

### Example Request
```bash
curl -H "Authorization: Bearer $CRM_BRIDGE_API_KEY" \
  "https://crm.alokadevelopers.com/api/bridge/marketing-funnel?from=2026-12-01&to=2026-12-31&source=Meta%20Ads"
```

### Example Response
```json
{
  "newLeads": 124,
  "qualifiedLeads": 42,
  "visitsScheduled": 19,
  "visitsCompleted": 11,
  "bookings": 4,
  "totalLeads": 124,
  "notInterested": 18,
  "stageCounts": {
    "New": 35,
    "Contacted": 29,
    "Qualified": 23,
    "Visit Scheduled": 8,
    "Visit Done": 7,
    "Booked": 4,
    "Not Interested": 18
  },
  "filters": {
    "from": "2026-12-01",
    "to": "2026-12-31",
    "dateField": "created",
    "timezone": "Asia/Kolkata",
    "campaignId": null,
    "campaignName": null,
    "adsetId": null,
    "adId": null,
    "formId": null,
    "source": "Meta Ads",
    "project": null
  },
  "byCampaign": [
    {
      "campaignId": "120249870111410543",
      "campaignName": "C32 | Leads | Instant Form | Bangalore | Nov 06",
      "source": "Meta Ads",
      "project": "Aloka Green County",
      "newLeads": 58,
      "qualifiedLeads": 21,
      "visitsScheduled": 10,
      "visitsCompleted": 6,
      "bookings": 2
    }
  ],
  "bySource": [
    {
      "source": "Meta Ads",
      "newLeads": 124,
      "qualifiedLeads": 42,
      "visitsScheduled": 19,
      "visitsCompleted": 11,
      "bookings": 4
    }
  ],
  "byDate": [
    {
      "date": "2026-12-31",
      "newLeads": 12,
      "qualifiedLeads": 4,
      "visitsScheduled": 2,
      "visitsCompleted": 1,
      "bookings": 0
    }
  ],
  "generatedAt": "2026-12-31T10:15:00.000Z"
}
```
