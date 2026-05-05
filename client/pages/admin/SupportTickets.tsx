import React, { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  LifeBuoy,
  Search,
  RefreshCw,
  CheckCircle,
  Clock,
  AlertCircle,
  MessageSquare,
  Filter,
  ChevronDown,
  Loader2,
  Users,
  XCircle,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import MetaHelmet from "@/components/MetaHelmet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchAdminTickets,
  updateTicketStatus,
  setAdminSupportFilters,
} from "@/store/slices/adminSupportSlice";
import type { SupportTicket, SupportTicketStatus } from "@shared/api";
import { format } from "date-fns";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; icon: React.ReactNode }
> = {
  open: {
    label: "Open",
    color: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    icon: <AlertCircle className="w-3 h-3" />,
  },
  in_progress: {
    label: "In Progress",
    color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    icon: <Clock className="w-3 h-3" />,
  },
  waiting_customer: {
    label: "Waiting",
    color: "bg-purple-500/20 text-purple-400 border-purple-500/30",
    icon: <Users className="w-3 h-3" />,
  },
  resolved: {
    label: "Resolved",
    color: "bg-green-500/20 text-green-400 border-green-500/30",
    icon: <CheckCircle className="w-3 h-3" />,
  },
  closed: {
    label: "Closed",
    color: "bg-slate-500/20 text-slate-400 border-slate-500/30",
    icon: <XCircle className="w-3 h-3" />,
  },
};

const PRIORITY_CONFIG: Record<string, { label: string; color: string }> = {
  low: { label: "Low", color: "bg-slate-500/20 text-slate-400" },
  medium: { label: "Medium", color: "bg-blue-500/20 text-blue-400" },
  high: { label: "High", color: "bg-orange-500/20 text-orange-400" },
  urgent: { label: "Urgent", color: "bg-red-500/20 text-red-400" },
};

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.open;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${cfg.color}`}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
};

const PriorityBadge: React.FC<{ priority: string }> = ({ priority }) => {
  const cfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.medium;
  return (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-medium ${cfg.color}`}
    >
      {cfg.label}
    </span>
  );
};

// ─── Stat card ───────────────────────────────────────────────────────────────

const StatCard: React.FC<{
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}> = ({ label, value, icon, color }) => (
  <Card className={`bg-navy-900/40 border-white/10`}>
    <CardContent className="p-5 flex items-center gap-4">
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}
      >
        {icon}
      </div>
      <div>
        <p className="text-3xl font-bold text-white">{value}</p>
        <p className="text-xs text-navy-400">{label}</p>
      </div>
    </CardContent>
  </Card>
);

// ─── Main page ────────────────────────────────────────────────────────────────

