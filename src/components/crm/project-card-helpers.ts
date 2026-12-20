import type { ComponentType } from "react";
import {
  RiBuildingLine,
  RiCompass3Line,
  RiMapPinLine,
  RiStore2Line,
} from "@remixicon/react";

type IconComponent = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

const IN_NUMBER = new Intl.NumberFormat("en-IN");

const KNOWN_ACRONYMS = new Set([
  "UGD",
  "LED",
  "CCTV",
  "EV",
  "STP",
  "WTP",
  "RERA",
  "ORERA",
  "DTCP",
  "MPA",
  "BMRDA",
  "BDA",
  "BBMP",
  "DC",
  "NOC",
  "RO",
  "AC",
  "DG",
  "WIFI",
  "WI-FI",
  "UPS",
  "GPS",
  "USB",
  "ATM",
  "IT",
  "SEZ",
  "NH",
  "SH",
  "STRR",
]);

const SAFE_DATA_IMAGE_PREFIXES = [
  "data:image/png;",
  "data:image/jpeg;",
  "data:image/jpg;",
  "data:image/webp;",
  "data:image/gif;",
];

const SAFE_DATA_DOC_PREFIXES = [
  "data:application/pdf;",
  ...SAFE_DATA_IMAGE_PREFIXES,
];

/** Formats an integer count using Indian grouping (e.g., 4214 -> "4,214"). */
export function formatIndianNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return IN_NUMBER.format(safe);
}

/** Formats lead count pill text ("1 lead" vs "4,214 leads"). */
export function formatLeadCount(count: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  return `${formatIndianNumber(safe)} ${safe === 1 ? "lead" : "leads"}`;
}

/**
 * Extracts a positive numeric rate per sq.ft from stored strings like
 * "₹3050 / sq.ft", "Rs. 3,499", or "3050". Rejects negative numbers,
 * non-sq.ft units (sq.yd, acre, lakhs), and arbitrary labels like "Phase 2".
 */
