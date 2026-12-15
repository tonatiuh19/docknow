import { useEffect, useState } from "react";
import { Minus, Plus, Ship } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useGuestLocale } from "@/i18n/useGuestLocale";
import { metersToUnit, unitToMeters, type LengthUnit } from "@/lib/discoverFilters";
import { cn } from "@/lib/utils";

const UNIT_KEY = "docknow.boatUnit";

/** ft for English, m for Spanish, unless the visitor switched (remembered per browser). */
export function useLengthUnit(appLocale: string): [LengthUnit, (u: LengthUnit) => void] {
  const [unit, setUnit] = useState<LengthUnit>(() => {
    try {
      const saved = window.localStorage.getItem(UNIT_KEY);
      if (saved === "ft" || saved === "m") return saved;
    } catch {
      // storage unavailable: fall back to the language default
    }
    return appLocale.startsWith("es") ? "m" : "ft";
  });
  const save = (u: LengthUnit) => {
    setUnit(u);
    try {
      window.localStorage.setItem(UNIT_KEY, u);
    } catch {
      // not remembered, still applied
    }
  };
  return [unit, save];
}

interface StepperProps {
  label: string;
  /** Meters; 0 = any. */
  valueM: number;
  onChange: (meters: number) => void;
  unit: LengthUnit;
  unitLabel: string;
  step: number;
  max: number;
}

/** − [value] + with free typing; the text is kept while focused so "2." can become "2.5". */
function SizeStepper({ label, valueM, onChange, unit, unitLabel, step, max }: StepperProps) {
  const { t } = useGuestLocale();
  const shown = valueM > 0 ? metersToUnit(valueM, unit) : 0;
  const [text, setText] = useState(shown ? String(shown) : "");
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(shown ? String(shown) : "");
  }, [shown, focused]);

  const commit = (v: number) => onChange(v > 0 ? unitToMeters(Math.min(max, v), unit) : 0);
  const bump = (dir: 1 | -1) => commit(Math.max(0, Math.round((shown + dir * step) / step) * step));
  const btn =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-navy-100 bg-background text-foreground transition-all hover:border-primary hover:text-primary active:scale-90 disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <button type="button" className={btn} onClick={() => bump(-1)} disabled={shown <= 0} aria-label={t("site.discover.filters.boat.decrease", { label })}>
          <Minus className="h-3.5 w-3.5" />
        </button>
        <div className={cn("relative w-[4.75rem]", shown > 0 && "text-primary")}>
          <input
            type="text"
            inputMode="decimal"
            aria-label={label}
            value={text}
            placeholder={t("site.discover.filters.any")}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => {
              const raw = e.target.value.replace(",", ".");
              if (!/^\d{0,3}(\.\d?)?$/.test(raw)) return;
              setText(raw);
              const n = Number(raw);
              commit(Number.isFinite(n) ? n : 0);
            }}
            className="h-9 w-full rounded-lg border border-navy-100 bg-background pr-7 text-center text-sm font-semibold text-foreground placeholder:font-normal placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{unitLabel}</span>
        </div>
        <button type="button" className={btn} onClick={() => bump(1)} disabled={shown >= max} aria-label={t("site.discover.filters.boat.increase", { label })}>
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

interface BoatSizeFieldsProps {
  lengthM: number;
  draftM: number;
  onChange: (next: { lengthM: number; draftM: number }) => void;
  /** From useLengthUnit(), lifted so chips and fields show the same unit. */
  unit: LengthUnit;
  onUnitChange: (unit: LengthUnit) => void;
}

/** "Your boat": length + draft with a ft/m switch. Values reach the API in meters. */
export default function BoatSizeFields({ lengthM, draftM, onChange, unit, onUnitChange: setUnit }: BoatSizeFieldsProps) {
  const { t } = useGuestLocale();
  const unitLabel = t(`site.discover.filters.boat.${unit}`);

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-bold text-navy-900">
            <Ship className="h-4 w-4 text-primary" />
            {t("site.discover.filters.boat.title")}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{t("site.discover.filters.boat.hint")}</p>
        </div>
        <ToggleGroup
          type="single"
          size="sm"
          value={unit}
          onValueChange={(v) => (v === "ft" || v === "m") && setUnit(v)}
          aria-label={t("site.discover.filters.boat.units")}
          className="shrink-0 rounded-lg bg-muted p-0.5"
        >
          {(["ft", "m"] as const).map((u) => (
            <ToggleGroupItem
              key={u}
              value={u}
              className="h-7 rounded-md px-2.5 text-xs font-semibold data-[state=on]:bg-background data-[state=on]:text-primary data-[state=on]:shadow-sm"
            >
              {t(`site.discover.filters.boat.${u}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <SizeStepper
        label={t("site.discover.filters.boat.length")}
        valueM={lengthM}
        onChange={(m) => onChange({ lengthM: m, draftM })}
        unit={unit}
        unitLabel={unitLabel}
        step={unit === "ft" ? 5 : 1}
        max={unit === "ft" ? 500 : 150}
      />
      <SizeStepper
        label={t("site.discover.filters.boat.draft")}
        valueM={draftM}
        onChange={(m) => onChange({ lengthM, draftM: m })}
        unit={unit}
        unitLabel={unitLabel}
        step={unit === "ft" ? 1 : 0.5}
        max={unit === "ft" ? 60 : 20}
      />
    </div>
  );
}
