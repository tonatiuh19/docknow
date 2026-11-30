import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { Anchor, Printer } from "lucide-react";
import MetaHelmet from "@/components/MetaHelmet";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import { Button } from "@/components/ui/button";
import { useOpsMarina } from "@/hooks/useOpsMarina";
import { useAppLocale } from "@/i18n/useAppLocale";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchInvoiceDetail } from "@/store/slices/invoicingSlice";

/** Clean, printer-friendly billing document (browser "Save as PDF"). */
export default function AdminInvoicePrint() {
  const { publicId } = useParams();
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinaId, money } = useOpsMarina();
  const { detail: inv, error } = useAppSelector((s) => s.invoicing);

  useEffect(() => {
    if (marinaId && publicId) void dispatch(fetchInvoiceDetail({ marinaId, publicId }));
  }, [dispatch, marinaId, publicId]);

  const m = (n: number) => money(n, inv?.currencyCode);

  return (
    <div className="min-h-screen bg-secondary py-8 print:bg-background print:py-0">
      <MetaHelmet title={inv?.docNumber || t("admin.ops.invoicing.title")} />
      <div className="mx-auto mb-4 flex max-w-3xl justify-end px-4 print:hidden">
        <Button onClick={() => window.print()} disabled={!inv}>
          <Printer className="mr-1.5 h-4 w-4" />
          {t("admin.ops.invoicing.printNow")}
        </Button>
      </div>
      <AdminErrorMessage error={error} className="mx-auto max-w-3xl" />
      {inv ? (
        <article className="mx-auto max-w-3xl rounded-2xl bg-card p-10 shadow-lg print:rounded-none print:shadow-none">
          <header className="flex flex-col gap-6 border-b border-border pb-6 sm:flex-row sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-primary">
                <Anchor className="h-6 w-6" />
                <span className="text-xl font-bold">{inv.marina.name}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {[inv.marina.address, inv.marina.city, inv.marina.country].filter(Boolean).join(", ")}
              </p>
              <p className="text-sm text-muted-foreground">
                {[inv.marina.contactEmail, inv.marina.contactPhone].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-2xl font-bold uppercase tracking-wide text-foreground">
                {t(`admin.ops.invoicing.docTypes.${inv.docType}`)}
              </p>
              <p className="font-mono text-sm">{inv.docNumber || t("admin.ops.invoicing.draftNumber")}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("admin.ops.invoicing.issueDate")}: {inv.issueDate ? formatAdminDate(inv.issueDate) : "—"}
              </p>
              {inv.dueDate ? (
                <p className="text-sm text-muted-foreground">
                  {t("admin.ops.invoicing.dueDate")}: {formatAdminDate(inv.dueDate)}
                </p>
              ) : null}
            </div>
          </header>

          <section className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">{t("admin.ops.invoicing.billTo")}</p>
              <p className="mt-1 font-semibold">{inv.client.fullName}</p>
              <p className="text-sm text-muted-foreground">{inv.client.email}</p>
              {inv.client.phone ? <p className="text-sm text-muted-foreground">{inv.client.phone}</p> : null}
            </div>
            {inv.boatName ? (
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">{t("admin.ops.common.vessel")}</p>
                <p className="mt-1 font-semibold">{inv.boatName}</p>
              </div>
            ) : null}
          </section>

          <table className="mt-8 w-full text-sm">
            <thead>
              <tr className="border-b-2 border-foreground text-left">
                <th className="py-2">{t("admin.ops.invoicing.lines.description")}</th>
                <th className="py-2 text-right">{t("admin.ops.invoicing.lines.qty")}</th>
                <th className="py-2 text-right">{t("admin.ops.invoicing.lines.price")}</th>
                <th className="py-2 text-right">{t("admin.ops.invoicing.lines.tax")}</th>
                <th className="py-2 text-right">{t("admin.ops.common.total")}</th>
              </tr>
            </thead>
            <tbody>
              {inv.items.map((it, i) => (
                <tr key={i} className="border-b border-border">
                  <td className="py-2">
                    {it.description}
                    {it.discountPercent ? <span className="ml-1 text-xs text-muted-foreground">(−{it.discountPercent}%)</span> : null}
                  </td>
                  <td className="py-2 text-right">
                    {it.quantity} {it.unitLabel || ""}
                  </td>
                  <td className="py-2 text-right">{m(it.unitPrice)}</td>
                  <td className="py-2 text-right">{Math.round(it.taxRate * 10000) / 100}%</td>
                  <td className="py-2 text-right font-medium">{m(it.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto mt-6 w-full max-w-xs space-y-1 text-sm">
            <div className="flex justify-between">
              <span>{t("admin.ops.invoicing.subtotal")}</span>
              <span>{m(inv.subtotal - inv.discountTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>{t("admin.ops.invoicing.tax")}</span>
              <span>{m(inv.taxTotal)}</span>
            </div>
            <div className="flex justify-between border-t-2 border-foreground pt-2 text-lg font-bold">
              <span>{t("admin.ops.common.total")}</span>
              <span>{m(inv.total)}</span>
            </div>
            {inv.amountPaid > 0 ? (
              <>
                <div className="flex justify-between text-muted-foreground">
                  <span>{t("admin.ops.invoicing.paid")}</span>
                  <span>−{m(inv.amountPaid)}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span>{t("admin.ops.invoicing.balance")}</span>
                  <span>{m(inv.balance)}</span>
                </div>
              </>
            ) : null}
          </div>

          {inv.notes ? (
            <p className="mt-10 whitespace-pre-line border-t border-border pt-4 text-sm text-muted-foreground">{inv.notes}</p>
          ) : null}
        </article>
      ) : null}
    </div>
  );
}