export function parseBaseRate(raw: string | undefined | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Reject negative values and non-sq.ft unit rates
  if (/(^|[^\d])-\s*\d/.test(trimmed)) return null;
  if (/\b(sq\.?\s*yd|sq\.?\s*m|acre|acres|hectare|lakhs?|cr|crore)\b/i.test(trimmed)) {
    return null;
  }

  const normalized = trimmed.replace(/,/g, "");
  const isPureNumber = /^\d+(?:\.\d+)?$/.test(normalized);
  const hasCurrencyOrSqFt = /(₹|rs\.?|inr|\/\s*(?:sq\.?\s*ft|sqft|sft)|\b(?:sq\.?\s*ft|sqft|sft)\b)/i.test(normalized);

  if (!isPureNumber && !hasCurrencyOrSqFt) return null;

  // Reject lone currency amounts in L/Cr shorthand (e.g., "₹35 L")
  if (/(₹|rs\.?|inr)\s*\d+(?:\.\d+)?\s*(l|k|cr)\b/i.test(normalized)) {
    return null;
  }

  const match = normalized.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)/i);
  if (!match) return null;

  const parsed = Number.parseFloat(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

/** Formats an indicative total price (area * baseRate) in lakhs or crores. */
export function formatIndicativePrice(areaSqFt: number, baseRate: number): string {
  const total = areaSqFt * baseRate;
  const lakhs = total / 100_000;
  // Switch at the rounded boundary so 99.99 L formats as ₹1.00 Cr instead of ₹100.0 L
  if (Math.round(lakhs * 10) >= 1000) {
    return `₹${(lakhs / 100).toFixed(2)} Cr`;
  }
  return `₹${lakhs.toFixed(1)} L`;
}

export interface ParsedPlotSize {
  dimension: string;
  areaSqFt: number;
  areaLabel: string;
}

/**
 * Splits stored plot size strings into structured dimension tiles
 * (e.g., "30×40 (1200 sq.ft)" or "30x40 - 1,200 sqft") and extra tags
 * (e.g., "Corner Plot").
 */
export function splitPlotSizes(plotSizes: string[]): {
  sizes: ParsedPlotSize[];
  tags: string[];
} {
  const sizes: ParsedPlotSize[] = [];
  const tags: string[] = [];

  for (const raw of plotSizes) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    // Match "30×40 (1,200 sq.ft)" or "30x40 - 1,200 sqft"
    const areaMatch = trimmed.match(
      /^(.+?)\s*(?:\(\s*([\d,]+)\s*(?:sq\.?\s*ft|sqft|sft)\.?\s*\)|[-–—]\s*([\d,]+)\s*(?:sq\.?\s*ft|sqft|sft)\.?)$/i,
    );
    if (areaMatch) {
      const dimension = areaMatch[1].trim().replace(/(\d\s*)[xX](\s*\d)/g, "$1×$2");
      const areaRaw = areaMatch[2] ?? areaMatch[3] ?? "";
      const areaSqFt = Number.parseInt(areaRaw.replace(/,/g, ""), 10);
      if (Number.isFinite(areaSqFt) && areaSqFt > 0) {
        sizes.push({
          dimension,
          areaSqFt,
          areaLabel: `${formatIndianNumber(areaSqFt)} sq.ft`,
        });
        continue;
      }
    }

    // Match bare dimensions like "30×40" or "30x50" and compute area
    const dimMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*[x×X]\s*(\d+(?:\.\d+)?)$/);
    if (dimMatch) {
      const w = Number.parseFloat(dimMatch[1]);
      const h = Number.parseFloat(dimMatch[2]);
      const areaSqFt = Math.round(w * h);
      if (Number.isFinite(areaSqFt) && areaSqFt > 0) {
        sizes.push({
          dimension: `${dimMatch[1]}×${dimMatch[2]}`,
          areaSqFt,
          areaLabel: `${formatIndianNumber(areaSqFt)} sq.ft`,
        });
        continue;
      }
    }

    tags.push(trimmed);
  }

  return { sizes, tags };
}

/** Splits RERA / approval text into a primary label, wrapped detail line, and verification flag. */
export function parseReraInfo(reraNumber: string | undefined | null): {
  primary: string;
  detail: string | null;
  isVerified: boolean;
} {
  const raw = (reraNumber ?? "").trim();
  if (!raw) return { primary: "Pending", detail: null, isVerified: false };

  const parts = raw
    .split(/\s*[·•|]\s*/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return { primary: "Pending", detail: null, isVerified: false };
  }

  const isPending = /\bpending\b|\btbd\b|\bapplied\b|\bnot\s+available\b/i.test(raw);

  if (parts.length === 1) {
    return { primary: parts[0], detail: null, isVerified: !isPending };
  }

  return {
    primary: parts[0],
    detail: parts.slice(1).join(" · "),
    isVerified: !isPending,
  };
}

export interface ParsedNearbyLocation {
  name: string;
  distance: string | null;
  icon: IconComponent;
}

function pickLocationIcon(name: string): IconComponent {
  const lower = name.toLowerCase();
  if (/\b(highway|road|roads|strr|nh[\s-]?\d+|expressway|exit|ring|corridor|bypass)\b/.test(lower)) {
    return RiCompass3Line;
  }
  if (/\b(town|market|mall|shop|shopping|school|college|hospital|bazaar|city)\b/.test(lower)) {
    return RiStore2Line;
  }
  if (/\b(tech|park|parks|transit|hub|metro|airport|station|rail|railway|it|office|sez)\b/.test(lower)) {
    return RiBuildingLine;
  }
  return RiMapPinLine;
}

const DISTANCE_TOKEN_RE = /\d+(?:\.\d+)?\s*(?:km|kms|m|mi|miles?|min|mins|minute|minutes|hr|hrs|hour|hours)\b/i;

