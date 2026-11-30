import { describe, expect, it } from "vitest";
import {
  absolutizePublicAssetUrl,
  deriveHostClientOrigin,
  mapHostClientPickerBoats,
  parseOptionalPositiveInt,
  toPaginationInfo,
} from "./api";

describe("deriveHostClientOrigin", () => {
  it("maps checkout, crm, both, and directory flags", () => {
    expect(deriveHostClientOrigin({ has_checkout_booking: 1 })).toBe("checkout");
    expect(deriveHostClientOrigin({ has_crm_booking: 1 })).toBe("crm");
    expect(
      deriveHostClientOrigin({ has_crm_booking: 1, has_checkout_booking: 1 }),
    ).toBe("both");
    expect(deriveHostClientOrigin({})).toBe("directory");
  });
});

describe("toPaginationInfo", () => {
  it("uses 1-based pages and never returns zero totalPages", () => {
    expect(toPaginationInfo(1, 20, 0)).toEqual({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 1,
    });
    expect(toPaginationInfo(2, 20, 45).totalPages).toBe(3);
  });
});

describe("parseOptionalPositiveInt", () => {
  it("treats empty values as omitted so find-or-create stays the default", () => {
    expect(parseOptionalPositiveInt(undefined).kind).toBe("omitted");
    expect(parseOptionalPositiveInt(null).kind).toBe("omitted");
    expect(parseOptionalPositiveInt("").kind).toBe("omitted");
  });

  it("accepts a directory userId and rejects junk", () => {
    expect(parseOptionalPositiveInt(42)).toEqual({ kind: "value", value: 42 });
    expect(parseOptionalPositiveInt("7").kind).toBe("value");
    expect(parseOptionalPositiveInt(0).kind).toBe("invalid");
    expect(parseOptionalPositiveInt(-1).kind).toBe("invalid");
    expect(parseOptionalPositiveInt("nope").kind).toBe("invalid");
  });
});

describe("mapHostClientPickerBoats", () => {
  it("keeps named boats and drops incomplete rows", () => {
    expect(
      mapHostClientPickerBoats([
        { id: 1, name: "Sea Spirit", length_meters: "12.5", boat_type: "Sail" },
        { id: 2, name: "  ", length_meters: 10 },
        { id: "x", name: "Skip" },
      ]),
    ).toEqual([
      {
        id: 1,
        name: "Sea Spirit",
        length_meters: 12.5,
        boat_type: "Sail",
      },
    ]);
  });
});

describe("absolutizePublicAssetUrl", () => {
  it("turns site-relative marina photos into https URLs the native app can load", () => {
    expect(
      absolutizePublicAssetUrl("/marinas/el-cid-mazatlan/cover.jpg"),
    ).toBe("https://www.docknow.com/marinas/el-cid-mazatlan/cover.jpg");
    expect(absolutizePublicAssetUrl("/images/logo.png")).toBe(
      "https://www.docknow.com/images/logo.png",
    );
  });

  it("rewrites the apex host and leaves already-absolute URLs alone", () => {
    expect(
      absolutizePublicAssetUrl(
        "/marinas/el-cid-mazatlan/cover.jpg",
        "https://docknow.com",
      ),
    ).toBe("https://www.docknow.com/marinas/el-cid-mazatlan/cover.jpg");
    expect(
      absolutizePublicAssetUrl(
        "https://images.unsplash.com/photo-123?w=1200",
      ),
    ).toBe("https://images.unsplash.com/photo-123?w=1200");
  });
});
