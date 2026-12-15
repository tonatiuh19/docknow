import { motion } from "framer-motion";
import { AlertTriangle, Anchor, RotateCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGuestLocale } from "@/i18n/useGuestLocale";
import type { ActiveFilterChip } from "@/components/discover/ActiveFilterChips";

interface DiscoverEmptyStateProps {
  variant: "empty" | "error";
  /** Filters to suggest removing (empty variant). */
  chips?: ActiveFilterChip[];
  onClearAll?: () => void;
  onRetry?: () => void;
}

/** Sonar-style rings around the icon: calm motion so the "nothing here" moment still feels alive. */
function Sonar({ error }: { error: boolean }) {
  const ring = error ? "border-destructive/30" : "border-primary/30";
  return (
    <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className={`absolute inset-0 rounded-full border-2 ${ring}`}
          initial={{ scale: 0.5, opacity: 0.8 }}
          animate={{ scale: 1.6, opacity: 0 }}
          transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8, ease: "easeOut" }}
        />
      ))}
      <span
        className={`relative flex h-16 w-16 items-center justify-center rounded-full ${
          error ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
        }`}
      >
        {error ? <AlertTriangle className="h-7 w-7" /> : <Anchor className="h-7 w-7" />}
      </span>
    </div>
  );
}

/** No results (with one-tap ways out) or a failed search (with retry). Spans the whole results grid. */
export default function DiscoverEmptyState({ variant, chips = [], onClearAll, onRetry }: DiscoverEmptyStateProps) {
  const { t } = useGuestLocale();
  const error = variant === "error";
  return (
    <motion.div
      role={error ? "alert" : "status"}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="col-span-full rounded-2xl border border-dashed border-navy-100 bg-card px-6 py-14 text-center"
    >
      <Sonar error={error} />
      <h3 className="mt-6 text-xl font-bold text-navy-900">
        {error ? t("site.discover.results.error.title") : t("site.discover.results.empty.title")}
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        {error ? t("site.discover.results.error.body") : t("site.discover.results.empty.body")}
      </p>

      {!error && chips.length > 0 && (
        <div className="mx-auto mt-6 max-w-lg">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t("site.discover.results.empty.tryRemoving")}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {chips.slice(0, 6).map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onRemove}
                aria-label={t("site.discover.filters.chips.remove", { label: chip.label })}
                className="group flex max-w-full items-center gap-1.5 rounded-full border border-navy-100 bg-background py-1.5 pl-3 pr-2 text-xs font-semibold text-foreground transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
              >
                <span className="truncate">{chip.label}</span>
                <X className="h-3.5 w-3.5 shrink-0 opacity-50 group-hover:opacity-100" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-7 flex flex-wrap justify-center gap-2">
        {error && onRetry && (
          <Button type="button" onClick={onRetry} className="rounded-xl">
            <RotateCw className="mr-2 h-4 w-4" />
            {t("site.discover.results.error.retry")}
          </Button>
        )}
        {!error && onClearAll && chips.length > 0 && (
          <Button type="button" onClick={onClearAll} className="rounded-xl">
            {t("site.discover.results.empty.clearAll")}
          </Button>
        )}
      </div>
    </motion.div>
  );
}
