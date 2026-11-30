import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Anchor,
  Banknote,
  CreditCard,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingCart,
  Trash2,
  Undo2,
  Wallet,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import { AdminEmptyState } from "@/components/admin/AdminSidePanel";
import HostClientPicker from "@/components/admin/HostClientPicker";
import MetaHelmet from "@/components/MetaHelmet";
import OpsKpiCard from "@/components/admin/ops/OpsKpiCard";
import OpsStatusBadge from "@/components/admin/ops/OpsStatusBadge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOpsMarina } from "@/hooks/useOpsMarina";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  createPosSale,
  fetchInventory,
  fetchOutletMenu,
  fetchOutlets,
  fetchPosSales,
  fetchPosStays,
  setMenu,
  voidPosSale,
} from "@/store/slices/hospitalitySlice";
import {
  posLineTotal,
  posTotals,
  stockLevel,
  type PosLineInput,
  type PosPaymentMethod,
  type PosSettlement,
} from "@shared/hospitality";
import { toast } from "sonner";

type CartLine = PosLineInput & { key: string };
type Tile = { key: string; name: string; price: number; taxRate: number; group: string; sub?: string; photo?: string | null; line: Omit<PosLineInput, "quantity"> ; disabled?: boolean };

export default function AdminPos() {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinaId, money } = useOpsMarina();
  const { outlets, inventory, menu, stays, sales, salesSummary, saving, error } = useAppSelector((s) => s.hospitality);
  const [outletId, setOutletId] = useState<string>("all");
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("all");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [settlement, setSettlement] = useState<PosSettlement>("paid");
  const [method, setMethod] = useState<PosPaymentMethod>("card");
  const [stayQ, setStayQ] = useState("");
  const [bookingId, setBookingId] = useState<number | null>(null);
  const [client, setClient] = useState<{ id: number; name: string; email: string } | null>(null);
  const [emailInvoice, setEmailInvoice] = useState(true);
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");

  useEffect(() => {
    if (!marinaId) return;
    void dispatch(fetchOutlets({ marinaId }));
    void dispatch(fetchInventory({ marinaId }));
  }, [dispatch, marinaId]);
  useEffect(() => {
    if (marinaId && outletId !== "all") void dispatch(fetchOutletMenu({ marinaId, outletId: Number(outletId) }));
    else dispatch(setMenu(null));
  }, [dispatch, marinaId, outletId]);
  const reloadSales = () => marinaId && void dispatch(fetchPosSales({ marinaId, outletId: outletId === "all" ? undefined : Number(outletId) }));
  useEffect(reloadSales, [dispatch, marinaId, outletId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!marinaId || settlement !== "charged_to_stay") return;
    const h = window.setTimeout(() => void dispatch(fetchPosStays({ marinaId, q: stayQ.trim() || undefined })), 250);
    return () => window.clearTimeout(h);
  }, [dispatch, marinaId, settlement, stayQ]);

  const tiles: Tile[] = useMemo(() => {
    const out: Tile[] = [];
    if (menu && outletId !== "all") {
      for (const it of menu.items) {
        if (!it.isAvailable) continue;
        out.push({
          key: `m${it.id}`,
          name: it.name,
          price: it.price,
          taxRate: it.taxRate,
          group: menu.categories.find((c) => c.id === it.categoryId)?.name || t("admin.hosp.pos.menu"),
          photo: it.photoUrl,
          line: { source: "menu", menuItemId: it.id, description: it.name, unitPrice: it.price, taxRate: it.taxRate },
        });
      }
    }
    for (const it of inventory) {
      if (!it.isActive) continue;
      if (outletId !== "all" && it.outletId != null && String(it.outletId) !== outletId) continue;
      const level = stockLevel(it);
      out.push({
        key: `i${it.id}`,
        name: it.name,
        price: it.salePrice,
        taxRate: it.taxRate,
        group: it.category || t("admin.hosp.pos.products"),
        sub: it.trackStock ? `${it.stockQty} ${it.unitLabel || ""}` : undefined,
        line: { source: "inventory", inventoryItemId: it.id, description: it.name, unitPrice: it.salePrice, taxRate: it.taxRate },
        disabled: level === "out",
      });
    }
    return out;
  }, [menu, inventory, outletId, t]);

  const groups = [...new Set(tiles.map((x) => x.group))];
  const visible = tiles.filter((x) => (group === "all" || x.group === group) && (!q || x.name.toLowerCase().includes(q.toLowerCase())));
  const totals = posTotals(cart);

  const add = (tile: Tile) =>
    setCart((prev) => {
      const i = prev.findIndex((l) => l.key === tile.key);
      if (i >= 0) return prev.map((l, j) => (j === i ? { ...l, quantity: l.quantity + 1 } : l));
      return [...prev, { ...tile.line, key: tile.key, quantity: 1 }];
    });
  const setQty = (key: string, qty: number) =>
    setCart((prev) => (qty <= 0 ? prev.filter((l) => l.key !== key) : prev.map((l) => (l.key === key ? { ...l, quantity: qty } : l))));

  const canCharge =
    cart.length > 0 &&
    (settlement === "paid" || (settlement === "charged_to_stay" && bookingId) || (settlement === "invoiced" && client));

  const complete = async () => {
    if (!marinaId || !canCharge) return;
    const res = await dispatch(
      createPosSale({
        marinaId,
        outletId: outletId === "all" ? null : Number(outletId),
        lines: cart.map(({ key: _key, ...l }) => l),
        settlement,
        paymentMethod: settlement === "paid" ? method : undefined,
        bookingId: settlement === "charged_to_stay" ? bookingId ?? undefined : undefined,
        userId: settlement === "invoiced" ? client?.id : undefined,
        emailInvoice: settlement === "invoiced" ? emailInvoice : undefined,
      }),
    );
    if (createPosSale.fulfilled.match(res)) {
      toast.success(t(`admin.hosp.pos.done.${settlement}`, { number: res.payload.sale.saleNumber, total: money(res.payload.sale.total) }));
      for (const low of res.payload.lowStock) toast.warning(t("admin.hosp.pos.lowStock", { name: low.name, qty: low.stockQty }));
      setCart([]);
      setBookingId(null);
      void dispatch(fetchInventory({ marinaId }));
      reloadSales();
    } else toast.error(res.payload as string);
  };

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.hosp.pos.title")} />
      <div className="space-y-5">
        <AdminPageHeader
          icon={ShoppingCart}
          title={t("admin.hosp.pos.title")}
          description={t("admin.hosp.pos.subtitle")}
          actions={
            <Select value={outletId} onValueChange={(v) => { setOutletId(v); setGroup("all"); }}>
              <SelectTrigger className="w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("admin.hosp.pos.allOutlets")}</SelectItem>
                {outlets.filter((o) => o.isActive).map((o) => (
                  <SelectItem key={o.id} value={String(o.id)}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />
        <AdminErrorMessage error={error} />

        <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" placeholder={t("admin.hosp.pos.search")} value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
            </div>
            <div className="flex gap-1 overflow-x-auto pb-1">
              {["all", ...groups].map((g) => (
                <Button key={g} size="sm" variant={group === g ? "default" : "outline"} className="shrink-0 rounded-full" onClick={() => setGroup(g)}>
                  {g === "all" ? t("admin.ops.common.all") : g}
                </Button>
              ))}
            </div>
            {visible.length ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {visible.map((tile) => {
                  const inCart = cart.find((l) => l.key === tile.key);
                  return (
                    <motion.button
                      key={tile.key}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      disabled={tile.disabled}
                      onClick={() => add(tile)}
                      className={cn(
                        "relative flex min-h-[96px] flex-col justify-between rounded-2xl border bg-card p-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40",
                        inCart ? "border-primary ring-2 ring-primary/20" : "border-border",
                      )}
                    >
                      {inCart ? (
                        <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground">
                          {inCart.quantity}
                        </span>
                      ) : null}
                      <span className="line-clamp-2 text-sm font-semibold leading-tight">{tile.name}</span>
                      <span className="mt-2 flex items-end justify-between gap-1">
                        <span className="font-bold text-primary">{money(tile.price)}</span>
                        {tile.sub ? <span className="text-[10px] text-muted-foreground">{tile.sub}</span> : null}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            ) : (
              <AdminEmptyState icon={<ShoppingCart className="h-5 w-5" />} title={t("admin.hosp.pos.noProducts")} description={t("admin.hosp.pos.noProductsHint")} />
            )}
            <form
              className="flex gap-2 rounded-2xl border border-dashed border-border p-2"
              onSubmit={(e) => {
                e.preventDefault();
                const price = Number(customPrice);
                if (!customName.trim() || !(price >= 0) || customPrice === "") return;
                setCart((prev) => [...prev, { key: `c${Date.now()}`, source: "custom", description: customName.trim(), unitPrice: price, taxRate: 0, quantity: 1 }]);
                setCustomName("");
                setCustomPrice("");
              }}
            >
              <Input placeholder={t("admin.hosp.pos.customItem")} value={customName} onChange={(e) => setCustomName(e.target.value)} />
              <Input className="w-28" type="number" step="0.01" placeholder={t("admin.hosp.pos.price")} value={customPrice} onChange={(e) => setCustomPrice(e.target.value)} />
              <Button type="submit" variant="outline">
                <Plus className="h-4 w-4" />
              </Button>
            </form>
          </div>

          <aside className="h-fit rounded-3xl border border-border bg-card p-4 shadow-sm xl:sticky xl:top-4">
            <p className="flex items-center gap-2 font-semibold">
              <ShoppingCart className="h-4 w-4 text-primary" />
              {t("admin.hosp.pos.ticket")}
            </p>
            <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
              <AnimatePresence>
                {cart.map((l) => (
                  <motion.div key={l.key} layout initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="flex items-center gap-2 rounded-xl bg-muted/40 px-2 py-1.5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{l.description}</span>
                      <span className="block text-xs text-muted-foreground">{money(l.unitPrice)}</span>
                    </span>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setQty(l.key, l.quantity - 1)} aria-label="-">
                      {l.quantity === 1 ? <Trash2 className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
                    </Button>
                    <span className="w-6 text-center text-sm font-semibold">{l.quantity}</span>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setQty(l.key, l.quantity + 1)} aria-label="+">
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="w-16 text-right text-sm font-semibold">{money(posLineTotal(l))}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
              {!cart.length ? <p className="py-6 text-center text-sm text-muted-foreground">{t("admin.hosp.pos.emptyCart")}</p> : null}
            </div>
            <div className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>{t("admin.ops.invoicing.subtotal")}</span>
                <span>{money(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>{t("admin.ops.invoicing.tax")}</span>
                <span>{money(totals.taxTotal)}</span>
              </div>
              <div className="flex justify-between text-xl font-bold">
                <span>{t("admin.ops.common.total")}</span>
                <span>{money(totals.total)}</span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-muted/60 p-1">
              {(["paid", "charged_to_stay", "invoiced"] as PosSettlement[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSettlement(s)}
                  className={cn("rounded-lg py-1.5 text-xs transition-all", settlement === s ? "bg-card font-semibold shadow-sm" : "text-muted-foreground")}
                >
                  {t(`admin.hosp.pos.settlement.${s}`)}
                </button>
              ))}
            </div>
            <div className="mt-3">
              {settlement === "paid" ? (
                <div className="grid grid-cols-4 gap-1.5">
                  {([["card", CreditCard], ["cash", Banknote], ["transfer", Wallet], ["other", Receipt]] as const).map(([m, Icon]) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      className={cn("flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] transition-all", method === m ? "border-primary bg-primary/10 text-primary" : "border-border")}
                    >
                      <Icon className="h-4 w-4" />
                      {t(`admin.hosp.pos.methods.${m}`)}
                    </button>
                  ))}
                </div>
              ) : settlement === "charged_to_stay" ? (
                <div className="space-y-2">
                  <Input placeholder={t("admin.hosp.pos.searchStay")} value={stayQ} onChange={(e) => setStayQ(e.target.value)} />
                  <div className="max-h-40 space-y-1 overflow-y-auto">
                    {stays.map((s) => (
                      <button
                        key={s.bookingId}
                        type="button"
                        onClick={() => setBookingId(s.bookingId)}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-xl border px-2 py-1.5 text-left text-sm",
                          bookingId === s.bookingId ? "border-primary bg-primary/10" : "border-border hover:bg-muted/50",
                        )}
                      >
                        <span className="flex h-7 min-w-10 items-center justify-center rounded-lg bg-primary/10 px-1 text-xs font-bold text-primary">
                          <Anchor className="mr-0.5 h-3 w-3" />
                          {s.slipNumber || "—"}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{s.guestName}</span>
                          <span className="block truncate text-xs text-muted-foreground">{s.boatName}</span>
                        </span>
                      </button>
                    ))}
                    {!stays.length ? <p className="text-xs text-muted-foreground">{t("admin.hosp.pos.noStays")}</p> : null}
                  </div>
                </div>
              ) : marinaId ? (
                <div className="space-y-2">
                  <HostClientPicker
                    marinaId={String(marinaId)}
                    selectedUserId={client?.id ?? ""}
                    selectedLabel={client?.name}
                    selectedEmail={client?.email}
                    onSelect={(c) => setClient({ id: c.id, name: c.full_name, email: c.email })}
                  />
                  <label className="flex items-center gap-2 text-xs">
                    <Checkbox checked={emailInvoice} onCheckedChange={(c) => setEmailInvoice(c === true)} />
                    {t("admin.hosp.pos.emailInvoice")}
                  </label>
                </div>
              ) : null}
            </div>
            <Button className="mt-4 h-12 w-full text-base" disabled={!canCharge || saving} onClick={() => void complete()}>
              {t(`admin.hosp.pos.cta.${settlement}`, { total: money(totals.total) })}
            </Button>
          </aside>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <OpsKpiCard icon={Receipt} label={t("admin.hosp.pos.kpi.sales")} value={salesSummary?.salesCount ?? 0} index={0} />
          <OpsKpiCard icon={Wallet} label={t("admin.hosp.pos.kpi.revenue")} value={money(salesSummary?.revenue)} tone="primary" index={1} />
          <OpsKpiCard icon={Anchor} label={t("admin.hosp.pos.kpi.charged")} value={money(salesSummary?.chargedToStays)} index={2} />
          <OpsKpiCard icon={Receipt} label={t("admin.hosp.pos.kpi.invoiced")} value={money(salesSummary?.invoiced)} index={3} />
        </div>
        <AdminSectionCard title={t("admin.hosp.pos.todaySales")} icon={Receipt}>
          {sales.length ? (
            <div className="space-y-1">
              {sales.map((s) => (
                <div key={s.publicId} className={cn("flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 hover:bg-muted/40", s.status === "void" && "opacity-50")}>
                  <span className="min-w-0">
                    <span className="font-mono text-sm font-semibold">{s.saleNumber}</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {new Date(s.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {s.outletName || t("admin.hosp.pos.allOutlets")} ·{" "}
                      {t("admin.hosp.pos.lines", { count: s.lineCount })}
                      {s.slipNumber ? ` · ${s.slipNumber}` : ""}
                      {s.clientName ? ` · ${s.clientName}` : ""}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <OpsStatusBadge
                      status={s.status === "void" ? "void" : s.settlement === "paid" ? "paid" : "sent"}
                      label={s.status === "void" ? t("admin.hosp.pos.void") : s.settlement === "paid" ? t(`admin.hosp.pos.methods.${s.paymentMethod || "other"}`) : t(`admin.hosp.pos.settlement.${s.settlement}`)}
                    />
                    {s.invoicePublicId ? (
                      <Link to={`/admin/invoicing?open=${s.invoicePublicId}`} className="text-xs text-primary hover:underline">
                        {t("admin.hosp.pos.viewInvoice")}
                      </Link>
                    ) : null}
                    <span className="w-20 text-right font-semibold">{money(s.total)}</span>
                    {s.status !== "void" ? (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        title={t("admin.hosp.pos.voidSale")}
                        onClick={() =>
                          marinaId &&
                          void dispatch(voidPosSale({ marinaId, publicId: s.publicId })).then((r) => {
                            if (voidPosSale.fulfilled.match(r)) {
                              toast.success(t("admin.hosp.pos.voided"));
                              void dispatch(fetchInventory({ marinaId }));
                              reloadSales();
                            }
                          })
                        }
                      >
                        <Undo2 className="h-4 w-4" />
                      </Button>
                    ) : null}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t("admin.hosp.pos.noSales")}</p>
          )}
        </AdminSectionCard>
      </div>
    </AdminLayout>
  );
}
