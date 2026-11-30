import { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  ClipboardCheck,
  DollarSign,
  Download,
  Eye,
  FileText,
  Filter,
  LifeBuoy,
  Plus,
  Search,
  Ship,
  Users,
  type LucideIcon,
} from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import MetaHelmet from "@/components/MetaHelmet";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppLocale } from "@/i18n/useAppLocale";
import { selectSelectedPortalMarina } from "@/store/slices/hostPortalSlice";
import {
  addReportRule,
  exportHostReportCsv,
  fetchHostReportCatalog,
  fetchHostReportQuery,
  removeReportRule,
  setReportCombinator,
  setReportId,
  setReportPage,
  setReportQuickFilters,
  setReportSort,
  setShowQueryBuilder,
  updateReportRule,
} from "@/store/slices/adminReportsSlice";
import {
  operatorsForFieldType,
  type HostReportFieldType,
  type HostReportFilterOp,
  type HostReportId,
  type HostReportQueryRule,
} from "@shared/reports";
import { cn } from "@/lib/utils";

const REPORT_ICONS: Record<string, LucideIcon> = {
  calendar: Calendar,
  dollar: DollarSign,
  users: Users,
  eye: Eye,
  ship: Ship,
  clipboard: ClipboardCheck,
  file: FileText,
  lifeBuoy: LifeBuoy,
};

function formatCell(
  value: unknown,
  type: HostReportFieldType,
  formatAdminDate: (v: string) => string,
  yesLabel: string,
  noLabel: string,
): string {
  if (value === null || value === undefined || value === "") return "—";
  if (type === "boolean") {
    return Number(value) === 1 || value === true ? yesLabel : noLabel;
  }
  if (type === "date" || type === "datetime") {
    try {
      return formatAdminDate(String(value));
    } catch {
      return String(value);
    }
  }
  return String(value);
}

const emptyRule = (field: string, type: HostReportFieldType): HostReportQueryRule => {
  const ops = operatorsForFieldType(type);
  return { field, op: ops[0] || "eq", value: "", valueTo: "" };
};

