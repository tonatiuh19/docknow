import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { Anchor, Building2, Globe2, Loader2, Map as MapIcon, MapPin, Search, Sparkles, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useGuestLocale } from "@/i18n/useGuestLocale";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchLocationSuggestions } from "@/store/slices/discoverySlice";
import { cn } from "@/lib/utils";
import type { LocationTreeCountry } from "@shared/api";

/** A picked place (exact country / state / city filters) or free text, never both. */
export interface LocationSearchValue {
  q: string;
  country: string;
  state: string;
  city: string;
}

interface LocationSearchProps {
  tree: LocationTreeCountry[] | undefined;
  value: LocationSearchValue;
  onChange: (value: LocationSearchValue) => void;
  /** Picking a marina by name opens it directly. */
  onSelectMarina: (slug: string) => void;
  className?: string;
}

const PLACE_ONLY = { q: "", country: "", state: "", city: "" };

/** Display name of a state code from the tree ("FL" → "Florida"). */
function stateName(tree: LocationTreeCountry[] | undefined, country: string, code: string) {
  return tree?.find((c) => c.country === country)?.states.find((s) => s.code === code)?.name || code;
}

/** Marina count for the current place, from the tree (null for free text / unknown). */
function placeCount(tree: LocationTreeCountry[] | undefined, v: LocationSearchValue): number | null {
  const c = tree?.find((x) => x.country === v.country);
  if (!c) return null;
  if (!v.state && !v.city) return c.count;
  const states = v.state ? c.states.filter((s) => s.code === v.state) : c.states;
  if (!v.city) return states[0]?.count ?? null;
  for (const s of states) {
    const city = s.cities.find((x) => x.city === v.city);
    if (city) return city.count;
  }
  return null;
}

export function locationLabel(tree: LocationTreeCountry[] | undefined, v: LocationSearchValue): string {
  if (v.city) return `${v.city}, ${v.state || v.country}`;
  if (v.state) return `${stateName(tree, v.country, v.state)}, ${v.country}`;
  if (v.country) return v.country;
  return v.q ? `“${v.q}”` : "";
}

function SuggestionRow({
  icon: Icon,
  title,
  subtitle,
  meta,
  highlight,
  spin,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  subtitle?: string;
  meta?: string;
  highlight?: boolean;
  spin?: boolean;
}) {
  return (
    <div className="flex w-full items-center gap-3">
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
          highlight ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
        )}
      >
        <Icon className={cn("h-4 w-4", spin && "animate-spin")} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-foreground">{title}</span>
        {subtitle && <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>}
      </span>
      {meta && <span className="shrink-0 text-xs font-medium text-muted-foreground">{meta}</span>}
    </div>
  );
}

/**
 * Discover "Where" box: one field instead of free text + Country/State/City selects that silently
 * contradicted each other. Suggestions come grouped (cities, states, countries, marinas) with counts;
 * picking a place sets exact filters, Enter on the first row searches the text.
 */
