import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useGuestLocale } from "@/i18n/useGuestLocale";

export interface ActiveFilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

interface ActiveFilterChipsProps {
  chips: ActiveFilterChip[];
  onClearAll: () => void;
}

/** What is narrowing the results, each removable in one tap (also visible on mobile above the cards). */
export default function ActiveFilterChips({ chips, onClearAll }: ActiveFilterChipsProps) {
  const { t } = useGuestLocale();
  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <AnimatePresence initial={false}>
        {chips.map((chip) => (
          <motion.button
            key={chip.key}
            type="button"
            layout
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ type: "spring", stiffness: 500, damping: 32 }}
            onClick={chip.onRemove}
            aria-label={t("site.discover.filters.chips.remove", { label: chip.label })}
            className="group flex max-w-full items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 py-1.5 pl-3 pr-2 text-xs font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-primary/10"
          >
            <span className="truncate">{chip.label}</span>
            <X className="h-3.5 w-3.5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100" />
          </motion.button>
        ))}
      </AnimatePresence>
      <button
        type="button"
        onClick={onClearAll}
        className="px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
      >
        {t("site.discover.filters.clearAll")}
      </button>
    </div>
  );
}
