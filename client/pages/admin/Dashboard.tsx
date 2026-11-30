import React, { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { format } from "date-fns";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  Building2,
  Users,
  Ship,
  ClipboardCheck,
  LifeBuoy,
  Palette,
  ArrowRight,
  Anchor,
  AlertCircle,
  FileCheck,
  Bell,
  LayoutGrid,
  PlusCircle,
  RefreshCw,
  MapPin,
} from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import GoLiveChecklistCard from "@/components/admin/GoLiveChecklistCard";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import MarinaConditionsPanel from "@/components/admin/MarinaConditionsPanel";
import { AdminDashboardSkeleton } from "@/components/admin/AdminSkeletons";
import MetaHelmet from "@/components/MetaHelmet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchDashboardStats } from "@/store/slices/adminDashboardSlice";
import { fetchMarinaConditions } from "@/store/slices/marinaConditionsSlice";
import {
  selectCanManageAnyPortalBranding,
  selectSelectedPortalMarina,
} from "@/store/slices/hostPortalSlice";
import {
  bookingStatusTone,
  revenueChangePercent,
  statusCount,
  type HostDashboardActionItem,
} from "@shared/hostDashboard";
import { useAppLocale } from "@/i18n/useAppLocale";
import { dateFnsLocaleFor } from "@/i18n/format";
import {
  translateActionItem,
  translateBookingStatus,
} from "@/lib/adminDashboardLabels";
import type { TFunction } from "i18next";

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
};

function ActionIcon({ type }: { type: HostDashboardActionItem["type"] }) {
  switch (type) {
    case "approval":
      return <AlertCircle className="h-4 w-4" />;
    case "documents":
      return <FileCheck className="h-4 w-4" />;
    case "arrival":
      return <Anchor className="h-4 w-4" />;
    case "support":
      return <LifeBuoy className="h-4 w-4" />;
    default:
      return <ClipboardCheck className="h-4 w-4" />;
  }
}

