import { useEffect, useMemo, useState } from "react";
import {
  DollarSign,
  TrendingUp,
  Download,
  Calendar,
  CreditCard,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import { AdminStatCardsSkeleton } from "@/components/admin/AdminSkeletons";
import MetaHelmet from "@/components/MetaHelmet";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppLocale } from "@/i18n/useAppLocale";
import {
  fetchAdminPayments,
  type PaymentData,
} from "@/store/slices/adminPaymentsSlice";
import type { TFunction } from "i18next";

const stripeStatusStyles: Record<
  string,
  { className: string; icon: React.ReactNode; labelKey: string }
> = {
  succeeded: {
    className: "bg-accent/10 text-accent border-accent/30",
    icon: <CheckCircle className="w-3 h-3" />,
    labelKey: "status.payment.success",
  },
  pending: {
    className: "bg-secondary text-secondary-foreground border-border",
    icon: <Calendar className="w-3 h-3" />,
    labelKey: "status.payment.pending",
  },
  requires_confirmation: {
    className: "bg-primary/10 text-primary border-primary/30",
    icon: <AlertCircle className="w-3 h-3" />,
    labelKey: "status.payment.requiresConfirmation",
  },
  requires_action: {
    className: "bg-muted text-muted-foreground border-border",
    icon: <AlertCircle className="w-3 h-3" />,
    labelKey: "status.payment.requiresAction",
  },
  error: {
    className: "bg-destructive/10 text-destructive border-destructive/30",
    icon: <AlertCircle className="w-3 h-3" />,
    labelKey: "status.payment.error",
  },
  no_payment_intent: {
    className: "bg-muted text-muted-foreground border-border",
    icon: <AlertCircle className="w-3 h-3" />,
    labelKey: "status.payment.noPaymentIntent",
  },
};

function getStripeStatusBadge(status: string, t: TFunction) {
  const config = stripeStatusStyles[status] || stripeStatusStyles.error;
  return (
    <Badge
      variant="outline"
      className={`${config.className} flex items-center gap-1 w-fit`}
    >
      {config.icon}
      {t(config.labelKey)}
    </Badge>
  );
}

function sortPayments(
  rows: PaymentData[],
  sortBy: string,
  sortDir: "ASC" | "DESC",
) {
  const sorted = [...rows].sort((a, b) => {
    const av = (a as unknown as Record<string, unknown>)[sortBy];
    const bv = (b as unknown as Record<string, unknown>)[sortBy];
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    if (typeof av === "number" && typeof bv === "number") return av - bv;
    return String(av).localeCompare(String(bv));
  });
  return sortDir === "DESC" ? sorted.reverse() : sorted;
}

