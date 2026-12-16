import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_PROJECT_ROUTING_CONFIG,
  GENERAL_ENQUIRY_PROJECT,
  type PlotSizePref,
  type ProjectRoutingConfig,
  type ProjectRoutingMatchType,
  type ProjectRoutingRule,
} from "@/data/crm-data";

export interface ProjectCatalogEntry {
  id: string;
  name: string;
  shortCode?: string;
  routingKeywords: string[];
}

export interface ProjectResolutionSignals {
  explicitProject?: string;
  projectPreference?: string;
  plotSizeRaw?: string;
  campaignId?: string;
  campaignName?: string;
  adsetId?: string;
  adsetName?: string;
  adId?: string;
  adName?: string;
  formId?: string;
  formName?: string;
  adHeadline?: string;
  adBody?: string;
  notes?: string;
  city?: string;
  utmCampaign?: string;
  utmContent?: string;
  eventSourceUrl?: string;
  referrer?: string;
}

export interface ProjectResolutionResult {
  project: string;
  plotSize?: PlotSizePref;
  matchedBy: string;
}

const DEFAULT_PROJECT_CATALOG: ProjectCatalogEntry[] = [
  {
    id: "PRJ-101",
    name: "Aloka Green County",
    shortCode: "AGC",
    routingKeywords: [
      "agc",
      "green county",
      "greencounty",
      "aloka green",
      "arasanahalli",
      "malur",
      "strr",
      "nh-75",
      "3050",
      "36.6",
      "36.60l",
    ],
  },
  {
    id: "PRJ-102",
    name: "Bhumika Panorama Enclave Phase I",
    shortCode: "BP1",
    routingKeywords: [
      "bp1",
      "bhumikap1",
      "bhumika",
      "panorama",
      "41.98",
      "4198",
    ],
  },
];

const GENERIC_PLACEHOLDERS = new Set([
  "general",
  "general enquiry",
  "general inquiry",
  "unspecified",
  "not sure",
  "any",
  "all",
  "na",
  "n/a",
  "other",
  "none",
]);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesKeyword(text: string, rawKeyword: string): boolean {
  const kw = rawKeyword.trim().toLowerCase();
  if (!kw || !text) return false;
  const textLower = text.toLowerCase();

  // Short alphanumeric tokens (e.g. "agc", "bp1", "bp2") must match at token boundaries
  // so codes never match substrings of unrelated words.
  if (kw.length <= 5 && /^[a-z0-9]+$/i.test(kw)) {
    const boundaryRe = new RegExp(
      `(?:^|[^a-z0-9])${escapeRegex(kw)}(?:$|[^a-z0-9])`,
      "i",
    );
    return boundaryRe.test(textLower);
  }
  return textLower.includes(kw);
}

export function normalizePlotSizePreference(
  raw?: string | null,
): PlotSizePref | undefined {
  const text = (raw ?? "").trim().toLowerCase();
  if (!text) return undefined;
  if (text.includes("corner")) return "Corner Plot";
  if (/(30\s*[x×*]\s*40|1200)/.test(text)) return "30×40 (1200 sq.ft)";
  if (/(30\s*[x×*]\s*45|1350)/.test(text)) return "30×45 (1350 sq.ft)";
  if (/(30\s*[x×*]\s*50|1500)/.test(text)) return "30×50 (1500 sq.ft)";
  if (/(40\s*[x×*]\s*60|2400)/.test(text)) return "40×60 (2400 sq.ft)";
  if (/(50\s*[x×*]\s*80|4000)/.test(text)) return "50×80 (4000 sq.ft)";
  return undefined;
}

export function matchProjectInText(
  text: string,
  catalog: ProjectCatalogEntry[],
): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  // 1. Exact full project name match first
  for (const proj of catalog) {
    if (trimmed.toLowerCase().includes(proj.name.toLowerCase())) {
      return proj.name;
    }
  }

  // 2. Project short code (`AGC`, `BP1`, `BP2`)
  for (const proj of catalog) {
    if (proj.shortCode && matchesKeyword(trimmed, proj.shortCode)) {
      return proj.name;
    }
  }

  // 3. Configured project keywords / aliases
  for (const proj of catalog) {
    for (const kw of proj.routingKeywords) {
      if (matchesKeyword(trimmed, kw)) {
        return proj.name;
      }
    }
  }

  return null;
}

