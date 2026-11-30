import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Upload,
  Download,
  ChevronLeft,
  ChevronRight,
  Loader2,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppLocale } from "@/i18n/useAppLocale";
import { fetchHostMarinasForBookings } from "@/store/slices/adminBookingsSlice";
import { fetchHostClients } from "@/store/slices/adminClientsSlice";
import {
  closeHostClientImportWizard,
  commitHostClientImport,
  downloadHostClientImportTemplate,
  setHostClientImportMarinaId,
  setHostClientImportSearchQuery,
  setHostClientImportSendWelcome,
  setHostClientImportStep,
  setHostClientImportTableFilter,
  validateHostClientImport,
} from "@/store/slices/hostClientImportSlice";
import BulkImportSummaryCards from "@/components/bulk-import/BulkImportSummaryCards";
import { BulkImportTableSkeleton } from "@/components/ui/page-skeletons";
import BulkImportPreviewTable from "@/components/bulk-import/BulkImportPreviewTable";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  BULK_IMPORT_ACK_THRESHOLD,
  buildCommitResultsCsv,
  buildPreviewReportCsv,
  downloadTextFile,
} from "@shared/bulkImport";

export default function BulkImportWizard() {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [ackChecked, setAckChecked] = useState(false);

  const stepLabels = useMemo(
    () => [
      t("admin.clients.bulkImport.steps.getStarted"),
      t("admin.clients.bulkImport.steps.upload"),
      t("admin.clients.bulkImport.steps.review"),
      t("admin.clients.bulkImport.steps.confirm"),
      t("admin.clients.bulkImport.steps.results"),
    ],
    [t],
  );

  const {
    wizardOpen,
    wizardStep,
    marinaId,
    preview,
    commitResult,
    sendWelcomeEmails,
    validating,
    committing,
    downloadingTemplate,
    error,
    tableFilter,
    searchQuery,
  } = useAppSelector((state) => state.hostClientImport);
  const marinas = useAppSelector((state) => state.adminBookings.marinas);

  useEffect(() => {
    if (wizardOpen) dispatch(fetchHostMarinasForBookings());
  }, [dispatch, wizardOpen]);

  const rowCounts = useMemo(() => {
    const rows = preview?.previewRows ?? [];
    return {
      all: rows.length,
      ready: rows.filter((row) => row.status === "will_create").length,
      skipped: rows.filter((row) => row.status === "skipped").length,
      error: rows.filter((row) => row.status === "error").length,
    };
  }, [preview?.previewRows]);

  const needsAck = (preview?.willCreateCount ?? 0) > BULK_IMPORT_ACK_THRESHOLD;
  const canContinueFromReview = (preview?.willCreateCount ?? 0) > 0;
  const canConfirm =
    canContinueFromReview && (!needsAck || ackChecked) && !committing;

  const handleClose = () => {
    dispatch(closeHostClientImportWizard());
    setSelectedFile(null);
    setAckChecked(false);
  };

  const processFile = useCallback(
    (file: File) => {
      if (!file.name.toLowerCase().endsWith(".csv")) return;
      if (!marinaId) return;
      setSelectedFile(file);
      dispatch(
        validateHostClientImport({
          file,
          marinaId: Number(marinaId),
        }),
      );
    },
    [dispatch, marinaId],
  );

  const onDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleDownloadErrorReport = () => {
    if (!preview?.previewRows?.length) return;
    const csv = buildPreviewReportCsv(preview.previewRows);
    downloadTextFile(`import-errors-${preview.fileName ?? "report"}.csv`, csv);
  };

  const handleDownloadResults = () => {
    if (!commitResult?.results?.length) return;
    const csv = buildCommitResultsCsv(commitResult.results);
    downloadTextFile(
      `import-results-${preview?.fileName ?? "report"}.csv`,
      csv,
    );
  };

  const handleCommit = async () => {
    if (!preview?.jobId) return;
    try {
      await dispatch(
        commitHostClientImport({
          jobId: preview.jobId,
          sendWelcomeEmails,
        }),
      ).unwrap();
      dispatch(fetchHostClients());
    } catch {
      // Error is stored in Redux and shown in the banner.
    }
  };

  return (
    <Dialog open={wizardOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent
        className={cn(
          "flex max-h-[95vh] flex-col gap-0 overflow-hidden p-0",
          "w-[min(100vw-1rem,48rem)] sm:max-w-3xl",
          "max-md:h-[100dvh] max-md:max-h-[100dvh] max-md:w-full max-md:rounded-none",
        )}
      >
        <DialogHeader className="shrink-0 border-b border-border px-5 py-4 sm:px-6">
          <DialogTitle>{t("admin.clients.bulkImport.title")}</DialogTitle>
          <DialogDescription>
            {t("admin.clients.bulkImport.description")}
          </DialogDescription>
          <div className="mt-3 flex gap-1 overflow-x-auto pb-1">
            {stepLabels.map((label, index) => (
              <div
                key={label}
                className={cn(
                  "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium",
                  wizardStep === index
                    ? "bg-primary text-primary-foreground"
                    : wizardStep > index
                      ? "bg-accent/15 text-accent"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {index + 1}. {label}
              </div>
            ))}
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <AdminErrorMessage error={error} />
            </div>
          )}

          {wizardStep === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div>
                <Label>{t("admin.clients.bulkImport.marina")}</Label>
                <Select
                  value={marinaId}
                  onValueChange={(value) =>
                    dispatch(setHostClientImportMarinaId(value))
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder={t("admin.clients.bulkImport.selectMarina")} />
                  </SelectTrigger>
                  <SelectContent>
                    {marinas.map((marina) => (
                      <SelectItem key={marina.id} value={String(marina.id)}>
                        {marina.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-3">
                <div className="flex items-center gap-2 font-semibold">
                  <FileSpreadsheet className="h-5 w-5 text-primary" />
                  {t("admin.clients.bulkImport.templateTitle")}
                </div>
                <p className="text-sm text-muted-foreground">
                  {t("admin.clients.bulkImport.templateDescription")}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  disabled={downloadingTemplate}
                  onClick={() => dispatch(downloadHostClientImportTemplate())}
                >
                  {downloadingTemplate ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="mr-2 h-4 w-4" />
                  )}
                  {t("admin.clients.bulkImport.downloadTemplate")}
                </Button>
              </div>
              <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
                <li>{t("admin.clients.bulkImport.rules.skipExisting")}</li>
                <li>{t("admin.clients.bulkImport.rules.maxRows")}</li>
                <li>{t("admin.clients.bulkImport.rules.optionalColumns")}</li>
              </ul>
            </motion.div>
          )}

          {wizardStep === 1 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                className={cn(
                  "flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-12 transition-colors",
                  dragOver
                    ? "border-primary bg-primary/5"
                    : "border-border bg-muted/30",
                )}
              >
                {validating ? (
                  <div className="w-full max-w-md space-y-3">
                    <BulkImportTableSkeleton rows={4} />
                    <p className="text-sm font-medium text-center">
                      {t("admin.clients.bulkImport.validating")}
                    </p>
                  </div>
                ) : (
                  <>
                    <Upload className="h-10 w-10 text-muted-foreground" />
                    <p className="text-sm font-medium text-center">
                      {t("admin.clients.bulkImport.dragDrop")}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedFile
                        ? selectedFile.name
                        : t("admin.clients.bulkImport.browse")}
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {t("admin.clients.bulkImport.chooseFile")}
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) processFile(file);
                      }}
                    />
                  </>
                )}
              </div>
            </motion.div>
          )}

          {wizardStep === 2 && preview && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <BulkImportSummaryCards
                willCreate={preview.willCreateCount}
                skipped={preview.skippedCount}
                errors={preview.errorCount}
                total={preview.rowCount}
              />
              {(preview.errorCount > 0 || preview.skippedCount > 0) && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">
                    {t("admin.clients.bulkImport.skippedErrorsHint")}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleDownloadErrorReport}
                  >
                    <Download className="mr-1 h-3.5 w-3.5" />
                    {t("admin.clients.bulkImport.downloadReport")}
                  </Button>
                </div>
              )}
              <BulkImportPreviewTable
                rows={preview.previewRows}
                filter={tableFilter}
                search={searchQuery}
                counts={rowCounts}
                onFilterChange={(filter) =>
                  dispatch(setHostClientImportTableFilter(filter))
                }
                onSearchChange={(query) =>
                  dispatch(setHostClientImportSearchQuery(query))
                }
              />
            </motion.div>
          )}

          {wizardStep === 3 && preview && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              <div className="rounded-xl border border-border bg-card p-4 space-y-1">
                <p className="font-semibold">
                  {t("admin.clients.bulkImport.readyToCreate", {
                    count: preview.willCreateCount,
                  })}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t("admin.clients.bulkImport.summarySkipped", {
                    skipped: preview.skippedCount,
                    errors: preview.errorCount,
                  })}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-4 py-3">
                <div>
                  <Label htmlFor="welcome-emails" className="font-medium">
                    {t("admin.clients.bulkImport.sendWelcomeEmails")}
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {t("admin.clients.bulkImport.sendWelcomeDescription")}
                  </p>
                </div>
                <Switch
                  id="welcome-emails"
                  checked={sendWelcomeEmails}
                  onCheckedChange={(value) =>
                    dispatch(setHostClientImportSendWelcome(value))
                  }
                />
              </div>
              {needsAck && (
                <label className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 p-3 text-sm cursor-pointer">
                  <Checkbox
                    checked={ackChecked}
                    onCheckedChange={(value) => setAckChecked(value === true)}
                    className="mt-0.5"
                  />
                  <span>
                    {t("admin.clients.bulkImport.confirmImportCount", {
                      count: preview.willCreateCount,
                    })}
                  </span>
                </label>
              )}
            </motion.div>
          )}

          {wizardStep === 4 && commitResult && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4 text-center py-4"
            >
              <CheckCircle2 className="mx-auto h-12 w-12 text-accent" />
              <h3 className="text-lg font-semibold">
                {t("admin.clients.bulkImport.importComplete")}
              </h3>
              <p className="text-sm text-muted-foreground">
                {t("admin.clients.bulkImport.importResults", {
                  created: commitResult.created_count ?? 0,
                  skipped: commitResult.skipped_count ?? 0,
                  errors: commitResult.error_count ?? 0,
                })}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadResults}
              >
                <Download className="mr-2 h-4 w-4" />
                {t("admin.clients.bulkImport.downloadResultsCsv")}
              </Button>
            </motion.div>
          )}
        </div>

        <div className="shrink-0 flex items-center justify-between gap-2 border-t border-border px-5 py-3 sm:px-6">
          <Button
            type="button"
            variant="ghost"
            disabled={wizardStep === 0 || wizardStep === 4 || committing}
            onClick={() =>
              dispatch(
                setHostClientImportStep(
                  Math.max(0, wizardStep - 1) as 0 | 1 | 2 | 3 | 4,
                ),
              )
            }
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            {t("common.back")}
          </Button>
          <div className="flex gap-2">
            {wizardStep < 4 && (
              <Button type="button" variant="outline" onClick={handleClose}>
                {t("common.cancel")}
              </Button>
            )}
            {wizardStep === 0 && (
              <Button
                type="button"
                disabled={!marinaId}
                onClick={() => dispatch(setHostClientImportStep(1))}
              >
                {t("common.next")}
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            )}
            {wizardStep === 2 && (
              <Button
                type="button"
                disabled={!canContinueFromReview}
                onClick={() => dispatch(setHostClientImportStep(3))}
              >
                {t("common.next")}
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            )}
            {wizardStep === 3 && (
              <Button
                type="button"
                disabled={!canConfirm}
                onClick={() => void handleCommit()}
              >
                {committing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                {t("admin.clients.bulkImport.confirmImport")}
              </Button>
            )}
            {wizardStep === 4 && (
              <Button type="button" onClick={handleClose}>
                {t("admin.clients.bulkImport.done")}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
