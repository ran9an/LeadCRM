"use client";

import { useId } from "react";
import { Chip, type ChipColor } from "@/components/base/badges/chip";
import { SOURCE_CONFIG, type LeadSource } from "@/data/crm-data";
import { cx } from "@/utils/cx";

export type SourceLogoSize = "xs" | "sm" | "md" | "lg";

const SIZE_CLASSES: Record<SourceLogoSize, string> = {
  xs: "size-3.5",
  sm: "size-4",
  md: "size-5",
  lg: "size-6",
};

/** Normalizes source strings (including webhook logs) to canonical LeadSource when known. */
export function resolveCanonicalSource(source: string): LeadSource | null {
  const lower = source.trim().toLowerCase();
  if (!lower) return null;
  if (lower.includes("meta") || lower.includes("facebook") || lower.includes("instagram") || lower === "ctwa") {
    return "Meta Ads";
  }
  if (lower.includes("google")) return "Google Ads";
  if (lower.includes("housing")) return "Housing.com";
  if (lower.includes("magicbrick")) return "Magicbricks";
  if (lower.includes("99acres") || lower.includes("99 acres")) return "99acres";
  if (lower.includes("whatsapp") || lower === "openwa") return "WhatsApp";
  if (lower.includes("social") || lower.includes("youtube") || lower.includes("linkedin") || lower.includes("twitter")) {
    return "Social Media";
  }
  if (lower.includes("referral") || lower.includes("broker") || lower.includes("walk")) return "Referral";
  if (lower.includes("website") || lower.includes("web") || lower.includes("alokadevelopers")) return "Website";
  return null;
}

export function getSourceChipColor(source: string): ChipColor {
  const canonical = resolveCanonicalSource(source);
  return canonical ? SOURCE_CONFIG[canonical] : "neutral";
}

