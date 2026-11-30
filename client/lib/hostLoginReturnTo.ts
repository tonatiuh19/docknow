/** Safe post-login bounce for HostAuthGuard `location.state.from`. */
export function safeHostReturnPath(from: unknown): string | null {
  if (!from || typeof from !== "object") return null;
  const loc = from as { pathname?: unknown; search?: unknown; hash?: unknown };
  const pathname = typeof loc.pathname === "string" ? loc.pathname : "";
  if (!pathname.startsWith("/") || pathname.startsWith("//")) return null;
  // Only bounce back into host/admin surfaces (incl. MCP consent).
  if (!pathname.startsWith("/admin") && !pathname.startsWith("/host")) {
    return null;
  }
  const search = typeof loc.search === "string" ? loc.search : "";
  const hash = typeof loc.hash === "string" ? loc.hash : "";
  return `${pathname}${search}${hash}`;
}