export default function AdminReports() {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const selectedMarina = useAppSelector(selectSelectedPortalMarina);
  const {
    catalog,
    exportMaxRows,
    reportId,
    startDate,
    endDate,
    status,
    q,
    combinator,
    rules,
    sortBy,
    sortDir,
    page,
    rows,
    pagination,
    isLoading,
    isExporting,
    error,
    showQueryBuilder,
  } = useAppSelector((state) => state.adminReports);

  const [searchInput, setSearchInput] = useState(q);
  const didMountSearch = useRef(false);
  const marinaId = selectedMarina?.id ?? null;

  const activeReport = useMemo(
    () => catalog.find((r) => r.id === reportId) || catalog[0],
    [catalog, reportId],
  );

  useEffect(() => {
    dispatch(fetchHostReportCatalog());
  }, [dispatch]);

  useEffect(() => {
    if (!marinaId || !activeReport) return;
    let abortCurrent: (() => void) | undefined;
    const timer = setTimeout(() => {
      const promise = dispatch(fetchHostReportQuery());
      abortCurrent = () => promise.abort();
    }, 300);
    return () => {
      clearTimeout(timer);
      abortCurrent?.();
    };
  }, [
    dispatch,
    marinaId,
    reportId,
    startDate,
    endDate,
    status,
    q,
    combinator,
    rules,
    sortBy,
    sortDir,
    page,
    activeReport?.id,
  ]);

  useEffect(() => {
    setSearchInput(q);
  }, [reportId]);

  useEffect(() => {
    if (!didMountSearch.current) {
      didMountSearch.current = true;
      return;
    }
    const timer = setTimeout(() => {
      dispatch(setReportQuickFilters({ q: searchInput }));
    }, 300);
    return () => clearTimeout(timer);
  }, [dispatch, searchInput]);

  const columns = useMemo<DataGridColumn<Record<string, unknown>>[]>(() => {
    if (!activeReport) return [];
    const yesLabel = t("common.yes");
    const noLabel = t("common.no");
    return activeReport.columns.map((col) => ({
      key: col.key,
      label: t(col.labelKey),
      sortable: col.sortable === true,
      render: (row) =>
        formatCell(row[col.key], col.type, formatAdminDate, yesLabel, noLabel),
    }));
  }, [activeReport, t, formatAdminDate]);

  const filterableColumns = useMemo(
    () => (activeReport?.columns || []).filter((c) => c.filterable !== false),
    [activeReport],
  );

  const quick = activeReport?.quickFilters || [];

  const handleSort = (key: string) => {
    dispatch(setReportSort({ sortBy: key }));
  };

  return (
    <AdminLayout>
      <MetaHelmet title={`${t("admin.reports.title")} | DockNow`} />
      <AdminPageHeader
        icon={FileText}
        title={t("admin.reports.title")}
        description={t("admin.reports.description")}
        badge={
          selectedMarina ? (
            <Badge variant="outline" className="font-normal">
              {selectedMarina.name}
            </Badge>
          ) : null
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!marinaId || isLoading}
              onClick={() => dispatch(fetchHostReportQuery())}
            >
              <Search className="w-4 h-4 mr-2" />
              {t("admin.reports.runReport")}
            </Button>
            <Button
              type="button"
              disabled={!marinaId || isExporting || isLoading}
              onClick={() => dispatch(exportHostReportCsv())}
            >
              <Download className="w-4 h-4 mr-2" />
              {isExporting
                ? t("admin.reports.exporting")
                : t("admin.reports.exportCsv")}
            </Button>
          </div>
        }
      />

      {!marinaId && (
        <AdminErrorMessage error={t("admin.reports.marinaRequired")} />
      )}
      {error && <AdminErrorMessage error={error} />}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 mb-6">
        {catalog.map((report) => {
          const Icon = REPORT_ICONS[report.icon] || FileText;
          const selected = report.id === reportId;
          return (
            <button
              key={report.id}
              type="button"
              onClick={() => dispatch(setReportId(report.id as HostReportId))}
              className={cn(
                "text-left rounded-xl border p-3 transition-all",
                selected
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border bg-card hover:border-primary/40 hover:bg-accent/5",
              )}
            >
              <div className="flex items-center gap-2 mb-1">
                <Icon
                  className={cn(
                    "w-4 h-4",
                    selected ? "text-primary" : "text-muted-foreground",
                  )}
                />
                <span className="text-sm font-semibold text-foreground truncate">
                  {t(report.labelKey)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2">
                {t(report.descriptionKey)}
              </p>
            </button>
          );
        })}
      </div>

      <AdminSectionCard
        title={activeReport ? t(activeReport.labelKey) : t("admin.reports.title")}
        toolbar={
          <p className="text-xs text-muted-foreground">
            {t("admin.reports.exportCapHint", { max: exportMaxRows })}
          </p>
        }
      >
        <div className="flex flex-col gap-4 mb-4">
          <div className="flex flex-wrap items-end gap-3">
            {quick.includes("startDate") && (
              <div className="space-y-1.5">
                <Label htmlFor="report-start">{t("admin.reports.startDate")}</Label>
                <Input
                  id="report-start"
                  type="date"
                  value={startDate}
                  onChange={(e) =>
                    dispatch(setReportQuickFilters({ startDate: e.target.value }))
                  }
                  className="w-[160px]"
                />
              </div>
            )}
            {quick.includes("endDate") && (
              <div className="space-y-1.5">
                <Label htmlFor="report-end">{t("admin.reports.endDate")}</Label>
                <Input
                  id="report-end"
                  type="date"
                  value={endDate}
                  onChange={(e) =>
                    dispatch(setReportQuickFilters({ endDate: e.target.value }))
                  }
                  className="w-[160px]"
                />
              </div>
            )}
            {quick.includes("status") && activeReport?.statusEnumValues && (
              <div className="space-y-1.5">
                <Label>{t("admin.reports.status")}</Label>
                <Select
                  value={status || "__all__"}
                  onValueChange={(v) =>
                    dispatch(
                      setReportQuickFilters({
                        status: v === "__all__" ? "" : v,
                      }),
                    )
                  }
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder={t("admin.reports.allStatuses")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">
                      {t("admin.reports.allStatuses")}
                    </SelectItem>
                    {activeReport.statusEnumValues.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {quick.includes("q") && (
              <div className="space-y-1.5 flex-1 min-w-[180px]">
                <Label htmlFor="report-q">{t("admin.reports.searchPlaceholder")}</Label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="report-q"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder={t("admin.reports.searchPlaceholder")}
                    className="pl-9"
                  />
                </div>
              </div>
            )}
            <Button
              type="button"
              variant={showQueryBuilder ? "secondary" : "outline"}
              onClick={() => dispatch(setShowQueryBuilder(!showQueryBuilder))}
            >
              <Filter className="w-4 h-4 mr-2" />
              {showQueryBuilder
                ? t("admin.reports.hideQueryBuilder")
                : t("admin.reports.showQueryBuilder")}
            </Button>
          </div>

          {showQueryBuilder && (
            <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Label className="text-sm">{t("admin.reports.combinator")}</Label>
                  <Select
                    value={combinator}
                    onValueChange={(v) =>
                      dispatch(
                        setReportCombinator(v === "or" ? "or" : "and"),
                      )
                    }
                  >
                    <SelectTrigger className="w-[200px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="and">
                        {t("admin.reports.combinatorAnd")}
                      </SelectItem>
                      <SelectItem value="or">
                        {t("admin.reports.combinatorOr")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const first = filterableColumns[0];
                    if (!first) return;
                    dispatch(addReportRule(emptyRule(first.key, first.type)));
                  }}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  {t("admin.reports.addRule")}
                </Button>
              </div>

              {rules.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  {t("admin.reports.queryBuilder")}
                </p>
              )}

              {rules.map((rule, index) => {
                const col =
                  filterableColumns.find((c) => c.key === rule.field) ||
                  filterableColumns[0];
                const ops = col ? operatorsForFieldType(col.type) : [];
                const needsValue = !["is_null", "not_null"].includes(rule.op);
                const needsTo = rule.op === "between";
                return (
                  <div
                    key={`${rule.field}-${index}`}
                    className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-card p-3"
                  >
                    <div className="space-y-1 min-w-[140px]">
                      <Label className="text-xs">{t("admin.reports.field")}</Label>
                      <Select
                        value={rule.field}
                        onValueChange={(field) => {
                          const nextCol = filterableColumns.find(
                            (c) => c.key === field,
                          );
                          dispatch(
                            updateReportRule({
                              index,
                              rule: emptyRule(
                                field,
                                nextCol?.type || "string",
                              ),
                            }),
                          );
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {filterableColumns.map((c) => (
                            <SelectItem key={c.key} value={c.key}>
                              {t(c.labelKey)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1 min-w-[140px]">
                      <Label className="text-xs">{t("admin.reports.operator")}</Label>
                      <Select
                        value={rule.op}
                        onValueChange={(op) =>
                          dispatch(
                            updateReportRule({
                              index,
                              rule: {
                                ...rule,
                                op: op as HostReportFilterOp,
                              },
                            }),
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ops.map((op) => (
                            <SelectItem key={op} value={op}>
                              {t(`admin.reports.operators.${op}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {needsValue && (
                      <div className="space-y-1 min-w-[120px] flex-1">
                        <Label className="text-xs">{t("admin.reports.value")}</Label>
                        {col?.type === "enum" && col.enumValues ? (
                          <Select
                            value={String(rule.value ?? "")}
                            onValueChange={(value) =>
                              dispatch(
                                updateReportRule({
                                  index,
                                  rule: { ...rule, value },
                                }),
                              )
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {col.enumValues.map((v) => (
                                <SelectItem key={v} value={v}>
                                  {v}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : col?.type === "boolean" ? (
                          <Select
                            value={String(rule.value ?? "")}
                            onValueChange={(value) =>
                              dispatch(
                                updateReportRule({
                                  index,
                                  rule: { ...rule, value },
                                }),
                              )
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="1">{t("common.yes")}</SelectItem>
                              <SelectItem value="0">{t("common.no")}</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Input
                            type={
                              col?.type === "number"
                                ? "number"
                                : col?.type === "date" || col?.type === "datetime"
                                  ? "date"
                                  : "text"
                            }
                            value={rule.value == null ? "" : String(rule.value)}
                            onChange={(e) =>
                              dispatch(
                                updateReportRule({
                                  index,
                                  rule: { ...rule, value: e.target.value },
                                }),
                              )
                            }
                          />
                        )}
                      </div>
                    )}
                    {needsTo && (
                      <div className="space-y-1 min-w-[120px]">
                        <Label className="text-xs">{t("admin.reports.valueTo")}</Label>
                        <Input
                          type={
                            col?.type === "number"
                              ? "number"
                              : col?.type === "date" || col?.type === "datetime"
                                ? "date"
                                : "text"
                          }
                          value={
                            rule.valueTo == null ? "" : String(rule.valueTo)
                          }
                          onChange={(e) =>
                            dispatch(
                              updateReportRule({
                                index,
                                rule: { ...rule, valueTo: e.target.value },
                              }),
                            )
                          }
                        />
                      </div>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => dispatch(removeReportRule(index))}
                    >
                      {t("admin.reports.removeRule")}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <DataGrid
          data={rows}
          columns={columns}
          rowKey={(row) =>
            String(
              row.id ??
                row.booking_id ??
                row.submission_id ??
                row.ticket_number ??
                row.slip_number ??
                row.date ??
                JSON.stringify(row).slice(0, 64),
            )
          }
          sortBy={sortBy}
          sortDir={sortDir}
          onSort={handleSort}
          pagination={pagination}
          onPageChange={(p) => dispatch(setReportPage(p))}
          isLoading={isLoading || !marinaId}
          emptyMessage={t("admin.reports.noRows")}
        />
      </AdminSectionCard>
    </AdminLayout>
  );
}