const AdminPayments = () => {
  const { t, formatAdminDate, formatDashboardCurrencyPrecise } = useAppLocale();
  const dispatch = useAppDispatch();
  const { payments, totals, loading, error } = useAppSelector(
    (state) => state.adminPayments,
  );
  const [sortBy, setSortBy] = useState("booking_date");
  const [sortDir, setSortDir] = useState<"ASC" | "DESC">("DESC");

  useEffect(() => {
    dispatch(fetchAdminPayments());
  }, [dispatch]);

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortDir((dir) => (dir === "ASC" ? "DESC" : "ASC"));
    } else {
      setSortBy(key);
      setSortDir("ASC");
    }
  };

  const sortedPayments = useMemo(
    () => sortPayments(payments, sortBy, sortDir),
    [payments, sortBy, sortDir],
  );

  const formatAmount = (amount: number | undefined) =>
    amount != null
      ? formatDashboardCurrencyPrecise(amount)
      : t("admin.payments.notAvailable");

  const columns: DataGridColumn<PaymentData>[] = useMemo(
    () => [
      {
        key: "booking_date",
        label: t("admin.payments.columns.date"),
        sortable: true,
        render: (row) => formatAdminDate(row.booking_date),
      },
      {
        key: "guest_name",
        label: t("admin.payments.columns.guest"),
        sortable: true,
        sticky: true,
        render: (row) => (
          <div>
            <p className="font-medium text-foreground">{row.guest_name}</p>
            <p className="text-xs text-muted-foreground">{row.guest_email}</p>
          </div>
        ),
      },
      {
        key: "marina_name",
        label: t("admin.payments.columns.marina"),
        sortable: true,
      },
      {
        key: "booking_id",
        label: t("admin.payments.columns.booking"),
        sortable: true,
        shrink: true,
        render: (row) => (
          <Badge variant="outline" className="text-primary border-primary/30">
            {t("admin.payments.bookingBadge", { id: row.booking_id })}
          </Badge>
        ),
      },
      {
        key: "stripe_payment_method",
        label: t("admin.payments.columns.method"),
        render: (row) => (
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-muted-foreground" />
            <span className="capitalize">
              {row.stripe_payment_method || t("admin.payments.notAvailable")}
            </span>
          </div>
        ),
      },
      {
        key: "stripe_status",
        label: t("admin.payments.columns.stripeStatus"),
        sortable: true,
        render: (row) => getStripeStatusBadge(row.stripe_status || "error", t),
      },
      {
        key: "total_amount",
        label: t("admin.payments.columns.amount"),
        sortable: true,
        className: "text-right",
        headerClassName: "text-right",
        render: (row) => (
          <div className="text-right font-semibold">
            <span>{formatAmount(row.total_amount)}</span>
            {row.stripe_amount && row.stripe_amount !== row.total_amount && (
              <span className="block text-xs text-muted-foreground font-normal">
                {t("admin.payments.stripeLabel")}:{" "}
                {formatAmount(row.stripe_amount)}
              </span>
            )}
          </div>
        ),
      },
    ],
    [t, formatAdminDate, formatDashboardCurrencyPrecise],
  );

  return (
    <AdminLayout>
      <MetaHelmet
        title={t("admin.payments.metaTitle")}
        description={t("admin.payments.metaDescription")}
        noindex
      />
      <div className="space-y-6">
        <AdminPageHeader
          icon={DollarSign}
          title={t("admin.payments.pageTitle")}
          description={t("admin.payments.pageDescription")}
          actions={
            <Button variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              {t("admin.payments.exportReport")}
            </Button>
          }
        />

        {loading ? (
          <AdminStatCardsSkeleton count={3} className="md:grid-cols-3" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {t("admin.payments.stats.totalEarnings")}
                    </p>
                    <h3 className="text-2xl font-bold text-foreground">
                      {formatAmount(totals.total_earned)}
                    </h3>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {t("admin.payments.stats.pendingPayout")}
                    </p>
                    <h3 className="text-2xl font-bold text-foreground">
                      {formatAmount(totals.pending_payout)}
                    </h3>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-secondary border border-border flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-foreground" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {t("admin.payments.stats.totalTransactions")}
                    </p>
                    <h3 className="text-2xl font-bold text-foreground">
                      {totals.total_transactions || 0}
                    </h3>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <AdminSectionCard
          title={t("admin.payments.paymentTransactions")}
          icon={DollarSign}
        >
          <AdminErrorMessage error={error} className="mb-3" />
          <DataGrid
            data={sortedPayments}
            columns={columns}
            rowKey={(row) => row.booking_id}
            sortBy={sortBy}
            sortDir={sortDir}
            onSort={handleSort}
            isLoading={loading}
            emptyMessage={t("admin.payments.emptyMessage")}
            mobileCard={(row) => (
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{row.guest_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatAdminDate(row.booking_date)} · {row.marina_name}
                    </p>
                  </div>
                  <span className="font-semibold">
                    {formatAmount(row.total_amount)}
                  </span>
                </div>
                <div className="mt-2">
                  {getStripeStatusBadge(row.stripe_status || "error", t)}
                </div>
              </div>
            )}
          />
        </AdminSectionCard>
      </div>
    </AdminLayout>
  );
};

export default AdminPayments;
