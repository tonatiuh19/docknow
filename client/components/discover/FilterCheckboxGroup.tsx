import { useState, type ComponentType } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useGuestLocale } from "@/i18n/useGuestLocale";
import { cn } from "@/lib/utils";

export interface FilterOption<V extends string | number> {
  value: V;
  label: string;
}

interface FilterCheckboxGroupProps<V extends string | number> {
  icon: ComponentType<{ className?: string }>;
  title: string;
  /** Unique per group: checkbox ids are `${idPrefix}-${value}`. */
  idPrefix: string;
  options: FilterOption<V>[];
  selected: V[];
  onToggle: (value: V) => void;
  /** Options shown before "Show all"; selected options always stay visible. */
  initialVisible?: number;
}

/** Multi-select filter section. Long lists collapse behind "Show all (N)" instead of being cut off. */
export default function FilterCheckboxGroup<V extends string | number>({
  icon: Icon,
  title,
  idPrefix,
  options,
  selected,
  onToggle,
  initialVisible = 6,
}: FilterCheckboxGroupProps<V>) {
  const { t } = useGuestLocale();
  const [expanded, setExpanded] = useState(false);
  if (options.length === 0) return null;
  const collapsible = options.length > initialVisible;
  const visible =
    expanded || !collapsible
      ? options
      : options.filter((o, i) => i < initialVisible || selected.includes(o.value));

  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2 text-sm font-bold text-navy-900">
        <Icon className="h-4 w-4 text-primary" />
        {title}
        {selected.length > 0 && (
          <span className="rounded-full bg-primary px-1.5 text-[11px] font-bold leading-5 text-primary-foreground">{selected.length}</span>
        )}
      </p>
      <div className="grid gap-2.5">
        <AnimatePresence initial={false}>
          {visible.map((o) => {
            const id = `${idPrefix}-${o.value}`;
            const checked = selected.includes(o.value);
            return (
              <motion.div
                key={id}
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2.5"
              >
                <Checkbox id={id} checked={checked} onCheckedChange={() => onToggle(o.value)} />
                <label
                  htmlFor={id}
                  className={cn("cursor-pointer text-sm leading-none transition-colors", checked ? "font-semibold text-foreground" : "text-navy-700")}
                >
                  {o.label}
                </label>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      {collapsible && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          {expanded ? t("site.discover.filters.showLess") : t("site.discover.filters.showAll", { count: options.length })}
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", expanded && "rotate-180")} />
        </button>
      )}
    </div>
  );
}