/**
 * Supports pipe-delimited campaign structure:
 * `Campaign Number | Project Name | Objective | Location | Date Started`
 * Checks segment [1] first, then falls back across all pipe segments.
 */
function matchStructuredCampaignText(
  rawText: string | undefined,
  catalog: ProjectCatalogEntry[],
): string | null {
  const clean = (rawText ?? "").trim();
  if (!clean) return null;

  if (clean.includes("|")) {
    const parts = clean
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      const segment2Match = matchProjectInText(parts[1], catalog);
      if (segment2Match) return segment2Match;
    }
    for (const part of parts) {
      const partMatch = matchProjectInText(part, catalog);
      if (partMatch) return partMatch;
    }
  }

  return matchProjectInText(clean, catalog);
}

function normalizeUrlDomainTarget(rawUrl?: string): string {
  const trimmed = (rawUrl ?? "").trim();
  if (!trimmed) return "";
  try {
    const u = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    return `${u.hostname}${u.pathname}`.toLowerCase();
  } catch {
    return trimmed.toLowerCase();
  }
}

function matchRoutingRule(
  signals: ProjectResolutionSignals,
  rules: ProjectRoutingRule[],
): ProjectRoutingRule | null {
  if (!rules || rules.length === 0) return null;

  const order: ProjectRoutingMatchType[] = [
    "ad_id",
    "adset_id",
    "campaign_id",
    "form_id",
    "url_domain",
    "keyword",
  ];

  const domainText = [
    normalizeUrlDomainTarget(signals.eventSourceUrl),
    normalizeUrlDomainTarget(signals.referrer),
  ]
    .filter(Boolean)
    .join(" ");

  const allText = [
    signals.explicitProject,
    signals.projectPreference,
    signals.campaignName,
    signals.adsetName,
    signals.adName,
    signals.formName,
    signals.adHeadline,
    signals.adBody,
    signals.utmCampaign,
    signals.utmContent,
    signals.notes,
  ]
    .filter(Boolean)
    .join(" ");

  for (const type of order) {
    for (const rule of rules) {
      if (rule.matchType !== type) continue;
      const target = rule.matchValue.trim();
      if (!target || !rule.project.trim()) continue;

      if (type === "ad_id" && signals.adId?.trim() === target) return rule;
      if (type === "adset_id" && signals.adsetId?.trim() === target) return rule;
      if (type === "campaign_id" && signals.campaignId?.trim() === target) return rule;
      if (type === "form_id" && signals.formId?.trim() === target) return rule;
      if (
        type === "url_domain" &&
        domainText &&
        domainText.includes(target.toLowerCase().replace(/^https?:\/\//, ""))
      ) {
        return rule;
      }
      if (type === "keyword" && allText && matchesKeyword(allText, target)) {
        return rule;
      }
    }
  }

  return null;
}

export function resolveProjectWithCatalog(
  signals: ProjectResolutionSignals,
  catalog: ProjectCatalogEntry[],
  routingConfig: ProjectRoutingConfig = DEFAULT_PROJECT_ROUTING_CONFIG,
): ProjectResolutionResult {
  const effectiveCatalog =
    catalog.length > 0 ? catalog : DEFAULT_PROJECT_CATALOG;
  const explicitPlot = normalizePlotSizePreference(signals.plotSizeRaw);

  // Tier 1: Explicit preference (Instant Form project answer, website dropdown, ?project= query)
  const explicitCandidates = [
    signals.projectPreference,
    signals.explicitProject,
  ]
    .map((v) => (v ?? "").trim())
    .filter(Boolean);

  for (const candidate of explicitCandidates) {
    if (GENERIC_PLACEHOLDERS.has(candidate.toLowerCase())) {
      return {
        project: GENERAL_ENQUIRY_PROJECT,
        plotSize: explicitPlot,
        matchedBy: "explicit_general_enquiry",
      };
    }
    const matched = matchProjectInText(candidate, effectiveCatalog);
    if (matched) {
      return {
        project: matched,
        plotSize: explicitPlot,
        matchedBy: "explicit_preference",
      };
    }
  }

  // Tier 2: Structured pipe-delimited Campaign / Ad Set / Ad names (e.g., `C42 | AGC | ...` or `C41 | BP1 | ...`)
  const structuredCandidates = [
    signals.adName,
    signals.adsetName,
    signals.campaignName,
    signals.formName,
  ];
  for (const field of structuredCandidates) {
    const matched = matchStructuredCampaignText(field, effectiveCatalog);
    if (matched) {
      return {
        project: matched,
        plotSize: explicitPlot,
        matchedBy: "campaign_short_code",
      };
    }
  }

  // Tier 3: Exact Meta/Google ID, URL Domain & Custom Rule Matching
  const validProjectNames = new Set(
    effectiveCatalog.map((p) => p.name.toLowerCase()),
  );
  const matchedRule = matchRoutingRule(signals, routingConfig.rules);
  if (
    matchedRule &&
    (validProjectNames.has(matchedRule.project.trim().toLowerCase()) ||
      matchedRule.project.trim() === GENERAL_ENQUIRY_PROJECT)
  ) {
    return {
      project: matchedRule.project,
      plotSize: explicitPlot ?? matchedRule.plotSize,
      matchedBy: `rule:${matchedRule.matchType}`,
    };
  }

  // Tier 4: Explicit text + Ad copy + Inquiry message / portal text + URL + UTM scan
  const secondaryText = [
    signals.explicitProject,
    signals.projectPreference,
    signals.adHeadline,
    signals.adBody,
    signals.utmCampaign,
    signals.utmContent,
    signals.eventSourceUrl,
    signals.referrer,
    signals.notes,
    signals.city,
  ]
    .filter(Boolean)
    .join(" ");

  const secondaryMatch = matchProjectInText(secondaryText, effectiveCatalog);
  if (secondaryMatch) {
    return {
      project: secondaryMatch,
      plotSize: explicitPlot,
      matchedBy: "message_or_ad_copy_keyword",
    };
  }

  // Tier 5: Configurable Fallback (`General Enquiry` by default)
  const fallback =
    routingConfig.fallbackMode === "default_project" &&
    routingConfig.fallbackProject?.trim()
      ? routingConfig.fallbackProject.trim()
      : GENERAL_ENQUIRY_PROJECT;

  return {
    project: fallback,
    plotSize: explicitPlot,
    matchedBy: "fallback",
  };
}

export async function readProjectRoutingCatalogAndConfig(
  supabase: SupabaseClient | null,
): Promise<{
  catalog: ProjectCatalogEntry[];
  routingConfig: ProjectRoutingConfig;
}> {
  if (!supabase) {
    return {
      catalog: DEFAULT_PROJECT_CATALOG,
      routingConfig: DEFAULT_PROJECT_ROUTING_CONFIG,
    };
  }

  const [{ data: projectRows }, { data: settingRow }] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name, short_code, routing_keywords")
      .order("id", { ascending: true }),
    supabase
      .from("crm_settings")
      .select("value")
      .eq("key", "project_routing")
      .maybeSingle(),
  ]);

  const catalog: ProjectCatalogEntry[] = (projectRows ?? []).map((row) => {
    const r = row as {
      id: string;
      name: string;
      short_code?: string | null;
      routing_keywords?: string[] | null;
    };
    const fallbackDef = DEFAULT_PROJECT_CATALOG.find(
      (d) => d.id === r.id || d.name.toLowerCase() === r.name.toLowerCase(),
    );
    const mergedKeywords = Array.from(
      new Set([
        ...(r.routing_keywords ?? []),
        ...(fallbackDef?.routingKeywords ?? []),
      ]),
    );
    return {
      id: r.id,
      name: r.name,
      shortCode: r.short_code?.trim() || fallbackDef?.shortCode,
      routingKeywords: mergedKeywords,
    };
  });

  const rawCfg = settingRow?.value as Partial<ProjectRoutingConfig> | null;
  const routingConfig: ProjectRoutingConfig = {
    fallbackMode:
      rawCfg?.fallbackMode === "default_project"
        ? "default_project"
        : "general_enquiry",
    fallbackProject:
      rawCfg?.fallbackProject?.trim() ||
      DEFAULT_PROJECT_ROUTING_CONFIG.fallbackProject,
    rules: Array.isArray(rawCfg?.rules)
      ? rawCfg.rules
      : DEFAULT_PROJECT_ROUTING_CONFIG.rules,
  };

  return {
    catalog: catalog.length > 0 ? catalog : DEFAULT_PROJECT_CATALOG,
    routingConfig,
  };
}
