/**
 * Ask Anthropic env resolution (mirrors api/index.ts helpers).
 * Prefer ADMIN_AI_ASK_* (Ask-only); fall back to ANTHROPIC_* for existing prod envs.
 * MCP never uses these — it uses OAuth / ADMIN_AI_MCP_*.
 */

export type HostAskEnv = Record<string, string | undefined>;

export function hostAiFeatureEnabledFromEnv(env: HostAskEnv): boolean {
  const v = String(env.ADMIN_AI_ENABLED ?? "0")
    .trim()
    .toLowerCase();
  return v === "1" || v === "true" || v === "on" || v === "yes";
}

/** Ask Messages API key — independent of MCP. */
export function resolveHostAskAnthropicApiKey(env: HostAskEnv): string {
  return String(
    env.ADMIN_AI_ASK_API_KEY || env.ANTHROPIC_API_KEY || "",
  ).trim();
}

export function resolveHostAskAnthropicModel(env: HostAskEnv): string {
  return (
    String(env.ADMIN_AI_ASK_MODEL || env.ANTHROPIC_MODEL || "").trim() ||
    "claude-sonnet-4-6"
  );
}

/** True when Ask edge tag / chat should be available (feature on + key present). */
export function isHostAskUiAvailable(env: HostAskEnv): boolean {
  return hostAiFeatureEnabledFromEnv(env) && !!resolveHostAskAnthropicApiKey(env);
}

/** Which key source Ask would use (for diagnostics / tests). */
export function hostAskApiKeySource(
  env: HostAskEnv,
): "ADMIN_AI_ASK_API_KEY" | "ANTHROPIC_API_KEY" | null {
  if (String(env.ADMIN_AI_ASK_API_KEY || "").trim()) {
    return "ADMIN_AI_ASK_API_KEY";
  }
  if (String(env.ANTHROPIC_API_KEY || "").trim()) {
    return "ANTHROPIC_API_KEY";
  }
  return null;
}
