import { useState } from "react";
import {
  Check,
  X,
  Loader2,
  AlertTriangle,
  FileText,
  ExternalLink,
  Mail,
  Upload,
} from "lucide-react";
import type { DocReviewItemResponse } from "@shared/api";
import {
  countMissingDocReviewItems,
  countSubmittedPendingDocReviewItems,
  isDocReviewItemMissing,
  isDocReviewItemSubmitted,
} from "@shared/bookingReview";
import { canReviewDocReviewItemId } from "@shared/bookingReview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import { DocumentReviewSkeleton } from "@/components/ui/page-skeletons";
import { AdminEmptyState } from "@/components/admin/AdminSidePanel";
import { toPublicCdnUrl } from "@/lib/cdnUpload";
import { cn } from "@/lib/utils";
import { useAppLocale } from "@/i18n/useAppLocale";
import type { TFunction } from "i18next";

function reviewBadgeClass(
  status: DocReviewItemResponse["reviewStatus"],
  missing: boolean,
) {
  if (missing) return "bg-muted text-muted-foreground border-border";
  if (status === "approved") return "bg-accent/10 text-accent border-accent/30";
  if (status === "rejected")
    return "bg-destructive/10 text-destructive border-destructive/30";
  return "bg-secondary text-secondary-foreground border-border";
}

function docReviewStatusT(
  t: TFunction,
  status: DocReviewItemResponse["reviewStatus"],
  missing: boolean,
) {
  if (missing) return t("status.docReview.awaitingUpload");
  if (status === "approved") return t("status.docReview.approved");
  if (status === "rejected") return t("status.docReview.needsUpdate");
  return t("status.docReview.pendingReview");
}

interface DocumentReviewPanelProps {
  items: DocReviewItemResponse[];
  loading?: boolean;
  error?: string | null;
  reviewingItemId?: string | null;
  onReview: (payload: {
    itemType: "file" | "field";
    itemId: number;
    action: "approve" | "reject";
    note?: string;
    rejectionReason?: string;
    expiresAt?: string | null;
  }) => void;
  onSendReminder?: () => void;
  sendingReminder?: boolean;
  reminderError?: string | null;
  reminderSuccess?: string | null;
}