function RevenueBarChart({
  data,
  formatCurrency,
  t,
}: {
  data: { month: string; revenue: number; bookings: number }[];
  formatCurrency: (value: number | null | undefined) => string;
  t: TFunction;
}) {
  const maxRevenue = Math.max(...data.map((row) => row.revenue), 1);

  return (
    <div className="h-[280px] w-full">
      <div className="flex h-[220px] items-end gap-2 sm:gap-3">
        {data.map((row) => {
          const heightPct = Math.max(
            (row.revenue / maxRevenue) * 100,
            row.revenue > 0 ? 6 : 0,
          );
          const formattedRevenue = formatCurrency(row.revenue);
          return (
            <div
              key={row.month}
              className="group flex min-w-0 flex-1 flex-col items-center gap-2"
            >
              <div className="relative flex h-full w-full items-end">
                <div
                  className="w-full rounded-t-lg bg-primary shadow-sm transition-all group-hover:bg-primary/85"
                  style={{ height: `${heightPct}%` }}
                  title={t("admin.dashboard.chartMonthTooltip", {
                    month: row.month,
                    amount: formattedRevenue,
                  })}
                />
                <div className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-[11px] font-medium text-popover-foreground shadow-md group-hover:block">
                  {formattedRevenue}
                  <span className="text-muted-foreground">
                    {" "}
                    · {t("common.bookings", { count: row.bookings })}
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-medium text-muted-foreground">
                {row.month}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  trend,
  delay = 0,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  trend?: { value: number | null; label: string } | null;
  delay?: number;
}) {
  const trendUp = trend?.value != null && trend.value >= 0;

  return (
    <motion.div {...fadeUp} transition={{ delay }}>
      <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.04] to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
              {value}
            </p>
            {hint && (
              <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
            )}
            {trend?.value != null && (
              <div
                className={cn(
                  "mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                  trendUp
                    ? "bg-primary/10 text-primary"
                    : "bg-destructive/10 text-destructive",
                )}
              >
                {trendUp ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {Math.abs(trend.value)}% {trend.label}
              </div>
            )}
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

const AdminDashboard = () => {
  const {
    t,
    appLocale,
    formatAdminDate,
    formatDashboardCurrency,
    formatDashboardPercent: formatPercent,
  } = useAppLocale();
  const dispatch = useAppDispatch();
  const { stats, isLoading, error } = useAppSelector(
    (state) => state.adminDashboard,
  );
  const { host } = useAppSelector((state) => state.hostAuth);
  const selectedMarina = useAppSelector(selectSelectedPortalMarina);
  // Use selectedMarinaId (not selectedMarina?.id) so a stored selection fetches
  // filtered stats immediately — before the marina list loads. Using the object
  // selector briefly yielded null and fired fleet-wide stats that could win a race.
  const selectedMarinaId = useAppSelector(
    (state) => state.hostPortal.selectedMarinaId,
  );
  const canManageBranding = useAppSelector(selectCanManageAnyPortalBranding);
  const {
    data: conditionsData,
    loading: conditionsLoading,
    error: conditionsError,
  } = useAppSelector((state) => state.marinaConditions);

  useEffect(() => {
    dispatch(fetchDashboardStats(selectedMarinaId));
  }, [dispatch, selectedMarinaId]);

  useEffect(() => {
    if (selectedMarinaId) {
      dispatch(fetchMarinaConditions(selectedMarinaId));
    }
  }, [dispatch, selectedMarinaId]);

  const quickLinks = useMemo(
    () =>
      [
        {
          id: "calendar",
          label: t("admin.dashboard.quickLink.calendar.label"),
          description: t("admin.dashboard.quickLink.calendar.description"),
          href: "/admin/bookings",
          icon: Calendar,
        },
        {
          id: "newBooking",
          label: t("admin.dashboard.quickLink.newBooking.label"),
          description: t("admin.dashboard.quickLink.newBooking.description"),
          href: "/admin/bookings",
          icon: PlusCircle,
        },
        {
          id: "clients",
          label: t("admin.dashboard.quickLink.clients.label"),
          description: t("admin.dashboard.quickLink.clients.description"),
          href: "/admin/clients",
          icon: Users,
        },
        {
          id: "slipMap",
          label: t("admin.dashboard.quickLink.slipMap.label"),
          description: t("admin.dashboard.quickLink.slipMap.description"),
          href: "/admin/slips",
          icon: Ship,
        },
        {
          id: "preCheckout",
          label: t("admin.dashboard.quickLink.preCheckout.label"),
          description: t("admin.dashboard.quickLink.preCheckout.description"),
          href: "/admin/pre-checkout",
          icon: ClipboardCheck,
        },
        {
          id: "payments",
          label: t("admin.dashboard.quickLink.payments.label"),
          description: t("admin.dashboard.quickLink.payments.description"),
          href: "/admin/payments",
          icon: DollarSign,
        },
        {
          id: "marinas",
          label: t("admin.dashboard.quickLink.marinas.label"),
          description: t("admin.dashboard.quickLink.marinas.description"),
          href: "/admin/marinas",
          icon: Building2,
        },
        {
          id: "support",
          label: t("admin.dashboard.quickLink.support.label"),
          description: t("admin.dashboard.quickLink.support.description"),
          href: "/admin/support",
          icon: LifeBuoy,
        },
        ...(canManageBranding
          ? [
              {
                id: "branding",
                label: t("admin.dashboard.quickLink.branding.label"),
                description: t("admin.dashboard.quickLink.branding.description"),
                href: "/admin/portal-branding",
                icon: Palette,
              },
            ]
          : []),
      ].slice(0, 8),
    [t, canManageBranding],
  );

  const revenueTrend = revenueChangePercent(
    stats?.revenueThisMonth ?? 0,
    stats?.revenueLastMonth ?? 0,
  );

  const chartData = useMemo(
    () =>
      (stats?.revenueByMonth ?? []).map((row) => ({
        month: row.month.slice(5),
        revenue: row.revenue,
        bookings: row.bookings,
      })),
    [stats?.revenueByMonth],
  );

  const statusBreakdown = useMemo(
    () =>
      (stats?.bookingsByStatus ?? []).map((row) => ({
        status: row.status,
        label: translateBookingStatus(row.status, t),
        count: row.count,
      })),
    [stats?.bookingsByStatus, t],
  );

  const greetingName =
    host?.full_name?.split(" ")[0] ?? t("admin.dashboard.greetingFallback");
  const todayLabel = format(new Date(), "EEEE, MMMM d", {
    locale: dateFnsLocaleFor(appLocale),
  });

  if (isLoading && !stats) {
    return (
      <AdminLayout>
        <MetaHelmet
          title={t("admin.dashboard.title")}
          description={t("admin.dashboard.pageDescription")}
          noindex
        />
        <AdminDashboardSkeleton />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <MetaHelmet
        title={t("admin.dashboard.title")}
        description={t("admin.dashboard.pageDescription")}
        noindex
      />

      <div className="space-y-6">
        {/* Claimed directory listing: steps left before it takes DockNow bookings */}
        <GoLiveChecklistCard marinaId={selectedMarina?.id} />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <motion.div {...fadeUp}>
              <p className="text-sm font-medium text-muted-foreground">
                {todayLabel}
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {t("admin.dashboard.welcomeBackName", { name: greetingName })}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {selectedMarina
                  ? t("admin.dashboard.operationalOverviewMarina", {
                      marina: selectedMarina.name,
                    })
                  : t("admin.dashboard.operationalOverviewAll")}
              </p>
            </motion.div>
          </div>
          <div className="flex items-center gap-2">
            {stats?.unreadNotifications ? (
              <Badge
                variant="outline"
                className="gap-1 border-destructive/30 bg-destructive/5 text-destructive"
              >
                <Bell className="h-3.5 w-3.5" />
                {t("admin.dashboard.unreadNotifications", {
                  count: stats.unreadNotifications,
                })}
              </Badge>
            ) : null}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                dispatch(fetchDashboardStats(selectedMarinaId));
                if (selectedMarinaId) {
                  dispatch(fetchMarinaConditions(selectedMarinaId));
                }
              }}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              {t("common.refresh")}
            </Button>
          </div>
        </div>

        <AdminErrorMessage error={error} className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3" />

        <motion.div {...fadeUp} transition={{ delay: 0.05 }}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
            {quickLinks.map((link) => (
              <Link
                key={link.id}
                to={link.href}
                className="group rounded-2xl border border-border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-md"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <link.icon className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {link.label}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                  {link.description}
                </p>
              </Link>
            ))}
          </div>
        </motion.div>

        {stats?.actionItems && stats.actionItems.length > 0 && (
          <motion.div {...fadeUp} transition={{ delay: 0.06 }}>
            <AdminSectionCard
              title={t("admin.dashboard.needsAttention")}
              description={t("admin.dashboard.needsAttentionDescription")}
            >
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {stats.actionItems.map((item) => {
                  const labels = translateActionItem(item.type, item.count, t);
                  return (
                    <Link
                      key={item.id}
                      to={item.link}
                      className="group flex items-start gap-3 rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-primary/25 hover:bg-primary/[0.03]"
                    >
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                          item.priority === "high"
                            ? "bg-destructive/10 text-destructive"
                            : "bg-primary/10 text-primary",
                        )}
                      >
                        <ActionIcon type={item.type} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-foreground">
                            {labels.title}
                          </p>
                          {item.count != null && (
                            <Badge variant="secondary">{item.count}</Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {labels.description}
                        </p>
                      </div>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                    </Link>
                  );
                })}
              </div>
            </AdminSectionCard>
          </motion.div>
        )}

        {selectedMarina && (
          <motion.div {...fadeUp} transition={{ delay: 0.08 }}>
            <MarinaConditionsPanel
              data={conditionsData}
              loading={conditionsLoading}
              error={conditionsError}
            />
          </motion.div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          <KpiCard
            label={t("admin.dashboard.revenueThisMonth")}
            value={formatDashboardCurrency(stats?.revenueThisMonth)}
            hint={t("common.bookings", { count: stats?.bookingsThisMonth ?? 0 })}
            icon={DollarSign}
            trend={
              revenueTrend != null
                ? { value: revenueTrend, label: t("admin.dashboard.vsLastMonth") }
                : null
            }
            delay={0.08}
          />
          <KpiCard
            label={t("admin.dashboard.occupancy")}
            value={formatPercent(stats?.occupancyRate)}
            hint={t("admin.dashboard.totalSlipsHint", {
              count: stats?.totalSlips ?? 0,
            })}
            icon={LayoutGrid}
            delay={0.1}
          />
          <KpiCard
            label={t("admin.dashboard.arrivalsThisWeek")}
            value={String(stats?.arrivalsThisWeek ?? 0)}
            hint={t("admin.dashboard.checkingInToday", {
              count: stats?.arrivalsToday ?? 0,
            })}
            icon={Anchor}
            delay={0.12}
          />
          <KpiCard
            label={t("admin.dashboard.pendingApproval")}
            value={String(stats?.pendingApprovalCount ?? 0)}
            hint={t("admin.dashboard.needsHostAction")}
            icon={AlertCircle}
            delay={0.14}
          />
          <KpiCard
            label={t("admin.dashboard.availableSlips")}
            value={String(stats?.availableSlips ?? 0)}
            hint={t("admin.dashboard.activeStays", {
              count: stats?.activeBookings ?? 0,
            })}
            icon={Ship}
            delay={0.16}
          />
          <KpiCard
            label={t("admin.dashboard.crmClients")}
            value={String(stats?.totalClients ?? 0)}
            hint={t("admin.dashboard.marinasCount", {
              count: stats?.totalMarinas ?? 0,
            })}
            icon={Users}
            delay={0.18}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <motion.div
            {...fadeUp}
            transition={{ delay: 0.22 }}
            className="xl:col-span-2"
          >
            <AdminSectionCard
              title={t("admin.dashboard.revenueTrend")}
              description={t("admin.dashboard.revenueTrendDescriptionLong")}
            >
              {chartData.length > 0 ? (
                <RevenueBarChart
                  data={chartData}
                  formatCurrency={formatDashboardCurrency}
                  t={t}
                />
              ) : (
                <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                  {t("admin.dashboard.noRevenueData")}
                </div>
              )}
            </AdminSectionCard>
          </motion.div>

          <motion.div {...fadeUp} transition={{ delay: 0.24 }}>
            <AdminSectionCard
              title={t("admin.dashboard.bookingPipeline")}
              description={t("admin.dashboard.bookingPipelineDescription")}
            >
              <div className="space-y-3">
                {statusBreakdown.length > 0 ? (
                  statusBreakdown.map((row) => {
                    const total = stats?.totalBookings || 1;
                    const pct = Math.round((row.count / total) * 100);
                    return (
                      <div key={row.status}>
                        <div className="mb-1.5 flex items-center justify-between text-sm">
                          <span className="capitalize text-foreground">
                            {row.label}
                          </span>
                          <span className="font-semibold text-foreground">
                            {row.count}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${Math.max(pct, 4)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    {t("admin.dashboard.noBookingsYet")}
                  </p>
                )}

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
                  <div className="rounded-xl bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">
                      {t("status.booking.confirmed")}
                    </p>
                    <p className="text-xl font-bold text-foreground">
                      {statusCount(stats?.bookingsByStatus, "confirmed")}
                    </p>
                  </div>
                  <div className="rounded-xl bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">
                      {t("admin.dashboard.pendingDocs")}
                    </p>
                    <p className="text-xl font-bold text-foreground">
                      {stats?.pendingDocumentReviews ?? 0}
                    </p>
                  </div>
                </div>
              </div>
            </AdminSectionCard>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <motion.div {...fadeUp} transition={{ delay: 0.26 }}>
            <AdminSectionCard
              title={t("admin.dashboard.upcomingArrivals")}
              description={t("admin.dashboard.next7Days")}
              toolbar={
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/admin/bookings">
                    {t("admin.dashboard.viewAll")}
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
              }
            >
              {stats?.upcomingArrivals && stats.upcomingArrivals.length > 0 ? (
                <div className="space-y-2">
                  {stats.upcomingArrivals.map((arrival) => {
                    const formattedDate = formatAdminDate(arrival.check_in_date);
                    const dateParts = formattedDate.split(" ");
                    return (
                      <div
                        key={arrival.id}
                        className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/50 p-3"
                      >
                        <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <span className="text-[10px] font-semibold uppercase leading-none">
                            {dateParts[0]}
                          </span>
                          <span className="text-sm font-bold leading-none">
                            {dateParts[1]}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-foreground">
                            {arrival.guest_name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {arrival.marina_name}
                            {arrival.slip_number
                              ? ` · ${t("admin.bookings.blocked.slipLabel", { number: arrival.slip_number })}`
                              : ""}
                            {arrival.boat_name ? ` · ${arrival.boat_name}` : ""}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <Badge
                            variant="outline"
                            className={cn(
                              "capitalize",
                              bookingStatusTone(arrival.status),
                            )}
                          >
                            {translateBookingStatus(arrival.status, t)}
                          </Badge>
                          {!arrival.pre_checkout_completed && (
                            <span className="text-[10px] font-medium text-destructive">
                              {t("admin.dashboard.preCheckoutPending")}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  {t("admin.dashboard.noArrivalsNext7Days")}
                </div>
              )}
            </AdminSectionCard>
          </motion.div>

          <motion.div {...fadeUp} transition={{ delay: 0.28 }}>
            <AdminSectionCard
              title={t("admin.dashboard.recentBookings")}
              description={t("admin.dashboard.recentBookingsDescription")}
              toolbar={
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/admin/bookings">
                    {t("admin.dashboard.viewAll")}
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
              }
            >
              {stats?.recentBookings && stats.recentBookings.length > 0 ? (
                <div className="space-y-2">
                  {stats.recentBookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/50 p-3"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-bold text-foreground">
                        {booking.guest_name?.charAt(0) ?? "G"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-foreground">
                          {booking.guest_name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {booking.marina_name} ·{" "}
                          {formatAdminDate(booking.check_in_date)} –{" "}
                          {formatAdminDate(booking.check_out_date)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-semibold text-foreground">
                          {formatDashboardCurrency(Number(booking.total_amount))}
                        </p>
                        <Badge
                          variant="outline"
                          className={cn(
                            "mt-1 capitalize",
                            bookingStatusTone(booking.status),
                          )}
                        >
                          {translateBookingStatus(booking.status, t)}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  {t("admin.dashboard.noBookingsYet")}
                </div>
              )}
            </AdminSectionCard>
          </motion.div>
        </div>

        {stats?.marinaSnapshots && stats.marinaSnapshots.length > 0 && (
          <motion.div {...fadeUp} transition={{ delay: 0.3 }}>
            <AdminSectionCard
              title={t("admin.dashboard.marinaSnapshot")}
              description={
                selectedMarina
                  ? t("admin.dashboard.snapshotSelectedMarina")
                  : t("admin.dashboard.snapshotPortfolio")
              }
            >
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {stats.marinaSnapshots.map((marina) => {
                  const occupancy =
                    marina.total_slips > 0
                      ? Math.round(
                          (Number(marina.occupied_slips) / marina.total_slips) *
                            100,
                        )
                      : 0;
                  return (
                    <div
                      key={marina.id}
                      className="rounded-2xl border border-border bg-card p-5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {marina.name}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="h-3.5 w-3.5" />
                            {t("admin.dashboard.slipsAvailable", {
                              count: marina.available_slips,
                            })}
                          </p>
                        </div>
                        <Badge variant="outline">
                          {t("admin.dashboard.percentOccupied", {
                            percent: occupancy,
                          })}
                        </Badge>
                      </div>
                      <div className="mt-4 grid grid-cols-3 gap-2">
                        <div className="rounded-xl bg-muted/50 p-2.5 text-center">
                          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                            {t("admin.dashboard.snapshotRevenue")}
                          </p>
                          <p className="mt-1 text-sm font-bold text-foreground">
                            {formatDashboardCurrency(Number(marina.total_revenue))}
                          </p>
                        </div>
                        <div className="rounded-xl bg-muted/50 p-2.5 text-center">
                          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                            {t("admin.dashboard.snapshotPending")}
                          </p>
                          <p className="mt-1 text-sm font-bold text-foreground">
                            {marina.pending_bookings}
                          </p>
                        </div>
                        <div className="rounded-xl bg-muted/50 p-2.5 text-center">
                          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                            {t("admin.dashboard.snapshotSlips")}
                          </p>
                          <p className="mt-1 text-sm font-bold text-foreground">
                            {marina.total_slips}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </AdminSectionCard>
          </motion.div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
