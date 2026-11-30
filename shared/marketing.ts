/**
 * Host Marketing — network catalog, post types, approval helpers.
 * API keeps SQL/runtime inline (Vercel); types + pure helpers live here.
 */

export type MarketingNetworkId =
  | "facebook"
  | "instagram"
  | "x"
  | "linkedin"
  | "tiktok"
  | "youtube";

export type MarketingNetworkAvailability =
  | "ready"
  | "needs_config"
  | "coming_soon";

export type MarketingPostStatus =
  | "draft"
  | "pending_approval"
  | "scheduled"
  | "publishing"
  | "published"
  | "failed"
  | "cancelled";

export type MarketingNetworkPublishStatus =
  | "pending"
  | "publishing"
  | "published"
  | "failed"
  | "skipped";

export type MarketingMediaType = "image" | "video";

export type MarketingConnectionStatus =
  | "active"
  | "expired"
  | "revoked"
  | "error";

export interface MarketingNetworkCatalogItem {
  id: MarketingNetworkId;
  labelKey: string;
  descriptionKey: string;
  availability: MarketingNetworkAvailability;
  supportsImages: boolean;
  supportsVideo: boolean;
  supportsLink: boolean;
  maxCaptionLength: number;
  icon: string;
}

/** Client-safe catalog. Server may flip ready→needs_config when env missing. */
export const MARKETING_NETWORK_CATALOG: readonly MarketingNetworkCatalogItem[] =
  [
    {
      id: "facebook",
      labelKey: "admin.marketing.networks.facebook.label",
      descriptionKey: "admin.marketing.networks.facebook.description",
      availability: "ready",
      supportsImages: true,
      supportsVideo: true,
      supportsLink: true,
      maxCaptionLength: 63206,
      icon: "facebook",
    },
    {
      id: "instagram",
      labelKey: "admin.marketing.networks.instagram.label",
      descriptionKey: "admin.marketing.networks.instagram.description",
      availability: "ready",
      supportsImages: true,
      supportsVideo: true,
      supportsLink: false,
      maxCaptionLength: 2200,
      icon: "instagram",
    },
    {
      id: "x",
      labelKey: "admin.marketing.networks.x.label",
      descriptionKey: "admin.marketing.networks.x.description",
      availability: "ready",
      supportsImages: true,
      supportsVideo: true,
      supportsLink: true,
      maxCaptionLength: 280,
      icon: "x",
    },
    {
      id: "linkedin",
      labelKey: "admin.marketing.networks.linkedin.label",
      descriptionKey: "admin.marketing.networks.linkedin.description",
      availability: "coming_soon",
      supportsImages: true,
      supportsVideo: true,
      supportsLink: true,
      maxCaptionLength: 3000,
      icon: "linkedin",
    },
    {
      id: "tiktok",
      labelKey: "admin.marketing.networks.tiktok.label",
      descriptionKey: "admin.marketing.networks.tiktok.description",
      availability: "coming_soon",
      supportsImages: false,
      supportsVideo: true,
      supportsLink: false,
      maxCaptionLength: 2200,
      icon: "tiktok",
    },
    {
      id: "youtube",
      labelKey: "admin.marketing.networks.youtube.label",
      descriptionKey: "admin.marketing.networks.youtube.description",
      availability: "coming_soon",
      supportsImages: false,
      supportsVideo: true,
      supportsLink: true,
      maxCaptionLength: 5000,
      icon: "youtube",
    },
  ] as const;

export function isMarketingNetworkId(
  value: unknown,
): value is MarketingNetworkId {
  return (
    typeof value === "string" &&
    MARKETING_NETWORK_CATALOG.some((n) => n.id === value)
  );
}

export function getMarketingNetwork(
  id: string,
): MarketingNetworkCatalogItem | undefined {
  return MARKETING_NETWORK_CATALOG.find((n) => n.id === id);
}

export interface MarketingConnectionPublic {
  id: number;
  marina_id: number;
  network: MarketingNetworkId;
  external_account_id: string;
  external_account_name: string | null;
  external_account_avatar_url: string | null;
  status: MarketingConnectionStatus;
  last_error: string | null;
  token_expires_at: string | null;
  connected_at: string;
}

export interface MarketingPostMedia {
  id: number;
  media_type: MarketingMediaType;
  cdn_url: string;
  cdn_path: string | null;
  mime_type: string | null;
  file_name: string | null;
  file_size_bytes: number | null;
  duration_seconds: number | null;
  width: number | null;
  height: number | null;
  sort_order: number;
}