export function SourceLogo({
  source,
  size = "sm",
  className,
}: {
  source: LeadSource | string;
  size?: SourceLogoSize;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const canonical = resolveCanonicalSource(source);
  const svgClass = cx("shrink-0", SIZE_CLASSES[size], className);

  switch (canonical) {
    case "Meta Ads": {
      const gradId = `meta-grad-${uid}`;
      return (
        <svg viewBox="0 0 24 24" className={svgClass} aria-hidden="true" fill="none">
          <defs>
            <linearGradient id={gradId} x1="2" y1="12" x2="22" y2="12" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0064E0" />
              <stop offset="50%" stopColor="#0082FB" />
              <stop offset="100%" stopColor="#0064E0" />
            </linearGradient>
          </defs>
          <path
            d="M12 11.9C9.7 7.6 7.8 6 5.9 6 3.4 6 2 8.7 2 12.1 2 15.6 3.5 18 5.9 18c2.2 0 4.1-2.2 6.1-6.1 2-3.9 3.9-6 6.1-6C20.5 5.9 22 8.5 22 12c0 3.4-1.4 6-3.9 6-1.9 0-3.8-1.6-6.1-6.1Z"
            stroke={`url(#${gradId})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M10.45 9.25c.52.8 1.04 1.72 1.55 2.65.5.94 1.02 1.85 1.55 2.65"
            stroke="#0052B4"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
        </svg>
      );
    }

    case "WhatsApp":
      return (
        <svg viewBox="0 0 24 24" className={svgClass} aria-hidden="true" fill="none">
          <path
            d="M12 2.25a9.6 9.6 0 0 0-8.26 14.47L2.5 21.35l4.78-1.25A9.6 9.6 0 1 0 12 2.25Z"
            fill="#25D366"
          />
          <path
            d="M15.86 14.12c-.2-.1-1.2-.59-1.39-.66-.19-.07-.32-.1-.46.1-.14.2-.52.66-.64.8-.12.14-.24.16-.44.06-.2-.1-.86-.32-1.63-1.01-.6-.54-1.01-1.2-1.13-1.4-.12-.2-.01-.31.09-.41.09-.09.2-.24.31-.36.1-.12.14-.2.2-.34.07-.14.03-.26-.02-.36-.05-.1-.46-1.1-.63-1.51-.16-.4-.33-.34-.46-.35h-.39c-.14 0-.36.05-.54.26-.19.2-.71.7-.71 1.7 0 1.01.73 1.98.83 2.12.1.14 1.44 2.2 3.49 3.09.49.21.87.34 1.16.43.49.16.93.13 1.28.08.39-.06 1.2-.49 1.37-.96.17-.48.17-.88.12-.97-.05-.08-.19-.14-.39-.24Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "Google Ads":
      return (
        <svg viewBox="0 0 24 24" className={svgClass} aria-hidden="true" fill="none">
          <path
            d="M6.2 16.8L12 6.2"
            stroke="#FBBC04"
            strokeWidth="4.3"
            strokeLinecap="round"
          />
          <path
            d="M12 6.2L17.8 16.8"
            stroke="#4285F4"
            strokeWidth="4.3"
            strokeLinecap="round"
          />
          <circle cx="6.2" cy="16.8" r="2.65" fill="#34A853" />
        </svg>
      );

    case "Housing.com":
      return (
        <svg viewBox="0 0 24 24" className={svgClass} aria-hidden="true" fill="none">
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#FFCB05" />
          <path
            d="M6.6 13.1L12 7.6L17.4 13.1"
            stroke="#5E23DC"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9.1 12.6V16.7H14.9V12.6"
            stroke="#5E23DC"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "Magicbricks":
      return (
        <svg viewBox="0 0 24 24" className={svgClass} aria-hidden="true" fill="none">
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#D8232A" />
          <path
            d="M5.2 15.8V10.7C5.2 9.5 6.05 8.8 7.05 8.8C8.05 8.8 8.75 9.55 8.75 10.7V15.8M8.75 10.7C8.75 9.5 9.6 8.8 10.6 8.8C11.6 8.8 12.3 9.55 12.3 10.7V15.8"
            stroke="#FFFFFF"
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14.9 6.9V15.8M14.9 11.4C14.9 9.85 15.85 8.8 17.15 8.8C18.35 8.8 19.15 9.9 19.15 12.3C19.15 14.7 18.35 15.8 17.15 15.8C15.85 15.8 14.9 14.75 14.9 13.2"
            stroke="#FFFFFF"
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "99acres":
      return (
        <svg viewBox="0 0 24 24" className={svgClass} aria-hidden="true" fill="none">
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#0078DB" />
          <circle cx="8.1" cy="9.8" r="2.25" stroke="#FFFFFF" strokeWidth="1.95" />
          <path
            d="M10.35 9.8V13.7C10.35 15.4 9.05 16.65 7.1 16.65"
            stroke="#FFFFFF"
            strokeWidth="1.95"
            strokeLinecap="round"
          />
          <circle cx="15.7" cy="9.8" r="2.25" stroke="#FFFFFF" strokeWidth="1.95" />
          <path
            d="M17.95 9.8V13.7C17.95 15.4 16.65 16.65 14.7 16.65"
            stroke="#FFFFFF"
            strokeWidth="1.95"
            strokeLinecap="round"
          />
        </svg>
      );

    case "Website":
      return (
        <svg viewBox="0 0 24 24" className={svgClass} aria-hidden="true" fill="none">
          <circle cx="12" cy="12" r="8.75" stroke="#0D9488" strokeWidth="2" />
          <ellipse cx="12" cy="12" rx="3.9" ry="8.75" stroke="#0D9488" strokeWidth="1.7" />
          <path d="M3.7 9.4h16.6M3.7 14.6h16.6" stroke="#0D9488" strokeWidth="1.7" />
        </svg>
      );

    case "Social Media":
      return (
        <svg viewBox="0 0 24 24" className={svgClass} aria-hidden="true" fill="none">
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#9333EA" />
          <path
            d="M7.5 10.2C7.5 8.98 8.5 8 9.75 8h4.5c1.25 0 2.25.98 2.25 2.2v2.9c0 1.22-1 2.2-2.25 2.2H11.2L8.4 17.5v-2.2h-.9"
            stroke="#FFFFFF"
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="10.2" cy="11.65" r="0.9" fill="#FFFFFF" />
          <circle cx="13.8" cy="11.65" r="0.9" fill="#FFFFFF" />
        </svg>
      );

    case "Referral":
      return (
        <svg viewBox="0 0 24 24" className={svgClass} aria-hidden="true" fill="none">
          <rect x="2" y="2" width="20" height="20" rx="5.5" fill="#F59E0B" />
          <circle cx="9.6" cy="9.5" r="2.15" fill="#FFFFFF" />
          <path
            d="M5.7 16.6C5.7 14.3 7.45 12.9 9.6 12.9C11.75 12.9 13.5 14.3 13.5 16.6"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <circle cx="15.3" cy="10.2" r="1.65" fill="#FFFFFF" fillOpacity="0.9" />
          <path
            d="M14.2 13.3C16.2 13.3 18.1 14.4 18.3 16.5"
            stroke="#FFFFFF"
            strokeOpacity="0.9"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 24 24" className={svgClass} aria-hidden="true" fill="none">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" />
          <path d="M12 8.2v7.6M8.2 12h7.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

/**
 * Icon wrapper matching BoardUI `<Tab icon={...}>` signature so brand logos
 * can be passed directly as tab leading icons.
 */
export function makeSourceTabIcon(source: LeadSource) {
  return function SourceTabIcon({ className }: { className?: string }) {
    return <SourceLogo source={source} size="sm" className={className} />;
  };
}

export const WebsiteTabLogo = makeSourceTabIcon("Website");
export const MetaTabLogo = makeSourceTabIcon("Meta Ads");
export const GoogleAdsTabLogo = makeSourceTabIcon("Google Ads");
export const WhatsAppTabLogo = makeSourceTabIcon("WhatsApp");

export function SourceChip({
  source,
  variant = "subtle",
  color,
  className,
}: {
  source: LeadSource | string;
  variant?: "subtle" | "bold" | "caption";
  color?: ChipColor;
  className?: string;
}) {
  return (
    <Chip
      variant={variant}
      color={color ?? getSourceChipColor(source)}
      className={cx("gap-1.5 px-2", className)}
    >
      <SourceLogo source={source} size="xs" />
      <span>{source}</span>
    </Chip>
  );
}
