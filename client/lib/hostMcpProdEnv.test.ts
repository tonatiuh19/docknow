import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import {
  hostAiFeatureEnabledFromEnv,
  isHostAskUiAvailable,
  type HostAskEnv,
} from "./hostAskEnv";

/**
 * Current Vercel production Host AI / MCP env names (from `vercel env ls production`).
 * Values are placeholders — contract is about which vars MCP needs vs Ask.
 */
const PROD_MCP_ENV: HostAskEnv = {
  ADMIN_AI_ENABLED: "1",
  ADMIN_AI_MCP_TOKEN: "prod-mcp-master-token",
  ADMIN_AI_MCP_HOST_ID: "1",
  PUBLIC_APP_URL: "https://www.docknow.com",
  APP_URL: "https://www.docknow.com",
  // Present in prod today but NOT required for MCP tool auth:
  ANTHROPIC_API_KEY: "sk-ant-prod",
  ANTHROPIC_MODEL: "claude-sonnet-4-6",
};

/** MCP must still work if Ask Anthropic keys are removed from prod later. */
const PROD_MCP_WITHOUT_ANTHROPIC: HostAskEnv = {
  ADMIN_AI_ENABLED: "1",
  ADMIN_AI_MCP_TOKEN: "prod-mcp-master-token",
  ADMIN_AI_MCP_HOST_ID: "1",
  PUBLIC_APP_URL: "https://www.docknow.com",
};

function mcpLegacyAuthReady(env: HostAskEnv): boolean {
  return (
    hostAiFeatureEnabledFromEnv(env) &&
    !!String(env.ADMIN_AI_MCP_TOKEN || "").trim() &&
    Number(env.ADMIN_AI_MCP_HOST_ID || 0) > 0
  );
}

function mcpOauthIssuerReady(env: HostAskEnv): boolean {
  const url = String(env.PUBLIC_APP_URL || env.APP_URL || "").trim();
  return hostAiFeatureEnabledFromEnv(env) && /^https:\/\//i.test(url);
}

describe("MCP prod env contract", () => {
  it("current prod var set is enough for MCP (feature + OAuth issuer + legacy master)", () => {
    expect(mcpOauthIssuerReady(PROD_MCP_ENV)).toBe(true);
    expect(mcpLegacyAuthReady(PROD_MCP_ENV)).toBe(true);
  });

  it("MCP stays ready without ANTHROPIC_* or ADMIN_AI_ASK_* (Ask-independent)", () => {
    expect(mcpOauthIssuerReady(PROD_MCP_WITHOUT_ANTHROPIC)).toBe(true);
    expect(mcpLegacyAuthReady(PROD_MCP_WITHOUT_ANTHROPIC)).toBe(true);
    expect(isHostAskUiAvailable(PROD_MCP_WITHOUT_ANTHROPIC)).toBe(false);
  });

  it("MCP is off when ADMIN_AI_ENABLED is off (same kill switch as Ask)", () => {
    const off: HostAskEnv = { ...PROD_MCP_ENV, ADMIN_AI_ENABLED: "0" };
    expect(mcpOauthIssuerReady(off)).toBe(false);
    expect(mcpLegacyAuthReady(off)).toBe(false);
  });

  it("legacy master token alone is incomplete without HOST_ID", () => {
    const env: HostAskEnv = {
      ...PROD_MCP_ENV,
      ADMIN_AI_MCP_HOST_ID: "",
    };
    expect(mcpLegacyAuthReady(env)).toBe(false);
    // OAuth path can still work without master token
    expect(mcpOauthIssuerReady(env)).toBe(true);
  });

  it("api wires MCP from ADMIN_AI_MCP_* + ADMIN_AI_ENABLED, not Ask Anthropic helpers", () => {
    const api = readFileSync(join(process.cwd(), "api/index.ts"), "utf8");
    expect(api).toContain("legacyMasterToken: String(process.env.ADMIN_AI_MCP_TOKEN");
    expect(api).toContain("legacyMasterHostId: Number(process.env.ADMIN_AI_MCP_HOST_ID");
    expect(api).toContain("function mountDockNowMcpRoutes");
    expect(api).toContain('"/api/mcp"');

    const mcpMount = api.slice(
      api.indexOf("function mountDockNowMcpRoutes"),
      api.indexOf("const handleHostAiStatus"),
    );
    expect(mcpMount).not.toContain("hostAskAnthropicApiKey");
    expect(mcpMount).not.toContain("ADMIN_AI_ASK_API_KEY");
    expect(mcpMount).not.toContain("ANTHROPIC_API_KEY");
  });

  it("Cursor mcp.json points at production MCP URL", () => {
    const mcpJson = JSON.parse(
      readFileSync(join(process.cwd(), ".cursor/mcp.json"), "utf8"),
    );
    expect(mcpJson.mcpServers["docknow-host-ask"].url).toBe(
      "https://www.docknow.com/api/mcp",
    );
  });
});

describe("live production MCP smoke", () => {
  const runLive = process.env.RUN_LIVE_MCP_SMOKE === "1";
  const base = "https://www.docknow.com";
  const masterToken = String(process.env.ADMIN_AI_MCP_TOKEN || "").trim();
  const masterHostId = Number(process.env.ADMIN_AI_MCP_HOST_ID || 0);

  it.skipIf(!runLive)(
    "OAuth discovery + unauthenticated /api/mcp behave as expected",
    async () => {
      const pr = await fetch(
        `${base}/.well-known/oauth-protected-resource/api/mcp`,
      );
      expect(pr.status).toBe(200);
      const prBody = (await pr.json()) as { resource?: string };
      expect(prBody.resource).toBe(`${base}/api/mcp`);

      const as = await fetch(
        `${base}/api/mcp/.well-known/oauth-authorization-server`,
      );
      expect(as.status).toBe(200);
      const asBody = (await as.json()) as {
        authorization_endpoint?: string;
        token_endpoint?: string;
      };
      expect(asBody.authorization_endpoint).toContain("/api/mcp/oauth/authorize");
      expect(asBody.token_endpoint).toContain("/api/mcp/oauth/token");

      const bare = await fetch(`${base}/api/mcp`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      expect(bare.status).toBe(401);
    },
    20_000,
  );

  it.skipIf(!runLive || !masterToken || !(masterHostId > 0))(
    "legacy master token can call MCP initialize + tools/list",
    async () => {
      const init = await fetch(`${base}/api/mcp`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          authorization: `Bearer ${masterToken}`,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: {
            protocolVersion: "2024-11-05",
            capabilities: {},
            clientInfo: { name: "docknow-ci-smoke", version: "1.0.0" },
          },
        }),
      });
      expect(init.status).toBeGreaterThanOrEqual(200);
      expect(init.status).toBeLessThan(300);

      const tools = await fetch(`${base}/api/mcp`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          authorization: `Bearer ${masterToken}`,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 2,
          method: "tools/list",
          params: {},
        }),
      });
      expect(tools.status).toBeGreaterThanOrEqual(200);
      expect(tools.status).toBeLessThan(300);
      const text = await tools.text();
      expect(text).toContain("list_marinas");
      expect(text).toContain("set_booking_status");
      // After platform-MCP prod deploy these are always present; opt-in strict check:
      if (process.env.REQUIRE_PLATFORM_MCP_TOOLS === "1") {
        expect(text).toContain("notify_platform_team");
      }
    },
    30_000,
  );
});