export interface MarketingPostNetworkTarget {
  id: number;
  network: MarketingNetworkId;
  connection_id: number | null;
  status: MarketingNetworkPublishStatus;
  external_post_id: string | null;
  external_post_url: string | null;
  published_at: string | null;
  last_error: string | null;
  impressions: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  metrics_synced_at: string | null;
}

export interface MarketingPost {
  id: number;
  marina_id: number;
  caption: string;
  link_url: string | null;
  status: MarketingPostStatus;
  scheduled_at: string | null;
  published_at: string | null;
  created_by_host_id: number | null;
  approved_by_host_id: number | null;
  approved_at: string | null;
  rejection_note: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
  media: MarketingPostMedia[];
  networks: MarketingPostNetworkTarget[];
  /** Sum of engagement across networks (for calendar badges). */
  total_engagement: number;
}

export interface MarketingCalendarEvent {
  id: string;
  postId: number;
  label: string;
  status: MarketingPostStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  networks: MarketingNetworkId[];
  totalEngagement: number;
  hasVideo: boolean;
  hasImage: boolean;
}

export interface UpsertMarketingPostRequest {
  caption: string;
  linkUrl?: string | null;
  networkIds: MarketingNetworkId[];
  media?: Array<{
    mediaType: MarketingMediaType;
    cdnUrl: string;
    cdnPath?: string | null;
    mimeType?: string | null;
    fileName?: string | null;
    fileSizeBytes?: number | null;
    durationSeconds?: number | null;
    width?: number | null;
    height?: number | null;
    sortOrder?: number;
  }>;
  scheduledAt?: string | null;
}

export function canHostPublishDirectly(role: string | null | undefined): boolean {
  return role === "primary" || role === "manager";
}

export function marketingPostNeedsApprovalToPublish(
  role: string | null | undefined,
): boolean {
  return !canHostPublishDirectly(role);
}

export function buildMarketingCalendarEvents(
  posts: MarketingPost[],
): MarketingCalendarEvent[] {
  return posts.map((p) => ({
    id: `post-${p.id}`,
    postId: p.id,
    label: (p.caption || "").trim().slice(0, 80) || `Post #${p.id}`,
    status: p.status,
    scheduledAt: p.scheduled_at,
    publishedAt: p.published_at,
    networks: p.networks.map((n) => n.network),
    totalEngagement: p.total_engagement,
    hasVideo: p.media.some((m) => m.media_type === "video"),
    hasImage: p.media.some((m) => m.media_type === "image"),
  }));
}

/** Calendar day key YYYY-MM-DD from scheduled_at, else published_at, else created_at. */
export function marketingPostCalendarDay(post: {
  scheduled_at?: string | null;
  published_at?: string | null;
  created_at?: string | null;
}): string | null {
  const raw = post.scheduled_at || post.published_at || post.created_at;
  if (!raw) return null;
  const s = String(raw);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

export function sumMarketingEngagement(
  networks: Array<{
    likes?: number;
    comments?: number;
    shares?: number;
    impressions?: number;
  }>,
): number {
  return networks.reduce((sum, n) => {
    return (
      sum +
      Number(n.likes || 0) +
      Number(n.comments || 0) +
      Number(n.shares || 0)
    );
  }, 0);
}

export function validateMarketingCaption(
  caption: unknown,
  networkIds: MarketingNetworkId[],
): string | null {
  const text = String(caption ?? "").trim();
  if (!text) return "Caption is required";
  if (text.length > 63206) return "Caption is too long";
  for (const id of networkIds) {
    const net = getMarketingNetwork(id);
    if (net && text.length > net.maxCaptionLength) {
      return `Caption exceeds ${net.id} limit (${net.maxCaptionLength})`;
    }
  }
  return null;
}

export function validateMarketingMediaForNetworks(
  media: Array<{ media_type: MarketingMediaType }> | undefined,
  networkIds: MarketingNetworkId[],
): string | null {
  const list = media || [];
  const hasImage = list.some((m) => m.media_type === "image");
  const hasVideo = list.some((m) => m.media_type === "video");
  for (const id of networkIds) {
    const net = getMarketingNetwork(id);
    if (!net) continue;
    if (hasVideo && !net.supportsVideo) {
      return `${net.id} does not support video`;
    }
    if (hasImage && !net.supportsImages) {
      return `${net.id} does not support images`;
    }
  }
  return null;
}