const AdminSupportTickets: React.FC = () => {
  const dispatch = useAppDispatch();
  const { tickets, total, loading, error, filters } = useAppSelector(
    (state) => state.adminSupport,
  );

  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(
    null,
  );
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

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

  const handleStatusUpdate = async (
    ticketNumber: string,
    status: SupportTicketStatus,
  ) => {
    setUpdatingStatus(ticketNumber);
    await dispatch(updateTicketStatus({ ticketNumber, status }));
    setUpdatingStatus(null);
    if (selectedTicket?.ticket_number === ticketNumber) {
      setSelectedTicket((t) => (t ? { ...t, status } : null));
    }
  };

  // Derived stats
  const stats = {
    open: tickets.filter((t) => t.status === "open").length,
    in_progress: tickets.filter((t) => t.status === "in_progress").length,
    urgent: tickets.filter((t) => t.priority === "urgent").length,
    resolved: tickets.filter((t) => t.status === "resolved").length,
  };

  return (
    <AdminLayout>
      <MetaHelmet
        title="Support Tickets | Admin"
        description="Manage customer support tickets"
        noindex
      />
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-3xl font-bold text-navy-900 mb-1">
              Support Tickets
            </h1>
            <p className="text-navy-500 text-sm">{total} total tickets</p>
          </motion.div>
          <Button
            variant="outline"
            size="sm"
            onClick={load}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <StatCard
            label="Open Tickets"
            value={stats.open}
            icon={<AlertCircle className="w-5 h-5 text-blue-400" />}
            color="bg-blue-500/20"
          />
          <StatCard
            label="In Progress"
            value={stats.in_progress}
            icon={<Clock className="w-5 h-5 text-yellow-400" />}
            color="bg-yellow-500/20"
          />
          <StatCard
            label="Urgent"
            value={stats.urgent}
            icon={<LifeBuoy className="w-5 h-5 text-red-400" />}
            color="bg-red-500/20"
          />
          <StatCard
            label="Resolved"
            value={stats.resolved}
            icon={<CheckCircle className="w-5 h-5 text-green-400" />}
            color="bg-green-500/20"
          />
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card className="bg-white border-slate-200">
            <CardContent className="p-4 flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-48">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  value={filters.search}
                  onChange={(e) =>
                    dispatch(setAdminSupportFilters({ search: e.target.value }))
                  }
                  placeholder="Search tickets…"
                  className="pl-9 h-9"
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
                <SelectTrigger className="w-36 h-9">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="waiting_customer">Waiting</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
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
                <SelectTrigger className="w-36 h-9">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="booking">Booking</SelectItem>
                  <SelectItem value="payment">Payment</SelectItem>
                  <SelectItem value="technical">Technical</SelectItem>
                  <SelectItem value="account">Account</SelectItem>
                  <SelectItem value="marina">Marina</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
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
                <SelectTrigger className="w-32 h-9">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
        </motion.div>

        {/* Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-white border-slate-200">
            <CardContent className="p-0">
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="w-8 h-8 text-ocean-500 animate-spin" />
                </div>
              ) : error ? (
                <div className="text-center py-20 text-red-500">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                  <p>{error}</p>
                </div>
              ) : tickets.length === 0 ? (
                <div className="text-center py-20 text-slate-400">
                  <LifeBuoy className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  <p className="font-medium text-slate-600">No tickets found</p>
                  <p className="text-sm">Try changing your filters.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50 hover:bg-slate-50">
                      <TableHead className="font-semibold text-slate-700">
                        Ticket
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700">
                        Customer
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700">
                        Category
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700">
                        Priority
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700">
                        Status
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700">
                        Created
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tickets.map((ticket) => (
                      <TableRow
                        key={ticket.id}
                        className="hover:bg-slate-50 cursor-pointer"
                        onClick={() => setSelectedTicket(ticket)}
                      >
                        <TableCell>
                          <div>
                            <p className="font-mono text-xs text-ocean-600 font-semibold">
                              {ticket.ticket_number}
                            </p>
                            <p className="text-sm text-slate-800 font-medium mt-0.5 max-w-xs truncate">
                              {ticket.subject}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="text-sm font-medium text-slate-800">
                              {ticket.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {ticket.email}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="capitalize text-sm text-slate-600">
                            {ticket.category}
                          </span>
                        </TableCell>
                        <TableCell>
                          <PriorityBadge priority={ticket.priority} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={ticket.status} />
                        </TableCell>
                        <TableCell className="text-xs text-slate-500">
                          {format(new Date(ticket.created_at), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell onClick={(e) => e.stopPropagation()}>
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
                              <SelectItem value="open">Open</SelectItem>
                              <SelectItem value="in_progress">
                                In Progress
                              </SelectItem>
                              <SelectItem value="waiting_customer">
                                Waiting
                              </SelectItem>
                              <SelectItem value="resolved">Resolved</SelectItem>
                              <SelectItem value="closed">Closed</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Ticket detail dialog */}
      <Dialog
        open={!!selectedTicket}
        onOpenChange={(open) => !open && setSelectedTicket(null)}
      >
        <DialogContent className="max-w-lg bg-white border-slate-200">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-ocean-500" />
              {selectedTicket?.ticket_number}
            </DialogTitle>
          </DialogHeader>
          {selectedTicket && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 rounded-xl p-3">
                  <p className="text-xs text-slate-500 mb-1">Customer</p>
                  <p className="font-medium text-slate-800">
                    {selectedTicket.name}
                  </p>
                  <p className="text-slate-500">{selectedTicket.email}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-3">
                  <p className="text-xs text-slate-500 mb-1">Details</p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    <StatusBadge status={selectedTicket.status} />
                    <PriorityBadge priority={selectedTicket.priority} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5 capitalize">
                    {selectedTicket.category}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Subject</p>
                <p className="font-medium text-slate-800">
                  {selectedTicket.subject}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Message</p>
                <p className="text-slate-700 leading-relaxed bg-slate-50 rounded-xl p-3">
                  {selectedTicket.message}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Update Status</p>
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
                        Updating…
                      </div>
                    ) : (
                      <SelectValue />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="waiting_customer">
                      Waiting for Customer
                    </SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-slate-400">
                Created{" "}
                {format(
                  new Date(selectedTicket.created_at),
                  "MMM d, yyyy 'at' h:mm a",
                )}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminSupportTickets;
