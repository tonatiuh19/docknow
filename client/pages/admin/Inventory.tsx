import { useEffect, useMemo, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { AlertTriangle, Boxes, PackagePlus, PackageX, Plus, Search, Wallet } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminSidePanel, { AdminPanelSection } from "@/components/admin/AdminSidePanel";
import MetaHelmet from "@/components/MetaHelmet";
import OpsKpiCard from "@/components/admin/ops/OpsKpiCard";
import OpsStatusBadge, { type OpsTone } from "@/components/admin/ops/OpsStatusBadge";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOpsMarina } from "@/hooks/useOpsMarina";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchInventory,
  fetchOutlets,
  fetchStockMovements,
  recordStockMovement,
  saveInventoryItem,
} from "@/store/slices/hospitalitySlice";
import {
  marginPercent,
  stockLevel,
  type InventoryItem,
  type StockLevel,
  type StockMovementReason,
} from "@shared/hospitality";
import { toast } from "sonner";

const LEVEL_TONE: Record<StockLevel, OpsTone> = { ok: "success", low: "warning", out: "danger", untracked: "muted" };

export default function AdminInventory() {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinaId, money } = useOpsMarina();
  const { inventory, stockValue, inventoryLoading, error } = useAppSelector((s) => s.hospitality);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [levelFilter, setLevelFilter] = useState<StockLevel | "all">("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);

  useEffect(() => {
    if (!marinaId) return;
    void dispatch(fetchOutlets({ marinaId }));
  }, [dispatch, marinaId]);
  useEffect(() => {
    if (!marinaId) return;
    const h = window.setTimeout(() => void dispatch(fetchInventory({ marinaId, q: q.trim() || undefined })), 250);
    return () => window.clearTimeout(h);
  }, [dispatch, marinaId, q]);

  const categories = useMemo(() => [...new Set(inventory.map((i) => i.category).filter(Boolean))] as string[], [inventory]);
  const low = inventory.filter((i) => i.isActive && stockLevel(i) === "low").length;
  const out = inventory.filter((i) => i.isActive && stockLevel(i) === "out").length;
  const rows = inventory.filter(
    (i) => (category === "all" || i.category === category) && (levelFilter === "all" || stockLevel(i) === levelFilter),
  );
  const open = inventory.find((i) => i.id === openId) || null;

  const columns: DataGridColumn<InventoryItem>[] = [
    {
      key: "name",
      label: t("admin.hosp.inventory.item"),
      render: (i) => (
        <div className={cn(!i.isActive && "opacity-50")}>
          <p className="font-semibold">{i.name}</p>
          <p className="text-xs text-muted-foreground">{[i.sku, i.category].filter(Boolean).join(" · ") || "—"}</p>
        </div>
      ),
    },
    { key: "outlet", label: t("admin.hosp.common.outlet"), render: (i) => <span className="text-sm text-muted-foreground">{i.outletName || "—"}</span> },
    {
      key: "price",
      label: t("admin.hosp.inventory.price"),
      render: (i) => {
        const m = marginPercent(i.salePrice, i.costPrice);
        return (
          <div>
            <p className="font-medium">{money(i.salePrice)}</p>
            {m != null ? <p className={cn("text-xs", m < 0 ? "text-destructive" : "text-muted-foreground")}>{t("admin.hosp.inventory.margin", { pct: m })}</p> : null}
          </div>
        );
      },
    },
    {
      key: "stock",
      label: t("admin.hosp.inventory.stock"),
      render: (i) => {
        const level = stockLevel(i);
        return (
          <div className="flex flex-col items-start gap-1">
            <span className="font-semibold">{i.trackStock ? `${i.stockQty} ${i.unitLabel || ""}` : "—"}</span>
            <OpsStatusBadge status={level} tone={LEVEL_TONE[level]} label={t(`admin.hosp.inventory.levels.${level}`)} pulse={level === "out"} />
          </div>
        );
      },
    },
  ];

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.hosp.inventory.title")} />
      <div className="space-y-6">
        <AdminPageHeader
          icon={Boxes}
          title={t("admin.hosp.inventory.title")}
          description={t("admin.hosp.inventory.subtitle")}
          actions={
            <Button onClick={() => setCreateOpen(true)} disabled={!marinaId}>
              <Plus className="mr-1.5 h-4 w-4" />
              {t("admin.hosp.inventory.add")}
            </Button>
          }
        />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <OpsKpiCard icon={Boxes} label={t("admin.hosp.inventory.kpi.items")} value={inventory.filter((i) => i.isActive).length} index={0} onClick={() => setLevelFilter("all")} active={levelFilter === "all"} />
          <OpsKpiCard icon={AlertTriangle} label={t("admin.hosp.inventory.kpi.low")} value={low} tone={low ? "primary" : "default"} index={1} onClick={() => setLevelFilter("low")} active={levelFilter === "low"} />
          <OpsKpiCard icon={PackageX} label={t("admin.hosp.inventory.kpi.out")} value={out} tone={out ? "danger" : "default"} index={2} onClick={() => setLevelFilter("out")} active={levelFilter === "out"} />
          <OpsKpiCard icon={Wallet} label={t("admin.hosp.inventory.kpi.value")} value={money(stockValue)} hint={t("admin.hosp.inventory.kpi.valueHint")} index={3} />
        </div>
        <AdminSectionCard
          toolbar={
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full sm:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" placeholder={t("admin.hosp.inventory.search")} value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <div className="flex gap-1 overflow-x-auto">
                {["all", ...categories].map((c) => (
                  <Button key={c} size="sm" variant={category === c ? "default" : "ghost"} className="shrink-0" onClick={() => setCategory(c)}>
                    {c === "all" ? t("admin.ops.common.all") : c}
                  </Button>
                ))}
              </div>
            </div>
          }
        >
          <AdminErrorMessage error={error} />
          <DataGrid
            data={rows}
            columns={columns}
            rowKey={(i) => i.id}
            isLoading={inventoryLoading && !inventory.length}
            emptyMessage={t("admin.hosp.inventory.empty")}
            onRowClick={(i) => setOpenId(i.id)}
            mobileCard={(i) => (
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{i.name}</p>
                  <p className="text-xs text-muted-foreground">{money(i.salePrice)}</p>
                </div>
                <OpsStatusBadge status={stockLevel(i)} tone={LEVEL_TONE[stockLevel(i)]} label={i.trackStock ? String(i.stockQty) : "—"} />
              </div>
            )}
          />
        </AdminSectionCard>
      </div>

      {marinaId && createOpen ? (
        <Dialog open onOpenChange={(o) => !o && setCreateOpen(false)}>
          <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t("admin.hosp.inventory.add")}</DialogTitle>
              <DialogDescription>{t("admin.hosp.inventory.addHint")}</DialogDescription>
            </DialogHeader>
            <ItemForm marinaId={marinaId} item={null} categories={categories} onSaved={() => setCreateOpen(false)} />
          </DialogContent>
        </Dialog>
      ) : null}

      {marinaId ? (
        <AdminSidePanel
          open={Boolean(open)}
          onOpenChange={(o) => !o && setOpenId(null)}
          width="wide"
          title={open?.name || ""}
          description={open ? [open.sku, open.category].filter(Boolean).join(" · ") : undefined}
          badges={open ? <OpsStatusBadge status={stockLevel(open)} tone={LEVEL_TONE[stockLevel(open)]} label={t(`admin.hosp.inventory.levels.${stockLevel(open)}`)} /> : null}
        >
          {open ? (
            <div className="space-y-5">
              {open.trackStock ? <StockSection item={open} marinaId={marinaId} money={money} /> : null}
              <AdminPanelSection title={t("admin.hosp.inventory.details")}>
                <ItemForm marinaId={marinaId} item={open} categories={categories} onSaved={() => undefined} />
              </AdminPanelSection>
            </div>
          ) : null}
        </AdminSidePanel>
      ) : null}
    </AdminLayout>
  );
}

