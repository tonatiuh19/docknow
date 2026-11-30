import { useEffect, useState } from "react";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { createSlipAddon, fetchSlipAddons } from "@/store/slices/adminSlipsSlice";
import type { ServiceChargeBasis } from "@shared/marinaOps";

export type ServiceSelection = Record<number, number>;

/**
 * Marina service catalog as selectable cards (per day / fixed / per unit),
 * with inline "Add new service". Selection = addonId → quantity.
 */
export default function ServicesPicker({
  marinaId,
  value,
  onChange,
  money,
  nights,
}: {
  marinaId: number;
  value: ServiceSelection;
  onChange: (next: ServiceSelection) => void;
  money: (n: number) => string;
  nights: number;
}) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const catalog = useAppSelector((s) => s.adminSlips.catalog);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [basis, setBasis] = useState<ServiceChargeBasis>("fixed");

  useEffect(() => {
    void dispatch(fetchSlipAddons({ marinaId }));
  }, [dispatch, marinaId]);

  const services = catalog.filter((c) => c.isActive && c.category === "service");

  const addService = async () => {
    if (!name.trim() || !(Number(price) >= 0)) return;
    const result = await dispatch(
      createSlipAddon({
        marinaId,
        addonKey: `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${Date.now().toString(36)}`,
        name: name.trim(),
        category: "service",
        chargeBasis: basis,
        defaultUnitPriceUsd: Number(price),
        isBillable: true,
      }),
    );
    if (createSlipAddon.fulfilled.match(result)) {
      onChange({ ...value, [result.payload.id]: 1 });
      setAdding(false);
      setName("");
      setPrice("");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted-foreground">{t("admin.ops.services.select")}</p>
        <Button type="button" size="sm" variant="outline" onClick={() => setAdding((v) => !v)}>
          <Plus className="mr-1 h-3.5 w-3.5" />
          {t("admin.ops.services.addNew")}
        </Button>
      </div>
      {adding ? (
        <div className="grid gap-2 rounded-xl border border-dashed border-primary/40 bg-primary/5 p-3 sm:grid-cols-[1fr_120px_140px_auto]">
          <div>
            <Label className="text-xs">{t("admin.ops.common.name")}</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">{t("admin.ops.services.price")}</Label>
            <Input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">{t("admin.ops.services.basis")}</Label>
            <Select value={basis} onValueChange={(v) => setBasis(v as ServiceChargeBasis)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["fixed", "per_day", "per_unit"] as const).map((b) => (
                  <SelectItem key={b} value={b}>
                    {t(`admin.ops.services.basisOptions.${b}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button type="button" className="self-end" onClick={() => void addService()} disabled={!name.trim() || price === ""}>
            {t("admin.ops.common.add")}
          </Button>
        </div>
      ) : null}
      {services.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
          {t("admin.ops.services.empty")}
        </p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {services.map((svc) => {
            const selected = value[svc.id] != null;
            const b = (svc.chargeBasis || "fixed") as ServiceChargeBasis;
            const unit = svc.defaultUnitPriceUsd || 0;
            const qty = value[svc.id] || 1;
            const total = b === "per_day" ? unit * qty * Math.max(1, nights) : unit * qty;
            return (
              <div
                key={svc.id}
                role="checkbox"
                aria-checked={selected}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    const next = { ...value };
                    if (selected) delete next[svc.id];
                    else next[svc.id] = 1;
                    onChange(next);
                  }
                }}
                onClick={() => {
                  const next = { ...value };
                  if (selected) delete next[svc.id];
                  else next[svc.id] = 1;
                  onChange(next);
                }}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl border bg-card p-3 transition-all",
                  selected ? "border-primary bg-primary/5 ring-2 ring-primary/15" : "border-border hover:border-primary/40",
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                    selected ? "border-primary bg-primary text-primary-foreground" : "border-border",
                  )}
                >
                  {selected ? <Check className="h-3.5 w-3.5" /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{svc.name}</span>
                  {selected && b !== "fixed" ? (
                    <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground" onClick={(e) => e.stopPropagation()}>
                      ×
                      <Input
                        type="number"
                        min="1"
                        step="1"
                        className="h-7 w-16"
                        value={qty}
                        onChange={(e) => onChange({ ...value, [svc.id]: Math.max(1, Number(e.target.value) || 1) })}
                      />
                      {svc.unitLabel || ""}
                    </span>
                  ) : null}
                </span>
                <span className="text-right">
                  <span className="block text-sm font-semibold text-foreground">{money(unit)}</span>
                  <span className="block text-[11px] text-muted-foreground">
                    {t(`admin.ops.services.basisShort.${b}`)}
                    {selected && b === "per_day" ? ` · ${money(total)}` : ""}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
