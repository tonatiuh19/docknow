import { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useAppLocale } from "@/i18n/useAppLocale";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { LocationTreeCountry } from "@shared/api";

export type LocationValue = { country: string; state: string; city: string };
export const EMPTY_LOCATION: LocationValue = { country: "", state: "", city: "" };

/** Radix Select rejects "" as an item value: these sentinels stand for "any". */
const ANY = "__any__";
const NO_STATE = "__none__";

interface LocationCascadeFilterProps {
  tree: LocationTreeCountry[] | undefined;
  value: LocationValue;
  onChange: (value: LocationValue) => void;
  triggerClassName?: string;
}


/**
 * Country → State/Province → City, each list short and with marina counts.
 * Countries without states (e.g. Grenada) skip straight to the city list.
 */
export default function LocationCascadeFilter({ tree, value, onChange, triggerClassName }: LocationCascadeFilterProps) {
  const { t, appLocale } = useAppLocale();
  const count = (n: number) => new Intl.NumberFormat(appLocale).format(n);
  const country = useMemo(() => tree?.find((c) => c.country === value.country), [tree, value.country]);
  const hasStates = !!country && country.states.some((s) => s.code);
  const state = useMemo(() => country?.states.find((s) => s.code === value.state), [country, value.state]);
  // Countries without states: their cities live under the single "" state.
  const cityParent = hasStates ? state : country?.states[0];

  return (
    <div className="space-y-2">
      <Select
        value={value.country || ANY}
        onValueChange={(v) => onChange({ country: v === ANY ? "" : v, state: "", city: "" })}
      >
        <SelectTrigger className={triggerClassName} aria-label={t("common.locationFilter.country")}>
          <SelectValue placeholder={t("common.locationFilter.allCountries")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>{t("common.locationFilter.allCountries")}</SelectItem>
          {tree?.filter((c) => c.country.trim()).map((c) => (
            <SelectItem key={c.country} value={c.country}>
              {c.country} <span className="text-muted-foreground">({count(c.count)})</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <AnimatePresence initial={false}>
        {country && hasStates && (
          <motion.div key="state" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
            <Select
              value={value.state || ANY}
              onValueChange={(v) => onChange({ ...value, state: v === ANY ? "" : v === NO_STATE ? "" : v, city: "" })}
            >
              <SelectTrigger className={triggerClassName} aria-label={t("common.locationFilter.state")}>
                <SelectValue placeholder={t("common.locationFilter.allStates")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>{t("common.locationFilter.allStates")}</SelectItem>
                {country.states
                  .filter((s) => s.code.trim())
                  .map((s) => (
                    <SelectItem key={s.code} value={s.code}>
                      {s.name} <span className="text-muted-foreground">({count(s.count)})</span>
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </motion.div>
        )}

        {cityParent && (!hasStates || state) && (
          <motion.div key="city" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
            <Select value={value.city || ANY} onValueChange={(v) => onChange({ ...value, city: v === ANY ? "" : v })}>
              <SelectTrigger className={triggerClassName} aria-label={t("common.locationFilter.city")}>
                <SelectValue placeholder={t("common.locationFilter.allCities")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>{t("common.locationFilter.allCities")}</SelectItem>
                {cityParent.cities
                  .filter((c) => c.city.trim())
                  .map((c) => (
                    <SelectItem key={c.city} value={c.city}>
                      {c.city} <span className="text-muted-foreground">({count(c.count)})</span>
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
