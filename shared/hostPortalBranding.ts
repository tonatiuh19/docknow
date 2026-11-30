/** Default DockNow ocean accent used when marina has no custom color. */
export const DOCKNOW_PORTAL_DEFAULT_ACCENT = "#0284c7";

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export function isValidPortalAccentColor(value: string | null | undefined): boolean {
  if (value == null || value === "") return true;
  return HEX_COLOR_RE.test(value.trim());
}

export function normalizePortalAccentColor(
  value: string | null | undefined,
): string {
  const trimmed = value?.trim();
  if (trimmed && HEX_COLOR_RE.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  return DOCKNOW_PORTAL_DEFAULT_ACCENT;
}

export interface PortalBrandingInput {
  portal_logo_url?: string | null;
  portal_accent_color?: string | null;
  name?: string;
}

export interface ResolvedPortalBranding {
  accentColor: string;
  hasCustomLogo: boolean;
  logoUrl: string | null;
}

export function resolvePortalBranding(
  marina: PortalBrandingInput,
): ResolvedPortalBranding {
  const logoUrl = marina.portal_logo_url?.trim() || null;
  return {
    accentColor: normalizePortalAccentColor(marina.portal_accent_color),
    hasCustomLogo: Boolean(logoUrl),
    logoUrl,
  };
}

/** Mix accent with white for gradient highlights on dark sidebar. */
export function portalAccentGradient(accent: string): string {
  return `linear-gradient(135deg, ${accent} 0%, ${accent}dd 100%)`;
}

export function canManagePortalBranding(
  role: string | null | undefined,
): boolean {
  return role === "primary" || role === "manager";
}
