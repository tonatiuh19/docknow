import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { approveMcpConsent } from "@/store/slices/hostMcpSlice";
import { fetchHostAiStatus } from "@/store/slices/hostAiSlice";
import { logger } from "@/lib/logger";

/**
 * OAuth consent for remote MCP (Cursor / Claude Desktop).
 * Opened by /api/mcp/oauth/authorize after PKCE params are validated.
 */
export default function McpConsent() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const [params] = useSearchParams();
  const host = useAppSelector((s) => s.hostAuth.host);
  const { consentBusy, error } = useAppSelector((s) => s.hostMcp);
  const aiStatus = useAppSelector((s) => s.hostAi.status);
  const statusLoading = useAppSelector((s) => s.hostAi.statusLoading);
  const platformElevated = !!aiStatus?.platform;

  useEffect(() => {
    void dispatch(fetchHostAiStatus());
  }, [dispatch]);

  const oauth = useMemo(
    () => ({
      client_id: params.get("client_id") || "",
      redirect_uri: params.get("redirect_uri") || "",
      code_challenge: params.get("code_challenge") || "",
      code_challenge_method: params.get("code_challenge_method") || "S256",
      scope: params.get("scope") || "host_ai.read",
      resource: params.get("resource") || "",
      state: params.get("state") || "",
    }),
    [params],
  );

  const missing =
    !oauth.client_id || !oauth.redirect_uri || !oauth.code_challenge;

  const submit = (approve: boolean) => {
    if (missing) return;
    void dispatch(approveMcpConsent({ ...oauth, approve }))
      .unwrap()
      .then((redirectTo) => {
        window.location.href = redirectTo;
      })
      .catch((e) => logger.warn("mcp consent failed", e));
  };

  if (missing) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-destructive/30 bg-card p-6 text-sm text-destructive">
          {t("admin.mcp.invalidRequest")}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border bg-primary/5 px-6 py-5">
          <span className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              {t("admin.mcp.consentTitle")}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("admin.mcp.consentSubtitle")}
            </p>
          </div>
        </div>

        <div className="space-y-4 px-6 py-5 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
            <p>
              {t("admin.mcp.consentAs", {
                name: host?.full_name || host?.email || t("admin.mcp.you"),
                email: host?.email || "",
              })}
            </p>
          </div>
          {statusLoading && !aiStatus ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {t("admin.ask.loadingStatus")}
            </div>
          ) : null}
          <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
            <li>{t("admin.mcp.permFleet")}</li>
            <li>{t("admin.mcp.permReports")}</li>
            <li>{t("admin.mcp.permBookings")}</li>
            <li>{t("admin.mcp.permEmail")}</li>
            <li>{t("admin.mcp.permWrites")}</li>
            <li>{t("admin.mcp.permNotify")}</li>
            {platformElevated ? (
              <>
                <li>{t("admin.mcp.permPlatformElevated")}</li>
                <li>{t("admin.mcp.permPlatformPii")}</li>
              </>
            ) : null}
          </ul>
          <p className="text-xs text-muted-foreground">
            {t("admin.mcp.consentNote")}
          </p>
          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-border px-6 py-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={consentBusy}
            onClick={() => submit(false)}
          >
            {t("admin.mcp.deny")}
          </Button>
          <Button
            type="button"
            disabled={consentBusy}
            onClick={() => submit(true)}
            className="gap-2"
          >
            {consentBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t("admin.mcp.allow")}
          </Button>
        </div>
      </div>
    </div>
  );
}
