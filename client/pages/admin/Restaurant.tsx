import { useEffect, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { AnimatePresence, motion } from "framer-motion";
import {
  Beer,
  Coffee,
  Eye,
  Fuel,
  ImageIcon,
  Pencil,
  Plus,
  Printer,
  Store,
  Trash2,
  UtensilsCrossed,
  ConciergeBell,
  Sparkles,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import { AdminEmptyState } from "@/components/admin/AdminSidePanel";
import MetaHelmet from "@/components/MetaHelmet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOpsMarina } from "@/hooks/useOpsMarina";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchInventory,
  fetchOutletMenu,
  fetchOutlets,
  saveMenuCategory,
  saveMenuItem,
  saveOutlet,
  setMenu,
} from "@/store/slices/hospitalitySlice";
import {
  MENU_ALLERGENS,
  MENU_TAGS,
  OUTLET_KINDS,
  type MenuItem,
  type Outlet,
  type OutletKind,
} from "@shared/hospitality";
import { toast } from "sonner";

const KIND_ICON: Record<OutletKind, typeof Store> = {
  restaurant: UtensilsCrossed,
  bar: Beer,
  cafe: Coffee,
  shop: Store,
  fuel: Fuel,
  front_desk: ConciergeBell,
  other: Sparkles,
};

export default function AdminRestaurant() {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinaId, money, marinaName } = useOpsMarina();
  const { outlets, outletsLoading, menu, menuLoading, error, saving } = useAppSelector((s) => s.hospitality);
  const [outletId, setOutletId] = useState<number | null>(null);
  const [outletDialog, setOutletDialog] = useState<Outlet | "new" | null>(null);
  const [itemDialog, setItemDialog] = useState<{ item: MenuItem | null; categoryId: number | null } | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (!marinaId) return;
    void dispatch(fetchOutlets({ marinaId }));
    void dispatch(fetchInventory({ marinaId }));
  }, [dispatch, marinaId]);
  useEffect(() => {
    if (outletId == null && outlets.length) {
      const firstMenu = outlets.find((o) => ["restaurant", "bar", "cafe"].includes(o.kind)) || outlets[0];
      setOutletId(firstMenu.id);
    }
  }, [outlets, outletId]);
  useEffect(() => {
    if (marinaId && outletId) void dispatch(fetchOutletMenu({ marinaId, outletId }));
    else dispatch(setMenu(null));
  }, [dispatch, marinaId, outletId]);

  const outlet = outlets.find((o) => o.id === outletId) || null;
  const groups = menu
    ? [
        ...menu.categories.map((c) => ({ category: c, items: menu.items.filter((i) => i.categoryId === c.id) })),
        { category: null, items: menu.items.filter((i) => i.categoryId == null) },
      ].filter((g) => g.category || g.items.length)
    : [];

  const toggle = (item: MenuItem) =>
    marinaId && outletId && void dispatch(saveMenuItem({ marinaId, outletId, menuItemId: item.id, isAvailable: !item.isAvailable }));

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.hosp.restaurant.title")} />
      <div className="space-y-6 print:space-y-0">
        <div className="print:hidden">
          <AdminPageHeader
            icon={UtensilsCrossed}
            title={t("admin.hosp.restaurant.title")}
            description={t("admin.hosp.restaurant.subtitle")}
            actions={
              <Button onClick={() => setOutletDialog("new")} disabled={!marinaId}>
                <Plus className="mr-1.5 h-4 w-4" />
                {t("admin.hosp.restaurant.addOutlet")}
              </Button>
            }
          />
        </div>
        <AdminErrorMessage error={error} />

        <div className="flex gap-3 overflow-x-auto pb-1 print:hidden">
          {outlets.map((o, i) => {
            const Icon = KIND_ICON[o.kind] || Store;
            return (
              <motion.button
                key={o.id}
                type="button"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                onClick={() => setOutletId(o.id)}
                className={cn(
                  "group relative flex w-56 shrink-0 items-center gap-3 rounded-2xl border bg-card p-3 text-left transition-all hover:shadow-md",
                  outletId === o.id ? "border-primary ring-2 ring-primary/20" : "border-border",
                  !o.isActive && "opacity-60",
                )}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{o.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {t(`admin.hosp.outletKinds.${o.kind}`)} · {t("admin.hosp.restaurant.itemsCount", { count: o.menuItemCount })}
                  </span>
                </span>
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={t("admin.ops.common.edit")}
                  className="absolute right-2 top-2 rounded-md p-1 opacity-0 transition-opacity hover:bg-muted group-hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOutletDialog(o);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setOutletDialog(o);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </span>
              </motion.button>
            );
          })}
        </div>

        {!outletsLoading && !outlets.length ? (
          <AdminEmptyState icon={<UtensilsCrossed className="h-5 w-5" />} title={t("admin.hosp.restaurant.noOutlets")} description={t("admin.hosp.restaurant.noOutletsHint")} />
        ) : null}

        {outlet && menu ? (
          preview ? (
            <MenuPreview marinaName={marinaName} outletName={outlet.name} openingHours={outlet.openingHours} groups={groups} money={money} onClose={() => setPreview(false)} />
          ) : (
            <AdminSectionCard
              title={t("admin.hosp.restaurant.menuOf", { name: outlet.name })}
              description={outlet.openingHours || undefined}
              toolbar={
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setPreview(true)}>
                    <Eye className="mr-1 h-3.5 w-3.5" />
                    {t("admin.hosp.restaurant.preview")}
                  </Button>
                  <Button size="sm" onClick={() => setItemDialog({ item: null, categoryId: menu.categories[0]?.id ?? null })}>
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    {t("admin.hosp.restaurant.addItem")}
                  </Button>
                </div>
              }
            >
              <form
                className="mb-5 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCategory.trim() || !marinaId || !outletId) return;
                  void dispatch(saveMenuCategory({ marinaId, outletId, name: newCategory.trim(), sortOrder: menu.categories.length })).then(() => setNewCategory(""));
                }}
              >
                <Input className="max-w-xs" placeholder={t("admin.hosp.restaurant.newCategory")} value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
                <Button type="submit" variant="outline" disabled={!newCategory.trim() || saving}>
                  {t("admin.hosp.restaurant.addCategory")}
                </Button>
              </form>
              {menuLoading && !menu.items.length ? <p className="text-sm text-muted-foreground">{t("admin.ops.common.loading")}</p> : null}
              {!groups.length ? (
                <AdminEmptyState icon={<UtensilsCrossed className="h-5 w-5" />} title={t("admin.hosp.restaurant.emptyMenu")} description={t("admin.hosp.restaurant.emptyMenuHint")} />
              ) : (
                <div className="space-y-6">
                  {groups.map((g) => (
                    <section key={g.category?.id ?? "uncategorised"}>
                      <div className="mb-3 flex items-center justify-between gap-2 border-b border-border pb-2">
                        <h3 className="text-lg font-bold tracking-tight">{g.category?.name || t("admin.hosp.restaurant.uncategorised")}</h3>
                        <div className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => setItemDialog({ item: null, categoryId: g.category?.id ?? null })}>
                            <Plus className="mr-1 h-3.5 w-3.5" />
                            {t("admin.hosp.restaurant.addItem")}
                          </Button>
                          {g.category ? (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-destructive"
                              aria-label={t("admin.ops.common.delete")}
                              onClick={() => marinaId && outletId && void dispatch(saveMenuCategory({ marinaId, outletId, categoryId: g.category!.id, remove: true }))}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          ) : null}
                        </div>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        <AnimatePresence>
                          {g.items.map((it) => (
                            <motion.div
                              layout
                              key={it.id}
                              initial={{ opacity: 0, scale: 0.97 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0 }}
                              className={cn(
                                "group flex gap-3 rounded-2xl border border-border bg-card p-3 transition-shadow hover:shadow-md",
                                !it.isAvailable && "opacity-60",
                              )}
                            >
                              {it.photoUrl ? (
                                <img src={it.photoUrl} alt="" className="h-20 w-20 shrink-0 rounded-xl object-cover" />
                              ) : (
                                <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                                  <ImageIcon className="h-6 w-6" />
                                </span>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="font-semibold leading-tight">{it.name}</p>
                                  <span className="shrink-0 font-bold text-primary">{money(it.price)}</span>
                                </div>
                                {it.description ? <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{it.description}</p> : null}
                                <div className="mt-1.5 flex flex-wrap gap-1">
                                  {it.tags.map((tag) => (
                                    <span key={tag} className="rounded-full bg-primary/10 px-1.5 text-[10px] font-semibold text-primary">
                                      {t(`admin.hosp.tags.${tag}`)}
                                    </span>
                                  ))}
                                  {it.allergens.map((a) => (
                                    <span key={a} className="rounded-full bg-secondary px-1.5 text-[10px]">
                                      {t(`admin.hosp.allergens.${a}`)}
                                    </span>
                                  ))}
                                </div>
                                <div className="mt-2 flex items-center justify-between">
                                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                    <Switch checked={it.isAvailable} onCheckedChange={() => toggle(it)} />
                                    {it.isAvailable ? t("admin.hosp.restaurant.available") : t("admin.hosp.restaurant.soldOut")}
                                  </label>
                                  <span className="flex gap-0.5 opacity-70 group-hover:opacity-100">
                                    <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={t("admin.ops.common.edit")} onClick={() => setItemDialog({ item: it, categoryId: it.categoryId })}>
                                      <Pencil className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 text-destructive"
                                      aria-label={t("admin.ops.common.delete")}
                                      onClick={() => marinaId && outletId && void dispatch(saveMenuItem({ marinaId, outletId, menuItemId: it.id, remove: true }))}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </span>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </AdminSectionCard>
          )
        ) : null}
      </div>

      {marinaId && outletDialog ? (
        <OutletDialog
          marinaId={marinaId}
          outlet={outletDialog === "new" ? null : outletDialog}
          onClose={() => setOutletDialog(null)}
          onRemoved={() => setOutletId(null)}
        />
      ) : null}
      {marinaId && outletId && itemDialog && menu ? (
        <MenuItemDialog marinaId={marinaId} outletId={outletId} item={itemDialog.item} defaultCategoryId={itemDialog.categoryId} onClose={() => setItemDialog(null)} />
      ) : null}
    </AdminLayout>
  );
}

function MenuPreview({
  marinaName,
  outletName,
  openingHours,
  groups,
  money,
  onClose,
}: {
  marinaName: string;
  outletName: string;
  openingHours: string | null;
  groups: Array<{ category: { id: number; name: string } | null; items: MenuItem[] }>;
  money: (n: number) => string;
  onClose: () => void;
}) {
  const { t } = useAppLocale();
  return (
    <div>
      <div className="mb-3 flex justify-end gap-2 print:hidden">
        <Button variant="outline" onClick={onClose}>
          {t("admin.hosp.restaurant.backToEditor")}
        </Button>
        <Button onClick={() => window.print()}>
          <Printer className="mr-1.5 h-4 w-4" />
          {t("admin.hosp.restaurant.print")}
        </Button>
      </div>
      <article className="mx-auto max-w-2xl rounded-3xl border border-border bg-card px-8 py-10 shadow-lg print:border-0 print:shadow-none">
        <header className="text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">{marinaName}</p>
          <h2 className="mt-2 font-serif text-4xl font-bold">{outletName}</h2>
          {openingHours ? <p className="mt-2 text-sm text-muted-foreground">{openingHours}</p> : null}
          <div className="mx-auto mt-4 h-px w-24 bg-primary" />
        </header>
        {groups.map((g) => (
          <section key={g.category?.id ?? "x"} className="mt-8">
            <h3 className="mb-3 text-center text-sm font-semibold uppercase tracking-[0.25em] text-primary">
              {g.category?.name || t("admin.hosp.restaurant.uncategorised")}
            </h3>
            <ul className="space-y-3">
              {g.items
                .filter((i) => i.isAvailable)
                .map((i) => (
                  <li key={i.id}>
                    <div className="flex items-baseline gap-2">
                      <span className="font-semibold">{i.name}</span>
                      <span className="flex-1 border-b border-dotted border-border" />
                      <span className="font-semibold">{money(i.price)}</span>
                    </div>
                    {i.description ? <p className="text-sm text-muted-foreground">{i.description}</p> : null}
                    {i.allergens.length ? (
                      <p className="text-[11px] text-muted-foreground">
                        {t("admin.hosp.restaurant.contains")}: {i.allergens.map((a) => t(`admin.hosp.allergens.${a}`)).join(", ")}
                      </p>
                    ) : null}
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </article>
    </div>
  );
}

function OutletDialog({ marinaId, outlet, onClose, onRemoved }: { marinaId: number; outlet: Outlet | null; onClose: () => void; onRemoved: () => void }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.hospitality.saving);
  const formik = useFormik({
    initialValues: {
      name: outlet?.name || "",
      kind: (outlet?.kind || "restaurant") as OutletKind,
      description: outlet?.description || "",
      openingHours: outlet?.openingHours || "",
      isActive: outlet ? outlet.isActive : true,
    },
    validationSchema: Yup.object({ name: Yup.string().trim().required(t("admin.ops.errors.nameRequired")) }),
    onSubmit: async (v) => {
      const res = await dispatch(saveOutlet({ marinaId, outletId: outlet?.id, ...v, name: v.name.trim() }));
      if (saveOutlet.fulfilled.match(res)) {
        toast.success(t("admin.ops.common.saved"));
        onClose();
      } else toast.error(res.payload as string);
    },
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <form onSubmit={formik.handleSubmit} className="space-y-3">
          <DialogHeader>
            <DialogTitle>{outlet ? t("admin.hosp.restaurant.editOutlet") : t("admin.hosp.restaurant.addOutlet")}</DialogTitle>
          </DialogHeader>
          <div>
            <Label>{t("admin.ops.common.name")} *</Label>
            <Input {...formik.getFieldProps("name")} />
            {formik.touched.name && formik.errors.name ? <p className="mt-1 text-xs text-destructive">{formik.errors.name}</p> : null}
          </div>
          <div>
            <Label>{t("admin.hosp.restaurant.kind")}</Label>
            <div className="mt-1 grid grid-cols-4 gap-1.5">
              {OUTLET_KINDS.map((k) => {
                const Icon = KIND_ICON[k];
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => formik.setFieldValue("kind", k)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] transition-all",
                      formik.values.kind === k ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/40",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {t(`admin.hosp.outletKinds.${k}`)}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <Label>{t("admin.hosp.restaurant.hours")}</Label>
            <Input placeholder={t("admin.hosp.restaurant.hoursHint")} {...formik.getFieldProps("openingHours")} />
          </div>
          <div>
            <Label>{t("admin.ops.common.details")}</Label>
            <Textarea rows={2} {...formik.getFieldProps("description")} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={formik.values.isActive} onCheckedChange={(c) => formik.setFieldValue("isActive", c)} />
            {t("admin.hosp.common.active")}
          </label>
          <DialogFooter className="sm:justify-between">
            {outlet ? (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive"
                onClick={() =>
                  void dispatch(saveOutlet({ marinaId, outletId: outlet.id, name: outlet.name, kind: outlet.kind, remove: true })).then((r) => {
                    if (saveOutlet.fulfilled.match(r)) {
                      onRemoved();
                      onClose();
                    } else toast.error(r.payload as string);
                  })
                }
              >
                <Trash2 className="mr-1 h-4 w-4" />
                {t("admin.ops.common.delete")}
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                {t("admin.ops.common.cancel")}
              </Button>
              <Button type="submit" disabled={saving}>
                {t("admin.ops.common.save")}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MenuItemDialog({
  marinaId,
  outletId,
  item,
  defaultCategoryId,
  onClose,
}: {
  marinaId: number;
  outletId: number;
  item: MenuItem | null;
  defaultCategoryId: number | null;
  onClose: () => void;
}) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { menu, inventory, saving } = useAppSelector((s) => s.hospitality);
  const formik = useFormik({
    initialValues: {
      name: item?.name || "",
      description: item?.description || "",
      price: item ? String(item.price) : "",
      taxPercent: item ? String(Math.round(item.taxRate * 10000) / 100) : "",
      categoryId: item?.categoryId ? String(item.categoryId) : defaultCategoryId ? String(defaultCategoryId) : "none",
      photoUrl: item?.photoUrl || "",
      allergens: (item?.allergens || []) as string[],
      tags: (item?.tags || []) as string[],
      inventoryItemId: item?.inventoryItemId ? String(item.inventoryItemId) : "none",
      isAvailable: item ? item.isAvailable : true,
    },
    validationSchema: Yup.object({
      name: Yup.string().trim().required(t("admin.ops.errors.nameRequired")),
      price: Yup.number().typeError(t("admin.ops.errors.amountInvalid")).min(0).required(t("admin.ops.errors.amountInvalid")),
      photoUrl: Yup.string().url(t("admin.hosp.errors.url")),
    }),
    onSubmit: async (v) => {
      const res = await dispatch(
        saveMenuItem({
          marinaId,
          outletId,
          menuItemId: item?.id,
          name: v.name.trim(),
          description: v.description || null,
          price: Number(v.price),
          taxRate: (Number(v.taxPercent) || 0) / 100,
          categoryId: v.categoryId === "none" ? null : Number(v.categoryId),
          photoUrl: v.photoUrl || null,
          allergens: v.allergens,
          tags: v.tags,
          inventoryItemId: v.inventoryItemId === "none" ? null : Number(v.inventoryItemId),
          isAvailable: v.isAvailable,
        }),
      );
      if (saveMenuItem.fulfilled.match(res)) {
        toast.success(t("admin.ops.common.saved"));
        onClose();
      } else toast.error(res.payload as string);
    },
  });
  const toggleIn = (key: "allergens" | "tags", value: string) => {
    const list = formik.values[key];
    void formik.setFieldValue(key, list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <form onSubmit={formik.handleSubmit} className="space-y-3">
          <DialogHeader>
            <DialogTitle>{item ? t("admin.hosp.restaurant.editItem") : t("admin.hosp.restaurant.addItem")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
            <div>
              <Label>{t("admin.ops.common.name")} *</Label>
              <Input {...formik.getFieldProps("name")} />
              {formik.touched.name && formik.errors.name ? <p className="mt-1 text-xs text-destructive">{formik.errors.name}</p> : null}
            </div>
            <div>
              <Label>{t("admin.hosp.restaurant.price")} *</Label>
              <Input type="number" step="0.01" {...formik.getFieldProps("price")} />
              {formik.touched.price && formik.errors.price ? <p className="mt-1 text-xs text-destructive">{formik.errors.price}</p> : null}
            </div>
          </div>
          <div>
            <Label>{t("admin.ops.common.details")}</Label>
            <Textarea rows={2} placeholder={t("admin.hosp.restaurant.descriptionHint")} {...formik.getFieldProps("description")} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t("admin.hosp.restaurant.category")}</Label>
              <Select value={formik.values.categoryId} onValueChange={(v) => formik.setFieldValue("categoryId", v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("admin.hosp.restaurant.uncategorised")}</SelectItem>
                  {menu?.categories.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{t("admin.hosp.inventory.taxPercent")}</Label>
              <Input type="number" min="0" max="100" {...formik.getFieldProps("taxPercent")} />
            </div>
          </div>
          <div>
            <Label>{t("admin.hosp.restaurant.photoUrl")}</Label>
            <Input placeholder="https://…" {...formik.getFieldProps("photoUrl")} />
            {formik.errors.photoUrl ? <p className="mt-1 text-xs text-destructive">{formik.errors.photoUrl}</p> : null}
          </div>
          <div>
            <Label>{t("admin.hosp.restaurant.tags")}</Label>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {MENU_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleIn("tags", tag)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs transition-colors",
                    formik.values.tags.includes(tag) ? "border-primary bg-primary/10 font-semibold text-primary" : "border-border hover:border-primary/40",
                  )}
                >
                  {t(`admin.hosp.tags.${tag}`)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label>{t("admin.hosp.restaurant.allergensLabel")}</Label>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {MENU_ALLERGENS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggleIn("allergens", a)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs transition-colors",
                    formik.values.allergens.includes(a) ? "border-destructive/40 bg-destructive/10 font-semibold text-destructive" : "border-border hover:border-primary/40",
                  )}
                >
                  {t(`admin.hosp.allergens.${a}`)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label>{t("admin.hosp.restaurant.linkStock")}</Label>
            <Select value={formik.values.inventoryItemId} onValueChange={(v) => formik.setFieldValue("inventoryItemId", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                <SelectItem value="none">{t("admin.hosp.restaurant.noStockLink")}</SelectItem>
                {inventory
                  .filter((i) => i.isActive && i.trackStock)
                  .map((i) => (
                    <SelectItem key={i.id} value={String(i.id)}>
                      {i.name} ({i.stockQty})
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <p className="mt-1 text-xs text-muted-foreground">{t("admin.hosp.restaurant.linkStockHint")}</p>
          </div>
          <DialogFooter className="items-center sm:justify-between">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={formik.values.isAvailable} onCheckedChange={(c) => formik.setFieldValue("isAvailable", c)} />
              {t("admin.hosp.restaurant.available")}
            </label>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                {t("admin.ops.common.cancel")}
              </Button>
              <Button type="submit" disabled={saving}>
                {t("admin.ops.common.save")}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