export default function DocumentReviewPanel({
  items,
  loading,
  error,
  reviewingItemId,
  onReview,
  onSendReminder,
  sendingReminder,
  reminderError,
  reminderSuccess,
}: DocumentReviewPanelProps) {
  const { t } = useAppLocale();
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [expiryByItemId, setExpiryByItemId] = useState<Record<string, string>>(
    {},
  );

  if (loading) {
    return <DocumentReviewSkeleton rows={3} />;
  }
  if (error) {
    return <AdminErrorMessage error={error} />;
  }
  if (items.length === 0) {
    return (
      <AdminEmptyState
        icon={<FileText className="h-5 w-5" />}
        title={t("admin.documents.emptyTitle")}
        description={t("admin.documents.emptyDescription")}
      />
    );
  }

  const missingCount = countMissingDocReviewItems(items);
  const pendingSubmittedCount = countSubmittedPendingDocReviewItems(items);

  return (
    <div className="space-y-3">
      {missingCount > 0 && onSendReminder && (
        <div className="rounded-xl border border-border bg-muted/40 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-foreground">
                {t("admin.documents.missingNotUploaded", { count: missingCount })}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("admin.documents.approveRejectHint")}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              disabled={sendingReminder}
              onClick={onSendReminder}
              className="shrink-0"
            >
              {sendingReminder ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Mail className="mr-2 h-4 w-4" />
              )}
              {t("admin.documents.sendReminderEmail")}
            </Button>
          </div>
          {reminderSuccess && (
            <p className="mt-2 text-xs font-medium text-accent">{reminderSuccess}</p>
          )}
          {reminderError && (
            <p className="mt-2 text-xs text-destructive">{reminderError}</p>
          )}
        </div>
      )}

      {items.map((item) => {
        const missing = isDocReviewItemMissing(item);
        const submitted = isDocReviewItemSubmitted(item);
        const canReview = canReviewDocReviewItemId(item.id) && submitted;
        const numericId = Number(item.id.split(":")[1]);
        const busy = reviewingItemId === item.id;
        const isRejecting = rejectingId === item.id;

        return (
          <div
            key={item.id}
            className={cn(
              "rounded-xl border p-4 transition-colors",
              missing
                ? "border-dashed border-border bg-muted/20"
                : submitted && item.reviewStatus === "pending"
                  ? "border-primary/20 bg-primary/[0.03]"
                  : "border-border bg-background/80",
            )}
          >
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                  missing ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary",
                )}
              >
                {missing ? (
                  <Upload className="h-4 w-4" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      {item.fieldLabel}
                      {item.isRequired && (
                        <span className="ml-1 text-destructive">*</span>
                      )}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {item.stepTitle || t("admin.documents.preCheckoutFallback")}
                      {item.type === "file" && item.fileName
                        ? ` · ${item.fileName}`
                        : ""}
                    </p>
                  </div>
                  <Badge
                    className={`shrink-0 border ${reviewBadgeClass(item.reviewStatus, missing)}`}
                  >
                    {docReviewStatusT(t, item.reviewStatus, missing)}
                  </Badge>
                </div>

                {missing && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {t("admin.documents.waitingForUpload")}
                  </p>
                )}

                {item.type === "field" && item.fieldValue && (
                  <p className="mt-2 rounded-lg bg-muted/50 px-2.5 py-2 text-xs text-foreground">
                    {item.fieldValue}
                  </p>
                )}

                {item.rejectionReason && submitted && (
                  <p className="mt-2 flex items-start gap-1.5 text-xs text-destructive">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {item.rejectionReason}
                  </p>
                )}

                {item.type === "file" && item.filePath && (
                  <a
                    href={toPublicCdnUrl(item.filePath)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    {t("admin.documents.viewUploadedFile")}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}

                {canReview && isRejecting ? (
                  <div className="mt-3 space-y-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3">
                    <Textarea
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder={t("admin.documents.rejectPlaceholder")}
                      rows={2}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={!rejectReason.trim() || busy}
                        onClick={() => {
                          onReview({
                            itemType: item.type,
                            itemId: numericId,
                            action: "reject",
                            rejectionReason: rejectReason.trim(),
                          });
                          setRejectingId(null);
                          setRejectReason("");
                        }}
                      >
                        {busy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          t("admin.documents.sendRejection")
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setRejectingId(null);
                          setRejectReason("");
                        }}
                      >
                        {t("common.cancel")}
                      </Button>
                    </div>
                  </div>
                ) : canReview ? (
                  <div className="mt-3 space-y-2">
                    {item.type === "file" ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="text-xs text-muted-foreground">
                          {t("admin.documents.docExpires")}
                        </label>
                        <Input
                          type="date"
                          className="h-8 w-[150px]"
                          value={
                            expiryByItemId[item.id] ??
                            item.expiresAt ??
                            ""
                          }
                          onChange={(e) =>
                            setExpiryByItemId((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                        />
                        {item.expiresAt ? (
                          <span className="text-[11px] text-muted-foreground">
                            {t("admin.documents.currentExpiry", {
                              date: item.expiresAt,
                            })}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={busy || item.reviewStatus === "approved"}
                      onClick={() => {
                        const expiresAt =
                          item.type === "file"
                            ? expiryByItemId[item.id] ||
                              item.expiresAt ||
                              undefined
                            : undefined;
                        onReview({
                          itemType: item.type,
                          itemId: numericId,
                          action: "approve",
                          expiresAt: expiresAt || undefined,
                        });
                      }}
                    >
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Check className="mr-1.5 h-3.5 w-3.5" />
                          {t("admin.documents.approve")}
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || item.reviewStatus === "rejected"}
                      onClick={() => setRejectingId(item.id)}
                    >
                      <X className="mr-1.5 h-3.5 w-3.5" />
                      {t("admin.documents.reject")}
                    </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}

      {pendingSubmittedCount > 0 && (
        <p className="text-xs text-muted-foreground">
          {t("admin.documents.readyForReview", {
            count: pendingSubmittedCount,
          })}
        </p>
      )}
    </div>
  );
}
