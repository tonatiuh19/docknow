import { useMemo } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppLocale } from "@/i18n/useAppLocale";
import { useAppSelector } from "@/store/hooks";
import { computeInvoiceTotals, type InvoiceItemInput } from "@shared/marinaOps";

export interface EditableLine {
  description: string;
  quantity: string;
  unitLabel: string;
  unitPrice: string;
  discountPercent: string;
  /** Percent in the UI (16 = 16%); API uses a fraction. */
  taxPercent: string;
}

export const blankLine = (taxPercent = ""): EditableLine => ({
  description: "",
  quantity: "1",
  unitLabel: "",
  unitPrice: "",
  discountPercent: "",
  taxPercent,
});

export function linesFromItems(items: InvoiceItemInput[]): EditableLine[] {
  return items.map((it) => ({
    description: it.description,
    quantity: String(it.quantity ?? 1),
    unitLabel: it.unitLabel || "",
    unitPrice: String(it.unitPrice ?? ""),
    discountPercent: it.discountPercent ? String(it.discountPercent) : "",
    taxPercent: it.taxRate ? String(Math.round(it.taxRate * 10000) / 100) : "",
  }));
}

export function itemsFromLines(lines: EditableLine[]): InvoiceItemInput[] {
  return lines
    .filter((l) => l.description.trim())
    .map((l) => ({
      description: l.description.trim(),
      quantity: Number(l.quantity) || 0,
      unitLabel: l.unitLabel.trim() || null,
      unitPrice: Number(l.unitPrice) || 0,
      discountPercent: Number(l.discountPercent) || 0,
      taxRate: (Number(l.taxPercent) || 0) / 100,
    }));
}

function lineTotal(l: EditableLine): number {
  return computeInvoiceTotals([
    { ...itemsFromLines([{ ...l, description: l.description || "-" }])[0] },
  ]).total;
}

/** Editable invoice lines + quick-add from the service catalog + live totals. */
export default function InvoiceLineEditor({
  lines,
  onChange,
  money,
  readOnly = false,
}: {
  lines: EditableLine[];
  onChange: (lines: EditableLine[]) => void;
  money: (n: number) => string;
  readOnly?: boolean;
}) {
  const { t } = useAppLocale();
  const catalog = useAppSelector((s) => s.adminSlips.catalog);
  const totals = useMemo(() => computeInvoiceTotals(itemsFromLines(lines)), [lines]);
  const set = (i: number, patch: Partial<EditableLine>) =>
    onChange(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const services = catalog.filter((c) => c.isActive && c.isBillable);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left">{t("admin.ops.invoicing.lines.description")}</th>
              <th className="w-20 px-2 py-2 text-right">{t("admin.ops.invoicing.lines.qty")}</th>
              <th className="w-28 px-2 py-2 text-right">{t("admin.ops.invoicing.lines.price")}</th>
              <th className="w-20 px-2 py-2 text-right">{t("admin.ops.invoicing.lines.discount")}</th>
              <th className="w-20 px-2 py-2 text-right">{t("admin.ops.invoicing.lines.tax")}</th>
              <th className="w-28 px-3 py-2 text-right">{t("admin.ops.common.total")}</th>
              {!readOnly ? <th className="w-10" /> : null}
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i} className="border-t border-border">
                <td className="px-2 py-1.5">
                  <Input
                    className="h-8"
                    value={l.description}
                    disabled={readOnly}
                    placeholder={t("admin.ops.invoicing.lines.descriptionPlaceholder")}
                    onChange={(e) => set(i, { description: e.target.value })}
                  />
                </td>
                <td className="px-1 py-1.5">
                  <Input className="h-8 text-right" type="number" step="0.01" value={l.quantity} disabled={readOnly} onChange={(e) => set(i, { quantity: e.target.value })} />
                </td>
                <td className="px-1 py-1.5">
                  <Input className="h-8 text-right" type="number" step="0.01" value={l.unitPrice} disabled={readOnly} onChange={(e) => set(i, { unitPrice: e.target.value })} />
                </td>
                <td className="px-1 py-1.5">
                  <Input className="h-8 text-right" type="number" min="0" max="100" value={l.discountPercent} disabled={readOnly} placeholder="0" onChange={(e) => set(i, { discountPercent: e.target.value })} />
                </td>
                <td className="px-1 py-1.5">
                  <Input className="h-8 text-right" type="number" min="0" max="100" value={l.taxPercent} disabled={readOnly} placeholder="0" onChange={(e) => set(i, { taxPercent: e.target.value })} />
                </td>
                <td className="px-3 py-1.5 text-right font-medium">
                  {money(lineTotal(l))}
                </td>
                {!readOnly ? (
                  <td className="px-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive"
                      aria-label={t("admin.ops.common.delete")}
                      onClick={() => onChange(lines.filter((_, j) => j !== i))}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!readOnly ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => onChange([...lines, blankLine(lines[0]?.taxPercent || "")])}>
            <Plus className="mr-1 h-3.5 w-3.5" />
            {t("admin.ops.invoicing.lines.add")}
          </Button>
          {services.slice(0, 6).map((svc) => (
            <button
              key={svc.id}
              type="button"
              className="rounded-full border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              onClick={() =>
                onChange([
                  ...lines.filter((l) => l.description.trim()),
                  {
                    ...blankLine(lines[0]?.taxPercent || ""),
                    description: svc.name,
                    unitLabel: svc.unitLabel || "",
                    unitPrice: String(svc.defaultUnitPriceUsd ?? ""),
                  },
                ])
              }
            >
              + {svc.name}
            </button>
          ))}
        </div>
      ) : null}
      <div className="ml-auto w-full max-w-xs space-y-1 rounded-xl bg-muted/40 p-4 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <span>{t("admin.ops.invoicing.subtotal")}</span>
          <span>{money(totals.subtotal)}</span>
        </div>
        {totals.discountTotal ? (
          <div className="flex justify-between text-muted-foreground">
            <span>{t("admin.ops.invoicing.discounts")}</span>
            <span>−{money(totals.discountTotal)}</span>
          </div>
        ) : null}
        <div className="flex justify-between text-muted-foreground">
          <span>{t("admin.ops.invoicing.tax")}</span>
          <span>{money(totals.taxTotal)}</span>
        </div>
        <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-foreground">
          <span>{t("admin.ops.common.total")}</span>
          <span>{money(totals.total)}</span>
        </div>
      </div>
    </div>
  );
}
