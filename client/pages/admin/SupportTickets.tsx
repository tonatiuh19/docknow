import { useEffect, useMemo, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LifeBuoy,
  Search,
  RefreshCw,
  CheckCircle,
  Clock,
  AlertCircle,
  MessageSquare,
  Loader2,
  Users,
  XCircle,
  CheckSquare,
  PhoneCall,
} from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminSupportThread from "@/components/admin/AdminSupportThread";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import { AdminStatCardsSkeleton } from "@/components/admin/AdminSkeletons";
import MetaHelmet from "@/components/MetaHelmet";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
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
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppLocale } from "@/i18n/useAppLocale";
import {
  fetchAdminTickets,
  updateTicketStatus,
  setAdminSupportFilters,
} from "@/store/slices/adminSupportSlice";
import { fetchHostMarinasForBookings } from "@/store/slices/adminBookingsSlice";
import { convertSupportTicketToTask } from "@/store/slices/hostTasksSlice";
import type { SupportTicket, SupportTicketStatus } from "@shared/api";
import type { TFunction } from "i18next";
import { toast } from "sonner";

const STATUS_STYLE: Record<
  string,
  { labelKey: string; className: string; icon: React.ReactNode }
> = {
  open: {
    labelKey: "status.support.open",
    className: "bg-primary/10 text-primary border-primary/30",
    icon: <AlertCircle className="w-3 h-3" />,
  },
  in_progress: {
    labelKey: "status.support.inProgress",
    className: "bg-secondary text-secondary-foreground border-border",
    icon: <Clock className="w-3 h-3" />,
  },
  waiting_response: {
    labelKey: "status.support.waiting",
    className: "bg-muted text-muted-foreground border-border",
    icon: <Users className="w-3 h-3" />,
  },
  waiting_customer: {
    labelKey: "status.support.waiting",
    className: "bg-muted text-muted-foreground border-border",
    icon: <Users className="w-3 h-3" />,
  },
  resolved: {
    labelKey: "status.support.resolved",
    className: "bg-accent/10 text-accent border-accent/30",
    icon: <CheckCircle className="w-3 h-3" />,
  },
  closed: {
    labelKey: "status.support.closed",
    className: "bg-muted text-muted-foreground border-border",
    icon: <XCircle className="w-3 h-3" />,
  },
};

const PRIORITY_STYLE: Record<string, { labelKey: string; className: string }> = {
  low: { labelKey: "status.supportPriority.low", className: "bg-muted text-muted-foreground" },
  medium: { labelKey: "status.supportPriority.medium", className: "bg-primary/10 text-primary" },
  high: {
    labelKey: "status.supportPriority.high",
    className: "bg-secondary text-secondary-foreground",
  },
  urgent: {
    labelKey: "status.supportPriority.urgent",
    className: "bg-destructive/10 text-destructive",
  },
};

const StatusBadge: React.FC<{ status: string; t: TFunction }> = ({ status, t }) => {
  const cfg = STATUS_STYLE[status] || STATUS_STYLE.open;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${cfg.className}`}
    >
      {cfg.icon}
      {t(cfg.labelKey)}
    </span>
  );
};

const PriorityBadge: React.FC<{ priority: string; t: TFunction }> = ({
  priority,
  t,
}) => {
  const cfg = PRIORITY_STYLE[priority] || PRIORITY_STYLE.medium;
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${cfg.className}`}>
      {t(cfg.labelKey)}
    </span>
  );
};