/** Splits "STRR / NH-648 (2 km)" into name, distance, and category icon. */
export function parseNearbyLocation(raw: string): ParsedNearbyLocation {
  const trimmed = raw.trim();
  const parenMatch = trimmed.match(/^(.+?)\s*\(([^()]+)\)\s*$/);
  const candidateDist = parenMatch ? parenMatch[2].trim() : "";

  if (parenMatch && DISTANCE_TOKEN_RE.test(candidateDist)) {
    const name = parenMatch[1].trim();
    return {
      name,
      distance: candidateDist,
      icon: pickLocationIcon(name),
    };
  }

  return {
    name: trimmed,
    distance: null,
    icon: pickLocationIcon(trimmed),
  };
}

function formatCaseToken(token: string, isFirstWord: boolean): string {
  const leadMatch = token.match(/^[([{"']*/);
  const trailMatch = token.match(/[)\]}"',.:;!?]*$/);
  const lead = leadMatch ? leadMatch[0] : "";
  const trail = trailMatch ? trailMatch[0] : "";
  const core = token.slice(lead.length, token.length - trail.length);

  if (!core) return token;

  // Preserve numeric/measurement tokens ("9m", "24/7", "1200")
  if (/^\d+(?:[a-zA-Z]+|\/\d+)$/.test(core)) {
    return token;
  }

  const upper = core.toUpperCase();
  if (KNOWN_ACRONYMS.has(upper)) {
    return `${lead}${upper === "WI-FI" ? "Wi-Fi" : upper}${trail}`;
  }

  // Handle hyphenated/slashed compounds like "EV-Ready" or "Wi-Fi"
  if (core.includes("-")) {
    const parts = core.split("-").map((part, idx) =>
      formatCaseToken(part, isFirstWord && idx === 0),
    );
    return `${lead}${parts.join("-")}${trail}`;
  }

  const lowered = core.toLowerCase();
  const formatted = isFirstWord
    ? lowered.replace(/[a-z]/i, (ch) => ch.toUpperCase())
    : lowered;

  return `${lead}${formatted}${trail}`;
}

/**
 * Display-only sentence casing that preserves known acronyms (UGD, LED, CCTV,
 * EV, 24/7) and measurement tokens (9m). Never mutates stored data.
 */
export function toDisplaySentenceCase(label: string): string {
  const trimmed = label.trim();
  if (!trimmed) return "";

  return trimmed
    .split(/\s+/)
    .map((word, index) => formatCaseToken(word, index === 0))
    .join(" ");
}

/** Returns true when a URL parses strictly as http:// or https:// with a hostname. */
export function isSafeHttpUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname.length > 0
    );
  } catch {
    return false;
  }
}

/** Returns true for allowlisted base64/data URIs (PDF or raster images only; no HTML/SVG). */
export function isSafeDataUrl(
  url: string | undefined | null,
  kind: "image" | "document" = "document",
): boolean {
  if (!url) return false;
  const lower = url.trim().toLowerCase();
  const allowlist = kind === "image" ? SAFE_DATA_IMAGE_PREFIXES : SAFE_DATA_DOC_PREFIXES;
  return allowlist.some((prefix) => lower.startsWith(prefix));
}

/** Returns true when a URL safely points to a raster image (allowlisted data URI or http/https image path). */
export function isImageAssetUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (isSafeDataUrl(trimmed, "image")) return true;
  if (!isSafeHttpUrl(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return /\.(png|jpe?g|webp|gif)$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

/**
 * Splits a comma-separated input string while ignoring commas inside
 * parentheses (e.g., "30×40 (1,200 sq.ft), 40×60 (2,400 sq.ft)"). Deduplicates
 * entries case-insensitively while preserving original order.
 */
export function splitPreservingParens(raw: string): string[] {
  const parts = raw
    .split(/,(?![^()]*\))/)
    .map((s) => s.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of parts) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(part);
    }
  }
  return unique;
}