function ItemForm({
  marinaId,
  item,
  categories,
  onSaved,
}: {
  marinaId: number;
  item: InventoryItem | null;
  categories: string[];
  onSaved: () => void;
}) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { outlets, saving } = useAppSelector((s) => s.hospitality);
  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: item?.name || "",
      sku: item?.sku || "",
      barcode: item?.barcode || "",
      category: item?.category || "",
      unitLabel: item?.unitLabel || "",
      salePrice: item ? String(item.salePrice) : "",
      costPrice: item?.costPrice != null ? String(item.costPrice) : "",
      taxPercent: item ? String(Math.round(item.taxRate * 10000) / 100) : "",
      trackStock: item ? item.trackStock : true,
      lowStockThreshold: item?.lowStockThreshold != null ? String(item.lowStockThreshold) : "",
      outletId: item?.outletId ? String(item.outletId) : "none",
      isActive: item ? item.isActive : true,
      openingStock: "",
    },
    validationSchema: Yup.object({
      name: Yup.string().trim().required(t("admin.ops.errors.nameRequired")),
      salePrice: Yup.number().typeError(t("admin.ops.errors.amountInvalid")).min(0).required(t("admin.ops.errors.amountInvalid")),
      costPrice: Yup.number().min(0).nullable(),
      taxPercent: Yup.number().min(0).max(100).nullable(),
    }),
    onSubmit: async (v) => {
      const res = await dispatch(
        saveInventoryItem({
          marinaId,
          itemId: item?.id,
          name: v.name.trim(),
          sku: v.sku || null,
          barcode: v.barcode || null,
          category: v.category || null,
          unitLabel: v.unitLabel || null,
          salePrice: Number(v.salePrice),
          costPrice: v.costPrice === "" ? null : Number(v.costPrice),
          taxRate: (Number(v.taxPercent) || 0) / 100,
          trackStock: v.trackStock,
          lowStockThreshold: v.lowStockThreshold === "" ? null : Number(v.lowStockThreshold),
          outletId: v.outletId === "none" ? null : Number(v.outletId),
          isActive: v.isActive,
          openingStock: item ? undefined : Number(v.openingStock) || 0,
        }),
      );
      if (saveInventoryItem.fulfilled.match(res)) {
        toast.success(t("admin.ops.common.saved"));
        onSaved();
      } else toast.error(res.payload as string);
    },
  });
  const f = (name: keyof typeof formik.values, label: string, type = "text", extra: Record<string, string> = {}) => (
    <div>
      <Label>{label}</Label>
      <Input type={type} step={type === "number" ? "0.01" : undefined} {...extra} {...formik.getFieldProps(name)} />
      {formik.touched[name] && formik.errors[name] ? <p className="mt-1 text-xs text-destructive">{String(formik.errors[name])}</p> : null}
    </div>
  );
  return (
    <form onSubmit={formik.handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">{f("name", `${t("admin.ops.common.name")} *`)}</div>
        {f("sku", "SKU")}
        {f("barcode", t("admin.hosp.inventory.barcode"))}
        {f("category", t("admin.hosp.inventory.category"), "text", { list: "inv-categories" })}
        {f("unitLabel", t("admin.hosp.inventory.unit"), "text", { placeholder: t("admin.hosp.inventory.unitHint") })}
        {f("salePrice", `${t("admin.hosp.inventory.salePrice")} *`, "number")}
        {f("costPrice", t("admin.hosp.inventory.costPrice"), "number")}
        {f("taxPercent", t("admin.hosp.inventory.taxPercent"), "number")}
        <div>
          <Label>{t("admin.hosp.common.outlet")}</Label>
          <Select value={formik.values.outletId} onValueChange={(v) => formik.setFieldValue("outletId", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{t("admin.hosp.common.noOutlet")}</SelectItem>
              {outlets.map((o) => (
                <SelectItem key={o.id} value={String(o.id)}>
                  {o.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <datalist id="inv-categories">
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <div className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-2">
        <label className="flex items-center justify-between gap-2 text-sm sm:col-span-2">
          <span>
            <span className="block font-medium">{t("admin.hosp.inventory.trackStock")}</span>
            <span className="block text-xs text-muted-foreground">{t("admin.hosp.inventory.trackStockHint")}</span>
          </span>
          <Switch checked={formik.values.trackStock} onCheckedChange={(c) => formik.setFieldValue("trackStock", c)} />
        </label>
        {formik.values.trackStock ? (
          <>
            {f("lowStockThreshold", t("admin.hosp.inventory.lowThreshold"), "number")}
            {!item ? f("openingStock", t("admin.hosp.inventory.openingStock"), "number") : null}
          </>
        ) : null}
      </div>
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={formik.values.isActive} onCheckedChange={(c) => formik.setFieldValue("isActive", c)} />
          {t("admin.hosp.common.active")}
        </label>
        <Button type="submit" disabled={saving || (item != null && !formik.dirty)}>
          {t("admin.ops.common.save")}
        </Button>
      </div>
    </form>
  );
}

const REASONS: StockMovementReason[] = ["purchase", "count", "adjustment", "waste", "return"];

function StockSection({ item, marinaId, money }: { item: InventoryItem; marinaId: number; money: (n: number) => string }) {
  const { t, formatAdminDateTime } = useAppLocale();
  const dispatch = useAppDispatch();
  const { movements, saving } = useAppSelector((s) => s.hospitality);
  const list = movements[item.id] || [];
  useEffect(() => {
    void dispatch(fetchStockMovements({ marinaId, itemId: item.id }));
  }, [dispatch, marinaId, item.id, item.stockQty]);
  const formik = useFormik({
    initialValues: { reason: "purchase" as StockMovementReason, quantity: "", unitCost: "", reference: "" },
    validationSchema: Yup.object({ quantity: Yup.number().typeError(t("admin.hosp.errors.qty")).required(t("admin.hosp.errors.qty")) }),
    onSubmit: async (v, { resetForm }) => {
      const res = await dispatch(
        recordStockMovement({
          marinaId,
          itemId: item.id,
          reason: v.reason,
          quantity: Number(v.quantity),
          unitCost: v.unitCost === "" ? null : Number(v.unitCost),
          reference: v.reference || undefined,
        }),
      );
      if (recordStockMovement.fulfilled.match(res)) {
        toast.success(t("admin.hosp.inventory.movementSaved", { qty: res.payload.stockQty }));
        resetForm();
      } else toast.error(res.payload as string);
    },
  });
  return (
    <AdminPanelSection title={t("admin.hosp.inventory.stockTitle", { qty: item.stockQty, unit: item.unitLabel || "" })}>
      <form onSubmit={formik.handleSubmit} className="grid gap-2 rounded-xl bg-muted/40 p-3 sm:grid-cols-[1.2fr_1fr_1fr_auto]">
        <Select value={formik.values.reason} onValueChange={(v) => formik.setFieldValue("reason", v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {REASONS.map((r) => (
              <SelectItem key={r} value={r}>
                {t(`admin.hosp.inventory.reasons.${r}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="number"
          step="0.001"
          placeholder={formik.values.reason === "count" ? t("admin.hosp.inventory.countedQty") : t("admin.hosp.inventory.qty")}
          {...formik.getFieldProps("quantity")}
        />
        {formik.values.reason === "purchase" ? (
          <Input type="number" step="0.01" placeholder={t("admin.hosp.inventory.unitCost")} {...formik.getFieldProps("unitCost")} />
        ) : (
          <Input placeholder={t("admin.hosp.inventory.reference")} {...formik.getFieldProps("reference")} />
        )}
        <Button type="submit" disabled={saving}>
          <PackagePlus className="mr-1 h-4 w-4" />
          {t("admin.hosp.inventory.apply")}
        </Button>
      </form>
      <p className="mt-1 text-xs text-muted-foreground">{t(`admin.hosp.inventory.reasonHints.${formik.values.reason}`)}</p>
      <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
        {list.map((m) => (
          <div key={m.id} className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-muted/40">
            <span className="min-w-0">
              <span className="font-medium">{t(`admin.hosp.inventory.reasons.${m.reason}`)}</span>
              <span className="ml-2 text-xs text-muted-foreground">
                {formatAdminDateTime(m.createdAt)}
                {m.reference ? ` · ${m.reference}` : ""}
                {m.unitCost != null ? ` · ${money(m.unitCost)}` : ""}
              </span>
            </span>
            <span className="flex items-center gap-3">
              <span className={cn("font-semibold", m.qtyDelta < 0 ? "text-destructive" : "text-primary")}>
                {m.qtyDelta > 0 ? "+" : ""}
                {m.qtyDelta}
              </span>
              <span className="w-12 text-right text-xs text-muted-foreground">{m.stockAfter}</span>
            </span>
          </div>
        ))}
        {!list.length ? <p className="text-sm text-muted-foreground">{t("admin.hosp.inventory.noMovements")}</p> : null}
      </div>
    </AdminPanelSection>
  );
}