const StatCard: React.FC<{
  label: string;
  value: number;
  icon: React.ReactNode;
  iconWrapClassName: string;
}> = ({ label, value, icon, iconWrapClassName }) => (
  <Card>
    <CardContent className="p-5 flex items-center gap-4">
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconWrapClassName}`}
      >
        {icon}
      </div>
      <div>
        <p className="text-3xl font-bold text-foreground">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </CardContent>
  </Card>
);

function sortTickets(
  rows: SupportTicket[],
  sortBy: string,
  sortDir: "ASC" | "DESC",
) {
  const sorted = [...rows].sort((a, b) => {
    const av = (a as unknown as Record<string, unknown>)[sortBy];
    const bv = (b as unknown as Record<string, unknown>)[sortBy];
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    return String(av).localeCompare(String(bv));
  });
  return sortDir === "DESC" ? sorted.reverse() : sorted;
}

const AdminSupportTickets: React.FC = () => {
  const { t, formatAdminDate, formatAdminDateTime } = useAppLocale();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { tickets, total, loading, error, filters } = useAppSelector(
    (state) => state.adminSupport,
  );
  const marinas = useAppSelector((state) => state.adminBookings.marinas);
  const isPlatformAdmin = useAppSelector((state) => !!state.hostAuth.host?.is_platform_admin);

  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(
    null,
  );
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState("created_at");
  const [sortDir, setSortDir] = useState<"ASC" | "DESC">("DESC");
  const [convertTicket, setConvertTicket] = useState<SupportTicket | null>(
    null,
  );
  const [convertMarinaId, setConvertMarinaId] = useState<string>("");
  const [converting, setConverting] = useState(false);

  const load = useCallback(() => {
    dispatch(
      fetchAdminTickets({
        status: filters.status || undefined,
        category: filters.category || undefined,
        priority: filters.priority || undefined,
        search: filters.search || undefined,
      }),
    );
  }, [dispatch, filters]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    dispatch(fetchHostMarinasForBookings());
  }, [dispatch]);

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortDir((dir) => (dir === "ASC" ? "DESC" : "ASC"));
    } else {
      setSortBy(key);
      setSortDir("ASC");
    }
  };

  const sortedTickets = useMemo(
    () => sortTickets(tickets, sortBy, sortDir),
    [tickets, sortBy, sortDir],
  );

  const handleStatusUpdate = async (
    ticketNumber: string,
    status: SupportTicketStatus,
  ) => {
    setUpdatingStatus(ticketNumber);
    const result = await dispatch(updateTicketStatus({ ticketNumber, status }));
    setUpdatingStatus(null);
    if (
      updateTicketStatus.fulfilled.match(result) &&
      selectedTicket?.ticket_number === ticketNumber
    ) {
      setSelectedTicket((ticket) => (ticket ? { ...ticket, status } : null));
    }
  };

  const stats = {
    open: tickets.filter((ticket) => ticket.status === "open").length,
    in_progress: tickets.filter((ticket) => ticket.status === "in_progress").length,
    urgent: tickets.filter((ticket) => ticket.priority === "urgent").length,
    resolved: tickets.filter((ticket) => ticket.status === "resolved").length,
  };

  const statusOptions = [
    { value: "open", labelKey: "status.support.open" },
    { value: "in_progress", labelKey: "status.support.inProgress" },
    { value: "waiting_response", labelKey: "status.support.waiting" },
    { value: "resolved", labelKey: "status.support.resolved" },
    { value: "closed", labelKey: "status.support.closed" },
  ] as const;

  const categoryOptions = [
    "booking",
    "payment",
    "technical",
    "account",
    "marina",
    "other",
  ] as const;

  const priorityOptions = [
    { value: "low", labelKey: "status.supportPriority.low" },
    { value: "medium", labelKey: "status.supportPriority.medium" },
    { value: "high", labelKey: "status.supportPriority.high" },
    { value: "urgent", labelKey: "status.supportPriority.urgent" },
  ] as const;

  const columns: DataGridColumn<SupportTicket>[] = useMemo(
    () => [
      {
        key: "ticket_number",
        label: t("admin.support.columns.ticket"),
        sortable: true,
        sticky: true,
        render: (ticket) => (
          <div>
            <p className="font-mono text-xs text-primary font-semibold">
              {ticket.ticket_number}
            </p>
            <p className="text-sm font-medium mt-0.5 max-w-xs truncate">
              {ticket.subject}
            </p>
          </div>
        ),
      },
      {
        key: "name",
        label: t("admin.support.columns.customer"),
        sortable: true,
        render: (ticket) => (
          <div>
            <p className="text-sm font-medium">{ticket.name}</p>
            <p className="text-xs text-muted-foreground">{ticket.email}</p>
          </div>
        ),
      },
      {
        key: "category",
        label: t("admin.support.columns.category"),
        sortable: true,
        render: (ticket) => (
          <span className="capitalize text-sm">
            {t(`admin.support.categories.${ticket.category as (typeof categoryOptions)[number]}`, {
              defaultValue: ticket.category,
            })}
          </span>
        ),
      },
      {
        key: "priority",
        label: t("admin.support.columns.priority"),
        sortable: true,
        render: (ticket) => <PriorityBadge priority={ticket.priority} t={t} />,
      },
      {
        key: "status",
        label: t("admin.support.columns.status"),
        sortable: true,
        render: (ticket) => <StatusBadge status={ticket.status} t={t} />,
      },
      {
        key: "created_at",
        label: t("admin.support.columns.created"),
        sortable: true,
        render: (ticket) => (
          <span className="text-xs text-muted-foreground">
            {formatAdminDate(ticket.created_at)}
          </span>
        ),
      },
      {
        key: "actions",
        label: t("admin.support.columns.actions"),
        shrink: true,
        render: (ticket) => (
          <div onClick={(e) => e.stopPropagation()} role="presentation">
            <Select
              value={ticket.status}
              onValueChange={(v) =>
                handleStatusUpdate(
                  ticket.ticket_number,
                  v as SupportTicketStatus,
                )
              }
            >
              <SelectTrigger className="h-8 w-32 text-xs">
                {updatingStatus === ticket.ticket_number ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <SelectValue />
                )}
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {t(option.labelKey)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ),
      },
    ],
    [t, updatingStatus, formatAdminDate],
  );

  return (
    <AdminLayout>
      <MetaHelmet
        title={t("admin.support.metaTitle")}
        description={t("admin.support.metaDescription")}
        noindex
      />
      <div className="space-y-6">
        <AdminPageHeader
          icon={LifeBuoy}
          title={t("admin.support.pageTitle")}
          description={t("admin.support.pageDescription", { total })}
          actions={
            <>
              {isPlatformAdmin ? (
                <Button variant="outline" size="sm" asChild>
                  <Link to="/admin/support/phone-lines" data-testid="support-phone-lines-link">
                    <PhoneCall className="w-4 h-4 mr-2" />
                    {t("admin.nav.phoneLines")}
                  </Link>
                </Button>
              ) : null}
              <Button variant="outline" size="sm" onClick={load}>
                <RefreshCw
                  className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
                />
                {t("admin.support.refresh")}
              </Button>
            </>
          }
        />

        {loading && tickets.length === 0 ? (
          <AdminStatCardsSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label={t("admin.support.stats.open")}
              value={stats.open}
              icon={<AlertCircle className="w-5 h-5 text-primary" />}
              iconWrapClassName="bg-primary/10 border border-primary/20"
            />
            <StatCard
              label={t("admin.support.stats.inProgress")}
              value={stats.in_progress}
              icon={<Clock className="w-5 h-5 text-foreground" />}
              iconWrapClassName="bg-secondary border border-border"
            />
            <StatCard
              label={t("admin.support.stats.urgent")}
              value={stats.urgent}
              icon={<LifeBuoy className="w-5 h-5 text-destructive" />}
              iconWrapClassName="bg-destructive/10 border border-destructive/20"
            />
            <StatCard
              label={t("admin.support.stats.resolved")}
              value={stats.resolved}
              icon={<CheckCircle className="w-5 h-5 text-accent" />}
              iconWrapClassName="bg-accent/10 border border-accent/20"
            />
          </div>
        )}

        <AdminSectionCard
          toolbar={
            <>
              <div className="relative flex-1 min-w-48">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  value={filters.search}
                  onChange={(e) =>
                    dispatch(setAdminSupportFilters({ search: e.target.value }))
                  }
                  placeholder={t("admin.support.searchPlaceholder")}
                  className="pl-9 h-10"
                />
              </div>
              <Select
                value={filters.status || "all"}
                onValueChange={(v) =>
                  dispatch(
                    setAdminSupportFilters({ status: v === "all" ? "" : v }),
                  )
                }
              >
                <SelectTrigger className="w-36 h-10">
                  <SelectValue placeholder={t("admin.support.filters.status")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {t("admin.support.filters.allStatuses")}
                  </SelectItem>
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={filters.category || "all"}
                onValueChange={(v) =>
                  dispatch(
                    setAdminSupportFilters({ category: v === "all" ? "" : v }),
                  )
                }
              >
                <SelectTrigger className="w-36 h-10">
                  <SelectValue placeholder={t("admin.support.filters.category")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {t("admin.support.filters.allCategories")}
                  </SelectItem>
                  {categoryOptions.map((category) => (
                    <SelectItem key={category} value={category}>
                      {t(`admin.support.categories.${category}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={filters.priority || "all"}
                onValueChange={(v) =>
                  dispatch(
                    setAdminSupportFilters({ priority: v === "all" ? "" : v }),
                  )
                }
              >
                <SelectTrigger className="w-32 h-10">
                  <SelectValue placeholder={t("admin.support.filters.priority")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {t("admin.support.filters.allPriorities")}
                  </SelectItem>
                  {priorityOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          }
        >
          <AdminErrorMessage error={error} className="mb-3" />
          <DataGrid
            data={sortedTickets}
            columns={columns}
            rowKey={(ticket) => ticket.id}
            sortBy={sortBy}
            sortDir={sortDir}
            onSort={handleSort}
            isLoading={loading}
            emptyMessage={t("admin.support.emptyMessage")}
            onRowClick={(ticket) => setSelectedTicket(ticket)}
            mobileCard={(ticket) => (
              <button
                type="button"
                onClick={() => setSelectedTicket(ticket)}
                className="w-full rounded-lg border border-border bg-card p-4 text-left"
              >
                <p className="font-mono text-xs text-primary font-semibold">
                  {ticket.ticket_number}
                </p>
                <p className="font-medium mt-1">{ticket.subject}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <StatusBadge status={ticket.status} t={t} />
                  <PriorityBadge priority={ticket.priority} t={t} />
                </div>
              </button>
            )}
          />
        </AdminSectionCard>
      </div>

      <Dialog
        open={!!selectedTicket}
        onOpenChange={(open) => !open && setSelectedTicket(null)}
      >
        <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              {selectedTicket?.ticket_number}
              {selectedTicket?.source === "assistant" ? (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                  {t("admin.support.thread.fromAssistant")}
                </span>
              ) : null}
            </DialogTitle>
          </DialogHeader>
          {selectedTicket && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-muted/50 rounded-xl p-3">
                  <p className="text-xs text-muted-foreground mb-1">
                    {t("admin.support.detail.customer")}
                  </p>
                  <p className="font-medium">{selectedTicket.name}</p>
                  <p className="text-muted-foreground">{selectedTicket.email}</p>
                </div>
                <div className="bg-muted/50 rounded-xl p-3">
                  <p className="text-xs text-muted-foreground mb-1">
                    {t("admin.support.detail.details")}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    <StatusBadge status={selectedTicket.status} t={t} />
                    <PriorityBadge priority={selectedTicket.priority} t={t} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5 capitalize">
                    {t(
                      `admin.support.categories.${selectedTicket.category as (typeof categoryOptions)[number]}`,
                      { defaultValue: selectedTicket.category },
                    )}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">
                  {t("admin.support.detail.subject")}
                </p>
                <p className="font-medium">{selectedTicket.subject}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">
                  {t("admin.support.detail.conversation")}
                </p>
                <AdminSupportThread ticketNumber={selectedTicket.ticket_number} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">
                  {t("admin.support.detail.updateStatus")}
                </p>
                <Select
                  value={selectedTicket.status}
                  onValueChange={(v) =>
                    handleStatusUpdate(
                      selectedTicket.ticket_number,
                      v as SupportTicketStatus,
                    )
                  }
                >
                  <SelectTrigger className="h-9">
                    {updatingStatus === selectedTicket.ticket_number ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {t("admin.support.detail.updating")}
                      </div>
                    ) : (
                      <SelectValue />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.value === "waiting_response"
                          ? t("admin.support.detail.waitingForCustomer")
                          : t(option.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground">
                {t("admin.support.detail.createdAt", {
                  date: formatAdminDateTime(selectedTicket.created_at),
                })}
              </p>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => {
                  setConvertTicket(selectedTicket);
                  setConvertMarinaId(
                    marinas[0] ? String(marinas[0].id) : "",
                  );
                }}
              >
                <CheckSquare className="mr-2 h-4 w-4" />
                {t("admin.tasks.actions.convertTicket")}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!convertTicket}
        onOpenChange={(open) => {
          if (!open) setConvertTicket(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("admin.tasks.actions.convertTicket")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {convertTicket?.ticket_number} · {convertTicket?.subject}
            </p>
            <Select
              value={convertMarinaId || undefined}
              onValueChange={setConvertMarinaId}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("admin.tasks.filters.marina")} />
              </SelectTrigger>
              <SelectContent>
                {marinas.map((m) => (
                  <SelectItem key={m.id} value={String(m.id)}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConvertTicket(null)}>
              {t("admin.tasks.actions.cancel")}
            </Button>
            <Button
              disabled={!convertMarinaId || converting || !convertTicket}
              onClick={async () => {
                if (!convertTicket || !convertMarinaId) return;
                setConverting(true);
                const result = await dispatch(
                  convertSupportTicketToTask({
                    ticketId: convertTicket.id,
                    marinaId: Number(convertMarinaId),
                    title: convertTicket.subject,
                    priority: convertTicket.priority,
                  }),
                );
                setConverting(false);
                if (convertSupportTicketToTask.fulfilled.match(result)) {
                  toast.success(t("admin.tasks.converted"));
                  setConvertTicket(null);
                  setSelectedTicket(null);
                  navigate(
                    `/admin/tasks?open=${result.payload.publicId}`,
                  );
                } else {
                  toast.error(
                    (result.payload as string) ||
                      t("errors.generic", { defaultValue: "Failed" }),
                  );
                }
              }}
            >
              {converting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckSquare className="mr-2 h-4 w-4" />
              )}
              {t("admin.tasks.actions.convertTicket")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminSupportTickets;
