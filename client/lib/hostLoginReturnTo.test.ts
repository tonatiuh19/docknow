import { describe, expect, it } from "vitest";
import { safeHostReturnPath } from "@/lib/hostLoginReturnTo";

describe("safeHostReturnPath (MCP consent)", () => {
  it("preserves mcp-consent OAuth query string", () => {
    expect(
      safeHostReturnPath({
        pathname: "/admin/mcp-consent",
        search:
          "?client_id=mcp_x&redirect_uri=cursor://cb&code_challenge=abc&state=1",
        hash: "",
      }),
    ).toBe(
      "/admin/mcp-consent?client_id=mcp_x&redirect_uri=cursor://cb&code_challenge=abc&state=1",
    );
  });

  it("rejects open redirects", () => {
    expect(safeHostReturnPath({ pathname: "//evil.com" })).toBeNull();
    expect(safeHostReturnPath({ pathname: "/discover" })).toBeNull();
    expect(safeHostReturnPath(null)).toBeNull();
  });
});
