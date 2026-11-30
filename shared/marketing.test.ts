import { describe, expect, it } from "vitest";
import {
  buildMarketingCalendarEvents,
  canHostPublishDirectly,
  marketingPostCalendarDay,
  marketingPostNeedsApprovalToPublish,
  validateMarketingCaption,
  type MarketingPost,
} from "./marketing";

function samplePost(
  overrides: Partial<MarketingPost> = {},
): MarketingPost {
  return {
    id: 1,
    marina_id: 10,
    caption: "Sunset slip special this weekend",
    link_url: "https://docknow.com",
    status: "draft",
    scheduled_at: null,
    published_at: null,
    created_by_host_id: 1,
    approved_by_host_id: null,
    approved_at: null,
    rejection_note: null,
    last_error: null,
    created_at: "2026-09-16T12:00:00.000Z",
    updated_at: "2026-09-16T12:00:00.000Z",
    media: [
      {
        id: 1,
        media_type: "image",
        cdn_url: "https://example.com/a.jpg",
        cdn_path: null,
        mime_type: "image/jpeg",
        file_name: "a.jpg",
        file_size_bytes: 100,
        duration_seconds: null,
        width: 800,
        height: 600,
        sort_order: 0,
      },
    ],
    networks: [
      {
        id: 1,
        network: "facebook",
        connection_id: 1,
        status: "pending",
        external_post_id: null,
        external_post_url: null,
        published_at: null,
        last_error: null,
        impressions: 0,
        reach: 0,
        likes: 2,
        comments: 1,
        shares: 0,
        metrics_synced_at: null,
      },
    ],
    total_engagement: 3,
    ...overrides,
  };
}

describe("canHostPublishDirectly", () => {
  it("allows primary and manager only", () => {
    expect(canHostPublishDirectly("primary")).toBe(true);
    expect(canHostPublishDirectly("manager")).toBe(true);
    expect(canHostPublishDirectly("staff")).toBe(false);
    expect(canHostPublishDirectly(null)).toBe(false);
    expect(canHostPublishDirectly(undefined)).toBe(false);
  });

  it("mirrors needs-approval helper", () => {
    expect(marketingPostNeedsApprovalToPublish("staff")).toBe(true);
    expect(marketingPostNeedsApprovalToPublish("manager")).toBe(false);
  });
});

describe("validateMarketingCaption", () => {
  it("requires caption text", () => {
    expect(validateMarketingCaption("", ["facebook"])).toBe(
      "Caption is required",
    );
    expect(validateMarketingCaption("   ", ["x"])).toBe("Caption is required");
  });

  it("enforces per-network max length", () => {
    const long = "x".repeat(281);
    expect(validateMarketingCaption(long, ["x"])).toMatch(/x limit/i);
    expect(validateMarketingCaption("ok", ["facebook", "instagram"])).toBeNull();
  });
});

describe("buildMarketingCalendarEvents", () => {
  it("maps posts into calendar events", () => {
    const events = buildMarketingCalendarEvents([
      samplePost({ id: 9, caption: "Hello world promo" }),
    ]);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      id: "post-9",
      postId: 9,
      label: "Hello world promo",
      status: "draft",
      networks: ["facebook"],
      totalEngagement: 3,
      hasImage: true,
      hasVideo: false,
    });
  });
});

describe("marketingPostCalendarDay", () => {
  it("prefers scheduled_at, then published_at, then created_at", () => {
    expect(
      marketingPostCalendarDay({
        scheduled_at: "2026-10-01T15:00:00Z",
        published_at: "2026-09-20T15:00:00Z",
        created_at: "2026-09-10T15:00:00Z",
      }),
    ).toBe("2026-10-01");
    expect(
      marketingPostCalendarDay({
        scheduled_at: null,
        published_at: "2026-09-20T15:00:00Z",
        created_at: "2026-09-10T15:00:00Z",
      }),
    ).toBe("2026-09-20");
    expect(
      marketingPostCalendarDay({
        scheduled_at: null,
        published_at: null,
        created_at: "2026-09-16T12:00:00.000Z",
      }),
    ).toBe("2026-09-16");
    expect(marketingPostCalendarDay({})).toBeNull();
  });
});
