import { describe, expect, it } from "vitest";
import { CDN_API_BASE, isDocknowCdnUrl, toPublicCdnUrl } from "./cdnUpload";

describe("toPublicCdnUrl", () => {
  it("prefixes PHP relative paths with the API base so files are not shadowed by the SPA", () => {
    expect(toPublicCdnUrl("/data/docknow/31/main_image/a.png")).toBe(
      `${CDN_API_BASE}/data/docknow/31/main_image/a.png`,
    );
  });

  it("rewrites SPA-shadowed absolute URLs", () => {
    expect(
      toPublicCdnUrl("https://disruptinglabs.com/data/docknow/31/images/a.png"),
    ).toBe(`${CDN_API_BASE}/data/docknow/31/images/a.png`);
  });

  it("leaves already-correct CDN URLs unchanged", () => {
    const url = `${CDN_API_BASE}/data/docknow/31/main_image/a.png`;
    expect(toPublicCdnUrl(url)).toBe(url);
  });

  it("leaves local marina assets and third-party URLs unchanged", () => {
    expect(toPublicCdnUrl("/marinas/el-cid-mazatlan/cover.jpg")).toBe(
      "/marinas/el-cid-mazatlan/cover.jpg",
    );
    expect(
      toPublicCdnUrl("https://images.unsplash.com/photo-123?w=1200"),
    ).toBe("https://images.unsplash.com/photo-123?w=1200");
  });
});

describe("isDocknowCdnUrl", () => {
  it("detects disruptinglabs file URLs", () => {
    expect(isDocknowCdnUrl("https://disruptinglabs.com/data/docknow/1/a.png")).toBe(
      true,
    );
    expect(isDocknowCdnUrl("/data/docknow/1/a.png")).toBe(true);
    expect(isDocknowCdnUrl("https://images.unsplash.com/photo-1")).toBe(false);
  });
});