export default function LocationSearch({ tree, value, onChange, onSelectMarina, className }: LocationSearchProps) {
  const { t, appLocale } = useGuestLocale();
  const dispatch = useAppDispatch();
  const suggestions = useAppSelector((s) => s.discovery.suggestions);
  const loading = useAppSelector((s) => s.discovery.loading.suggestions);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const requestRef = useRef<{ abort: () => void } | null>(null);

  const fmt = (n: number) => new Intl.NumberFormat(appLocale).format(n);
  const marinas = (n: number) => t("site.discover.filters.where.marinaCount", { count: n, formatted: fmt(n) });
  const label = locationLabel(tree, value);
  const count = placeCount(tree, value);
  const trimmed = query.trim();

  // Reopen with the current free text so it can be refined.
  useEffect(() => {
    if (open) setQuery(value.q);
  }, [open, value.q]);

  // Debounced type-ahead; a newer keystroke aborts the request in flight.
  useEffect(() => {
    if (!open || trimmed.length < 2) return;
    const id = window.setTimeout(() => {
      requestRef.current?.abort();
      requestRef.current = dispatch(fetchLocationSuggestions(trimmed));
    }, 180);
    return () => window.clearTimeout(id);
  }, [trimmed, open, dispatch]);

  useEffect(() => () => requestRef.current?.abort(), []);

  /** Empty box: bookable cities first (what DockNow can actually sell), then every country. */
  const starters = useMemo(() => {
    const bookable: { city: string; state: string; stateName: string; country: string; bookable: number }[] = [];
    for (const c of tree ?? []) {
      for (const s of c.states) {
        for (const city of s.cities) {
          if (city.bookable > 0) bookable.push({ city: city.city, state: s.code, stateName: s.name, country: c.country, bookable: city.bookable });
        }
      }
    }
    return {
      bookable: bookable.sort((a, b) => b.bookable - a.bookable).slice(0, 5),
      countries: (tree ?? []).filter((c) => c.country.trim()),
    };
  }, [tree]);

  const pick = (next: LocationSearchValue) => {
    onChange(next);
    setOpen(false);
  };
  const showResults = trimmed.length >= 2 && !!suggestions;
  const hasMatches =
    !!suggestions &&
    suggestions.cities.length + suggestions.states.length + suggestions.countries.length + suggestions.marinas.length > 0;

  return (
    <div className={cn("relative", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={t("site.discover.filters.where.placeholder")}
            className={cn(
              "flex h-12 w-full items-center gap-2.5 rounded-xl border bg-navy-50/50 pl-3 pr-10 text-left transition-all",
              "hover:border-primary/40 hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              label ? "border-primary/30 bg-primary/5" : "border-navy-100",
              open && "border-primary/50 bg-background ring-2 ring-primary/15",
            )}
          >
            <MapPin className={cn("h-4 w-4 shrink-0", label ? "text-primary" : "text-muted-foreground")} />
            <span className="min-w-0 flex-1">
              {label ? (
                <>
                  <span className="block truncate text-sm font-semibold text-foreground">{label}</span>
                  {count != null && <span className="block truncate text-[11px] leading-tight text-muted-foreground">{marinas(count)}</span>}
                </>
              ) : (
                <span className="block truncate text-sm text-muted-foreground">{t("site.discover.filters.where.placeholder")}</span>
              )}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={6}
          className="w-[min(calc(100vw-2rem),24rem)] overflow-hidden rounded-2xl p-0 shadow-2xl"
        >
          <Command shouldFilter={false} loop>
            <CommandInput
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder={t("site.discover.filters.where.inputPlaceholder")}
              maxLength={80}
            />
            <CommandList className="max-h-[min(60vh,420px)]">
              {trimmed.length >= 2 && (
                <CommandGroup>
                  <CommandItem value={`q:${trimmed}`} onSelect={() => pick({ ...PLACE_ONLY, q: trimmed })}>
                    <SuggestionRow
                      icon={loading ? Loader2 : Search}
                      spin={loading}
                      title={t("site.discover.filters.where.searchFor", { query: trimmed })}
                    />
                  </CommandItem>
                </CommandGroup>
              )}

              {trimmed.length < 2 && (
                <>
                  <p className="px-4 pb-1 pt-3 text-xs text-muted-foreground">{t("site.discover.filters.where.hint")}</p>
                  {starters.bookable.length > 0 && (
                    <CommandGroup heading={t("site.discover.filters.where.bookable")}>
                      {starters.bookable.map((c) => (
                        <CommandItem
                          key={`b:${c.country}:${c.state}:${c.city}`}
                          value={`b:${c.country}:${c.state}:${c.city}`}
                          onSelect={() => pick({ ...PLACE_ONLY, country: c.country, state: c.state, city: c.city })}
                        >
                          <SuggestionRow
                            icon={Sparkles}
                            highlight
                            title={c.city}
                            subtitle={[c.stateName, c.country].filter(Boolean).join(", ")}
                            meta={t("site.discover.filters.where.bookableCount", { count: c.bookable, formatted: fmt(c.bookable) })}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                  {!tree && (
                    <div aria-hidden className="space-y-3 px-4 py-3">
                      {[0, 1, 2, 3].map((i) => (
                        <div key={i} className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-xl skeleton-shimmer" style={{ animationDelay: `${i * 90}ms` }} />
                          <div className="flex-1 space-y-1.5">
                            <div className="h-3.5 w-2/3 rounded skeleton-shimmer" style={{ animationDelay: `${i * 90}ms` }} />
                            <div className="h-3 w-1/3 rounded skeleton-shimmer" style={{ animationDelay: `${i * 90 + 40}ms` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <CommandGroup heading={t("site.discover.filters.where.countries")}>
                    {starters.countries.map((c) => (
                      <CommandItem key={`c:${c.country}`} value={`c:${c.country}`} onSelect={() => pick({ ...PLACE_ONLY, country: c.country })}>
                        <SuggestionRow icon={Globe2} title={c.country} meta={marinas(c.count)} />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}

              {showResults && suggestions && (
                <>
                  {suggestions.cities.length > 0 && (
                    <CommandGroup heading={t("site.discover.filters.where.cities")}>
                      {suggestions.cities.map((c) => (
                        <CommandItem
                          key={`city:${c.country}:${c.state}:${c.city}`}
                          value={`city:${c.country}:${c.state}:${c.city}`}
                          onSelect={() => pick({ ...PLACE_ONLY, country: c.country, state: c.state, city: c.city })}
                        >
                          <SuggestionRow
                            icon={Building2}
                            highlight={c.bookable > 0}
                            title={c.city}
                            subtitle={[c.stateName, c.country].filter(Boolean).join(", ")}
                            meta={marinas(c.count)}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                  {suggestions.states.length > 0 && (
                    <CommandGroup heading={t("site.discover.filters.where.states")}>
                      {suggestions.states.map((s) => (
                        <CommandItem
                          key={`state:${s.country}:${s.code}`}
                          value={`state:${s.country}:${s.code}`}
                          onSelect={() => pick({ ...PLACE_ONLY, country: s.country, state: s.code })}
                        >
                          <SuggestionRow icon={MapIcon} title={s.name} subtitle={s.country} meta={marinas(s.count)} />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                  {suggestions.countries.length > 0 && (
                    <CommandGroup heading={t("site.discover.filters.where.countries")}>
                      {suggestions.countries.map((c) => (
                        <CommandItem key={`country:${c.country}`} value={`country:${c.country}`} onSelect={() => pick({ ...PLACE_ONLY, country: c.country })}>
                          <SuggestionRow icon={Globe2} title={c.country} meta={marinas(c.count)} />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                  {suggestions.marinas.length > 0 && (
                    <CommandGroup heading={t("site.discover.filters.where.marinas")}>
                      {suggestions.marinas.map((m) => (
                        <CommandItem
                          key={`marina:${m.slug}`}
                          value={`marina:${m.slug}`}
                          onSelect={() => {
                            setOpen(false);
                            onSelectMarina(m.slug);
                          }}
                        >
                          <SuggestionRow
                            icon={Anchor}
                            highlight={!m.is_directory_only}
                            title={m.name}
                            subtitle={[m.city, m.state || m.country].filter(Boolean).join(", ")}
                            meta={m.is_directory_only ? t("site.discover.filters.where.directory") : undefined}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                  {!hasMatches && !loading && (
                    <p className="px-4 py-3 text-xs text-muted-foreground">{t("site.discover.filters.where.noMatches")}</p>
                  )}
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {label && (
        <button
          type="button"
          onClick={() => onChange(PLACE_ONLY)}
          aria-label={t("site.discover.filters.where.clear")}
          className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
