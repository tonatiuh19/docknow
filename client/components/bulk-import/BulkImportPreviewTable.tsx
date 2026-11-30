import { CheckCircle2, MinusCircle, XCircle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useAppLocale } from "@/i18n/useAppLocale";
import {
  filterPreviewRows,
  type BulkImportRowPreview,
  type BulkImportTableFilter,
} from "@shared/bulkImport";

function StatusIcon({ status }: { status: BulkImportRowPreview["status"] }) {
  if (status === "will_create")
    return <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" />;
  if (status === "skipped")
    return <MinusCircle className="h-4 w-4 shrink-0 text-muted-foreground" />;
  return <XCircle className="h-4 w-4 shrink-0 text-destructive" />;
}

interface BulkImportPreviewTableProps {
  rows: BulkImportRowPreview[];
  filter: BulkImportTableFilter;
  search: string;
  counts: { all: number; ready: number; skipped: number; error: number };
  onFilterChange: (f: BulkImportTableFilter) => void;
  onSearchChange: (q: string) => void;
}

export default function BulkImportPreviewTable({
  rows,
  filter,
  search,
  counts,
  onFilterChange,
  onSearchChange,
}: BulkImportPreviewTableProps) {
  const { t } = useAppLocale();
  const filtered = filterPreviewRows(rows, filter, search);

  const filters: { id: BulkImportTableFilter; label: string }[] = [
    { id: "all", label: t("admin.clients.bulkImport.preview.filters.all") },
    { id: "ready", label: t("status.bulkImport.willCreate") },
    { id: "skipped", label: t("status.bulkImport.skipped") },
    { id: "error", label: t("status.bulkImport.error") },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onFilterChange(item.id)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                filter === item.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80",
              )}
            >
              {item.label} ({counts[item.id]})
            </button>
          ))}
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("admin.clients.bulkImport.preview.searchPlaceholder")}
            className="pl-9"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>
      </div>

      <div className="hidden md:block rounded-lg border border-border">
        <ScrollArea className="max-h-[50vh]">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-muted/90 backdrop-blur">
              <tr className="text-left text-xs text-muted-foreground">
                <th className="px-3 py-2 font-medium w-10">
                  {t("admin.clients.bulkImport.preview.columns.row")}
                </th>
                <th className="px-3 py-2 font-medium w-8" />
                <th className="px-3 py-2 font-medium">
                  {t("admin.clients.bulkImport.preview.columns.name")}
                </th>
                <th className="px-3 py-2 font-medium">
                  {t("admin.clients.bulkImport.preview.columns.email")}
                </th>
                <th className="px-3 py-2 font-medium">
                  {t("admin.clients.bulkImport.preview.columns.phone")}
                </th>
                <th className="px-3 py-2 font-medium">
                  {t("admin.clients.bulkImport.preview.columns.message")}
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.row_number} className="border-t border-border">
                  <td className="px-3 py-2 text-muted-foreground">
                    {row.row_number}
                  </td>
                  <td className="px-3 py-2">
                    <StatusIcon status={row.status} />
                  </td>
                  <td className="px-3 py-2 font-medium">{row.display_name}</td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {row.email || "—"}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {row.phone || "—"}
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground max-w-[14rem] truncate">
                    {row.message || "—"}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-8 text-center text-sm text-muted-foreground"
                  >
                    {t("admin.clients.bulkImport.preview.empty")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </ScrollArea>
      </div>

      <div className="md:hidden space-y-2 max-h-[50vh] overflow-y-auto">
        {filtered.map((row) => (
          <div
            key={row.row_number}
            className="rounded-lg border border-border bg-card p-3 space-y-1"
          >
            <div className="flex items-center gap-2">
              <StatusIcon status={row.status} />
              <span className="font-medium text-sm">{row.display_name}</span>
              <span className="ml-auto text-xs text-muted-foreground">
                #{row.row_number}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {row.email || t("admin.clients.bulkImport.preview.noEmail")}
            </p>
            {row.message && (
              <p className="text-xs text-muted-foreground">{row.message}</p>
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-6">
            {t("admin.clients.bulkImport.preview.empty")}
          </p>
        )}
      </div>
    </div>
  );
}
