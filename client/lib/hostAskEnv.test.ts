import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import {
  hostAiFeatureEnabledFromEnv,
  hostAskApiKeySource,
  isHostAskUiAvailable,
  resolveHostAskAnthropicApiKey,
  resolveHostAskAnthropicModel,
  type HostAskEnv,
} from "./hostAskEnv";

/** Mirrors current Vercel production env names (no secret values). */
const PROD_LIKE: HostAskEnv = {
  ADMIN_AI_ENABLED: "1",
  ANTHROPIC_API_KEY: "sk-ant-api03-prod-legacy-key",
  ANTHROPIC_MODEL: "claude-sonnet-4-6",
  ADMIN_AI_MCP_TOKEN: "mcp-token",
  ADMIN_AI_MCP_HOST_ID: "1",
};

describe("hostAskEnv resolution", () => {
  it("prod-like env: Ask stays available via ANTHROPIC_* fallback (no ADMIN_AI_ASK_*)", () => {
    expect(isHostAskUiAvailable(PROD_LIKE)).toBe(true);
    expect(resolveHostAskAnthropicApiKey(PROD_LIKE)).toBe(
      "sk-ant-api03-prod-legacy-key",
    );
    expect(hostAskApiKeySource(PROD_LIKE)).toBe("ANTHROPIC_API_KEY");
    expect(resolveHostAskAnthropicModel(PROD_LIKE)).toBe("claude-sonnet-4-6");
  });

  it("prefers ADMIN_AI_ASK_* over legacy ANTHROPIC_* when both set", () => {
    const env: HostAskEnv = {
      ...PROD_LIKE,
      ADMIN_AI_ASK_API_KEY: "sk-ant-ask-dedicated",
      ADMIN_AI_ASK_MODEL: "claude-opus-4-0",
    };
    expect(resolveHostAskAnthropicApiKey(env)).toBe("sk-ant-ask-dedicated");
    expect(hostAskApiKeySource(env)).toBe("ADMIN_AI_ASK_API_KEY");
    expect(resolveHostAskAnthropicModel(env)).toBe("claude-opus-4-0");
    expect(isHostAskUiAvailable(env)).toBe(true);
  });

  it("Ask-only key works without ANTHROPIC_* (MCP-independent)", () => {
    const env: HostAskEnv = {
      ADMIN_AI_ENABLED: "1",
      ADMIN_AI_ASK_API_KEY: "sk-ant-ask-only",
      ADMIN_AI_MCP_TOKEN: "mcp-token",
      ADMIN_AI_MCP_HOST_ID: "1",
    };
    expect(isHostAskUiAvailable(env)).toBe(true);
    expect(hostAskApiKeySource(env)).toBe("ADMIN_AI_ASK_API_KEY");
    expect(resolveHostAskAnthropicModel(env)).toBe("claude-sonnet-4-6");
  });

  it("hides Ask when no Anthropic key is set (MCP tokens alone are not enough)", () => {
    const env: HostAskEnv = {
      ADMIN_AI_ENABLED: "1",
      ADMIN_AI_MCP_TOKEN: "mcp-token",
      ADMIN_AI_MCP_HOST_ID: "1",
    };
    expect(resolveHostAskAnthropicApiKey(env)).toBe("");
    expect(hostAskApiKeySource(env)).toBeNull();
    expect(isHostAskUiAvailable(env)).toBe(false);
  });

  it("hides Ask when ADMIN_AI_ENABLED is off even if keys exist", () => {
    for (const off of ["0", "false", "off", "", undefined]) {
      const env: HostAskEnv = {
        ...PROD_LIKE,
        ADMIN_AI_ENABLED: off,
      };
      expect(hostAiFeatureEnabledFromEnv(env)).toBe(false);
      expect(isHostAskUiAvailable(env)).toBe(false);
    }
  });

  it("treats whitespace-only keys as unset", () => {
    const env: HostAskEnv = {
      ADMIN_AI_ENABLED: "1",
      ADMIN_AI_ASK_API_KEY: "   ",
      ANTHROPIC_API_KEY: "\t",
    };
    expect(resolveHostAskAnthropicApiKey(env)).toBe("");
    expect(isHostAskUiAvailable(env)).toBe(false);
  });

  it("falls through empty ADMIN_AI_ASK_API_KEY to ANTHROPIC_API_KEY", () => {
    const env: HostAskEnv = {
      ADMIN_AI_ENABLED: "true",
      ADMIN_AI_ASK_API_KEY: "",
      ANTHROPIC_API_KEY: "sk-ant-legacy",
    };
    expect(resolveHostAskAnthropicApiKey(env)).toBe("sk-ant-legacy");
    expect(hostAskApiKeySource(env)).toBe("ANTHROPIC_API_KEY");
  });

  it("model falls back: ASK_MODEL → ANTHROPIC_MODEL → default", () => {
    expect(resolveHostAskAnthropicModel({})).toBe("claude-sonnet-4-6");
    expect(
      resolveHostAskAnthropicModel({ ANTHROPIC_MODEL: "claude-haiku-4-5" }),
    ).toBe("claude-haiku-4-5");
    expect(
      resolveHostAskAnthropicModel({
        ANTHROPIC_MODEL: "claude-haiku-4-5",
        ADMIN_AI_ASK_MODEL: "claude-sonnet-4-6",
      }),
    ).toBe("claude-sonnet-4-6");
  });

  it("accepts ADMIN_AI_ENABLED truthy variants used in ops", () => {
    for (const on of ["1", "true", "TRUE", "on", "yes", " Yes "]) {
      expect(
        hostAiFeatureEnabledFromEnv({ ADMIN_AI_ENABLED: on }),
      ).toBe(true);
    }
  });
});

describe("hostAskEnv ↔ api/index.ts parity", () => {
  const api = readFileSync(join(process.cwd(), "api/index.ts"), "utf8");

  it("api resolves Ask key with ADMIN_AI_ASK_API_KEY then ANTHROPIC_API_KEY", () => {
    expect(api).toContain("function hostAskAnthropicApiKey");
    expect(api).toMatch(
      /ADMIN_AI_ASK_API_KEY\s*\|\|\s*process\.env\.ANTHROPIC_API_KEY/,
    );
  });

  it("api resolves Ask model with ADMIN_AI_ASK_MODEL then ANTHROPIC_MODEL", () => {
    expect(api).toContain("function hostAskAnthropicModel");
    expect(api).toMatch(
      /ADMIN_AI_ASK_MODEL\s*\|\|\s*process\.env\.ANTHROPIC_MODEL/,
    );
  });

  it("MCP mount still uses ADMIN_AI_MCP_* and does not require Ask key", () => {
    expect(api).toContain("ADMIN_AI_MCP_TOKEN");
    expect(api).toContain("ADMIN_AI_MCP_HOST_ID");
    expect(api).toContain("function mountDockNowMcpRoutes");
    // MCP bearer path must not gate on Ask Anthropic helpers
    const mcpMount = api.slice(
      api.indexOf("function mountDockNowMcpRoutes"),
      api.indexOf("const handleHostAiStatus"),
    );
    expect(mcpMount).not.toContain("hostAskAnthropicApiKey");
  });

  it("status.configured uses hostAskAnthropicApiKey (Ask UI gate)", () => {
    expect(api).toMatch(
      /configured:\s*!!hostAskAnthropicApiKey\(\)/,
    );
  });
});
