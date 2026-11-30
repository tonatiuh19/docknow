import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { fetchHostMarinaManagement } from "@/store/slices/adminMarinasSlice";
import {
  Users,
  Plus,
  UserCheck,
  UserX,
  Settings,
  Mail,
  Phone,
  Crown,
  User,
  Shield,
  type LucideIcon,
} from "lucide-react";
import { useFormik } from "formik";
import * as Yup from "yup";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import { AdminStatCardsSkeleton } from "@/components/admin/AdminSkeletons";
import MetaHelmet from "@/components/MetaHelmet";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppLocale } from "@/i18n/useAppLocale";
import {
  fetchManagedHosts,
  createHost,
  assignHost,
  updateHostRole,
  removeHost,
  clearError,
  setMarinaId,
  type AssignedHost,
  type Host,
} from "@/store/slices/adminHostsSlice";
import type { TFunction } from "i18next";

const createHostSchema = (t: TFunction) =>
  Yup.object({
    email: Yup.string()
      .email(t("validation.invalidEmail"))
      .required(t("validation.emailRequired")),
    fullName: Yup.string().required(t("validation.fullNameRequired")),
    phone: Yup.string().optional(),
    marinaId: Yup.number().required(t("validation.marinaRequired")),
    role: Yup.string().oneOf(["primary", "manager", "staff"]).optional(),
  });

function HostKpiCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold text-foreground">{value}</p>
        </div>
      </div>
    </div>
  );
}

const AdminHosts = () => {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const {
    assignedHosts,
    availableHosts,
    loading,
    creating,
    assigning,
    updating,
    error,
  } = useAppSelector((state) => state.adminHosts);
  const { marinas: adminMarinas } = useAppSelector(
    (state) => state.adminMarinas,
  );

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedMarina, setSelectedMarina] = useState<number | null>(null);
  const [selectedHostForAssign, setSelectedHostForAssign] = useState<number>(0);

  const marinas = adminMarinas.map((m) => ({ id: m.id, name: m.name }));

  const createHostFormik = useFormik({
    initialValues: {
      email: "",
      fullName: "",
      phone: "",
      marinaId: null as number | null,
      role: "manager" as "primary" | "manager" | "staff",
    },
    validationSchema: createHostSchema(t),
    onSubmit: async (values, { resetForm }) => {
      const result = await dispatch(createHost(values));
      if (createHost.fulfilled.match(result)) {
        setCreateDialogOpen(false);
        resetForm({
          values: {
            email: "",
            fullName: "",
            phone: "",
            marinaId: adminMarinas[0]?.id ?? null,
            role: "manager",
          },
        });
        dispatch(fetchManagedHosts(selectedMarina || undefined));
      }
    },
  });

  useEffect(() => {
    dispatch(fetchManagedHosts(selectedMarina || undefined));
  }, [dispatch, selectedMarina]);

  useEffect(() => {
    dispatch(fetchHostMarinaManagement());
  }, [dispatch]);

  useEffect(() => {
    if (adminMarinas.length > 0 && createHostFormik.values.marinaId === null) {
      createHostFormik.setFieldValue("marinaId", adminMarinas[0].id);
    }
    if (adminMarinas.length > 0 && selectedMarina === null) {
      setSelectedMarina(adminMarinas[0].id);
      dispatch(setMarinaId(adminMarinas[0].id));
    }
  }, [adminMarinas, createHostFormik.values.marinaId, dispatch, selectedMarina]);

  const handleAssignHost = async () => {
    if (!selectedMarina || !selectedHostForAssign) return;

    const result = await dispatch(
      assignHost({
        marinaId: selectedMarina,
        hostId: selectedHostForAssign,
        role: "manager",
      }),
    );

    if (assignHost.fulfilled.match(result)) {
      setAssignDialogOpen(false);
      setSelectedHostForAssign(0);
      dispatch(fetchManagedHosts(selectedMarina));
    }
  };

  const handleUpdateRole = async (
    hostId: number,
    role: "primary" | "manager" | "staff",
  ) => {
    if (!selectedMarina) return;
    await dispatch(updateHostRole({ hostId, marinaId: selectedMarina, role }));
    dispatch(fetchManagedHosts(selectedMarina || undefined));
  };

  const handleRemoveHost = async (hostId: number) => {
    if (confirm(t("admin.hosts.removeConfirm"))) {
      if (!selectedMarina) return;
      await dispatch(removeHost({ hostId, marinaId: selectedMarina }));
      dispatch(fetchManagedHosts(selectedMarina || undefined));
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "primary":
        return <Crown className="w-4 h-4" />;
      case "manager":
        return <Shield className="w-4 h-4" />;
      default:
        return <User className="w-4 h-4" />;
    }
  };

  const getRoleLabel = (role: string) => {
    if (role === "primary") return t("admin.hosts.roles.primary");
    if (role === "manager") return t("admin.hosts.roles.manager");
    return t("admin.hosts.roles.staff");
  };

  const getRoleBadge = (role: string, isActive: boolean) => {
    const colors = {
      primary: "bg-secondary text-secondary-foreground border-border",
      manager: "bg-primary/10 text-primary border-primary/30",
      staff: "bg-accent/10 text-accent border-accent/30",
    };
    const color = colors[role as keyof typeof colors] || colors.staff;
    const opacity = isActive ? "" : "opacity-50";

    return (
      <Badge
        variant="outline"
        className={`${color} ${opacity} flex items-center gap-1 capitalize w-fit`}
      >
        {getRoleIcon(role)}
        {getRoleLabel(role)}
        {!isActive && (
          <span className="ml-1 text-xs">({t("status.host.inactive")})</span>
        )}
      </Badge>
    );
  };

  const [assignedSortBy, setAssignedSortBy] = useState("full_name");
  const [assignedSortDir, setAssignedSortDir] = useState<"ASC" | "DESC">("ASC");
  const [availableSortBy, setAvailableSortBy] = useState("full_name");
  const [availableSortDir, setAvailableSortDir] = useState<"ASC" | "DESC">("ASC");

  const sortRows = <T,>(rows: T[], key: string, dir: "ASC" | "DESC") => {
    const sorted = [...rows].sort((a, b) => {
      const av = (a as unknown as Record<string, unknown>)[key];
      const bv = (b as unknown as Record<string, unknown>)[key];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === "number" && typeof bv === "number") return av - bv;
      return String(av).localeCompare(String(bv));
    });
    return dir === "DESC" ? sorted.reverse() : sorted;
  };

  const handleAssignedSort = (key: string) => {
    if (assignedSortBy === key) {
      setAssignedSortDir((d) => (d === "ASC" ? "DESC" : "ASC"));
    } else {
      setAssignedSortBy(key);
      setAssignedSortDir("ASC");
    }
  };

  const handleAvailableSort = (key: string) => {
    if (availableSortBy === key) {
      setAvailableSortDir((d) => (d === "ASC" ? "DESC" : "ASC"));
    } else {
      setAvailableSortBy(key);
      setAvailableSortDir("ASC");
    }
  };

  const sortedAssignedHosts = useMemo(
    () => sortRows(assignedHosts, assignedSortBy, assignedSortDir),
    [assignedHosts, assignedSortBy, assignedSortDir],
  );

  const sortedAvailableHosts = useMemo(
    () => sortRows(availableHosts, availableSortBy, availableSortDir),
    [availableHosts, availableSortBy, availableSortDir],
  );

  const assignedColumns: DataGridColumn<AssignedHost>[] = useMemo(
    () => [
      {
        key: "full_name",
        label: t("admin.hosts.columns.host"),
        sortable: true,
        sticky: true,
        render: (host) => (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-semibold text-sm">
              {host.full_name.charAt(0)}
            </div>
            <div>
              <p className="font-medium">{host.full_name}</p>
              <p className="text-sm text-muted-foreground">ID: {host.id}</p>
            </div>
          </div>
        ),
      },
      {
        key: "email",
        label: t("admin.hosts.columns.contact"),
        render: (host) => (
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm">
              <Mail className="w-4 h-4 text-muted-foreground" />
              {host.email}
            </div>
            {host.phone && (
              <div className="flex items-center gap-2 text-sm">
                <Phone className="w-4 h-4 text-muted-foreground" />
                {host.phone}
              </div>
            )}
          </div>
        ),
      },
      {
        key: "role",
        label: t("admin.hosts.columns.role"),
        sortable: true,
        render: (host) => getRoleBadge(host.role, host.is_active),
      },
      {
        key: "assigned_at",
        label: t("admin.hosts.assignedColumn"),
        sortable: true,
        render: (host) => formatAdminDate(host.assigned_at),
      },
      {
        key: "actions",
        label: t("admin.hosts.columns.actions"),
        shrink: true,
        render: (host) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" disabled={updating}>
                <Settings className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => handleUpdateRole(host.id, "primary")}
              >
                {getRoleIcon("primary")} {t("admin.hosts.roles.setPrimary")}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleUpdateRole(host.id, "manager")}
              >
                {getRoleIcon("manager")} {t("admin.hosts.roles.setManager")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleUpdateRole(host.id, "staff")}>
                {getRoleIcon("staff")} {t("admin.hosts.roles.setStaff")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => handleRemoveHost(host.id)}
                className="text-destructive focus:text-destructive"
              >
                <UserX className="w-4 h-4 mr-2" />
                {t("admin.hosts.removeHost")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [t, updating, selectedMarina, formatAdminDate],
  );

  const availableColumns: DataGridColumn<Host>[] = useMemo(
    () => [
      {
        key: "full_name",
        label: t("admin.hosts.columns.host"),
        sortable: true,
        sticky: true,
        render: (host) => (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-semibold text-sm">
              {host.full_name.charAt(0)}
            </div>
            <div>
              <p className="font-medium">{host.full_name}</p>
              <p className="text-sm text-muted-foreground">ID: {host.id}</p>
            </div>
          </div>
        ),
      },
      {
        key: "email",
        label: t("admin.hosts.columns.contact"),
        render: (host) => (
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm">
              <Mail className="w-4 h-4 text-muted-foreground" />
              {host.email}
            </div>
            {host.phone && (
              <div className="flex items-center gap-2 text-sm">
                <Phone className="w-4 h-4 text-muted-foreground" />
                {host.phone}
              </div>
            )}
          </div>
        ),
      },
      {
        key: "marina_count",
        label: t("admin.hosts.columns.marina"),
        sortable: true,
        render: (host) => (
          <Badge variant="outline">
            {t("admin.hosts.marinasCount", { count: host.marina_count || 0 })}
          </Badge>
        ),
      },
      {
        key: "created_at",
        label: t("admin.hosts.columns.joined"),
        sortable: true,
        render: (host) => formatAdminDate(host.created_at),
      },
      {
        key: "actions",
        label: t("admin.hosts.columns.actions"),
        shrink: true,
        render: (host) =>
          selectedMarina ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSelectedHostForAssign(host.id);
                setAssignDialogOpen(true);
              }}
              disabled={assigning}
            >
              <UserCheck className="w-4 h-4 mr-1" />
              {t("admin.hosts.actions.assign")}
            </Button>
          ) : (
            "—"
          ),
      },
    ],
    [t, assigning, selectedMarina, formatAdminDate],
  );

  const selectedMarinaName = marinas.find((m) => m.id === selectedMarina)?.name;

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.hosts.metaTitle")} noindex />
      <motion.div
        className="space-y-6"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <AdminPageHeader
          icon={Users}
          title={t("admin.hosts.pageTitle")}
          description={t("admin.hosts.pageDescription")}
          actions={
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Select
                value={selectedMarina?.toString() || "all"}
                onValueChange={(value) => {
                  const marinaId = value === "all" ? null : parseInt(value);
                  setSelectedMarina(marinaId);
                  dispatch(setMarinaId(marinaId));
                }}
              >
                <SelectTrigger id="marina-select" className="w-64">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("admin.hosts.allMarinas")}</SelectItem>
                  {marinas.map((marina) => (
                    <SelectItem key={marina.id} value={marina.id.toString()}>
                      {marina.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex flex-wrap gap-2">
                <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Plus className="w-4 h-4 mr-2" />
                      {t("admin.hosts.createHost")}
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <form onSubmit={createHostFormik.handleSubmit}>
                      <DialogHeader>
                        <DialogTitle>{t("admin.hosts.createDialog.title")}</DialogTitle>
                        <DialogDescription>
                          {t("admin.hosts.createDialog.description")}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div>
                          <Label htmlFor="email">{t("admin.hosts.form.email")} *</Label>
                          <Input
                            id="email"
                            type="email"
                            {...createHostFormik.getFieldProps("email")}
                            className="mt-1"
                          />
                          {createHostFormik.touched.email &&
                            createHostFormik.errors.email && (
                              <p className="text-sm text-destructive mt-1">
                                {createHostFormik.errors.email}
                              </p>
                            )}
                        </div>
                        <div>
                          <Label htmlFor="fullName">
                            {t("admin.hosts.form.fullName")} *
                          </Label>
                          <Input
                            id="fullName"
                            {...createHostFormik.getFieldProps("fullName")}
                            className="mt-1"
                          />
                          {createHostFormik.touched.fullName &&
                            createHostFormik.errors.fullName && (
                              <p className="text-sm text-destructive mt-1">
                                {createHostFormik.errors.fullName}
                              </p>
                            )}
                        </div>
                        <div>
                          <Label htmlFor="phone">
                            {t("admin.hosts.createDialog.phoneOptional")}
                          </Label>
                          <Input
                            id="phone"
                            type="tel"
                            {...createHostFormik.getFieldProps("phone")}
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label>{t("admin.hosts.createDialog.assignToMarina")}</Label>
                          <Select
                            value={
                              createHostFormik.values.marinaId?.toString() ?? ""
                            }
                            onValueChange={(value) =>
                              createHostFormik.setFieldValue(
                                "marinaId",
                                parseInt(value),
                              )
                            }
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue
                                placeholder={t("admin.hosts.createDialog.selectMarina")}
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {marinas.map((marina) => (
                                <SelectItem
                                  key={marina.id}
                                  value={marina.id.toString()}
                                >
                                  {marina.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>{t("admin.hosts.form.role")}</Label>
                          <Select
                            value={createHostFormik.values.role}
                            onValueChange={(value) =>
                              createHostFormik.setFieldValue("role", value)
                            }
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="primary">
                                {t("admin.hosts.roles.primary")}
                              </SelectItem>
                              <SelectItem value="manager">
                                {t("admin.hosts.roles.manager")}
                              </SelectItem>
                              <SelectItem value="staff">
                                {t("admin.hosts.roles.staff")}
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button
                          type="submit"
                          disabled={creating || !createHostFormik.isValid}
                        >
                          {creating
                            ? t("admin.hosts.creating")
                            : t("admin.hosts.createHost")}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>

                {selectedMarina && availableHosts.length > 0 && (
                  <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline">
                        <UserCheck className="w-4 h-4 mr-2" />
                        {t("admin.hosts.addHost")}
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>{t("admin.hosts.assignDialog.title")}</DialogTitle>
                        <DialogDescription>
                          {t("admin.hosts.assignDialog.description")}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div>
                          <Label>{t("admin.hosts.assignDialog.selectHost")}</Label>
                          <Select
                            value={selectedHostForAssign.toString()}
                            onValueChange={(value) =>
                              setSelectedHostForAssign(parseInt(value))
                            }
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue
                                placeholder={t(
                                  "admin.hosts.assignDialog.selectHostPlaceholder",
                                )}
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {availableHosts.map((host) => (
                                <SelectItem key={host.id} value={host.id.toString()}>
                                  {host.full_name} ({host.email})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button
                          onClick={handleAssignHost}
                          disabled={assigning || !selectedHostForAssign}
                        >
                          {assigning
                            ? t("admin.hosts.assigning")
                            : t("admin.hosts.assignDialog.submit")}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </div>
          }
        />

        {error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <AdminErrorMessage error={error} />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => dispatch(clearError())}
              className="mt-2 h-8 px-2 text-destructive hover:text-destructive"
            >
              {t("admin.hosts.dismiss")}
            </Button>
          </div>
        )}

        {loading ? (
          <AdminStatCardsSkeleton count={3} className="md:grid-cols-3" />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <HostKpiCard
              label={t("admin.hosts.assignedHosts")}
              value={assignedHosts.length}
              icon={UserCheck}
            />
            <HostKpiCard
              label={t("admin.hosts.availableHosts")}
              value={availableHosts.length}
              icon={Users}
            />
            <HostKpiCard
              label={t("admin.hosts.stats.activeAssignments")}
              value={assignedHosts.filter((h) => h.is_active).length}
              icon={Shield}
            />
          </div>
        )}

        {selectedMarina && (
          <AdminSectionCard
            title={t("admin.hosts.assignedHostsFor", {
              marina: selectedMarinaName,
            })}
            icon={UserCheck}
          >
            <DataGrid
              data={sortedAssignedHosts}
              columns={assignedColumns}
              rowKey={(host) => host.id}
              sortBy={assignedSortBy}
              sortDir={assignedSortDir}
              onSort={handleAssignedSort}
              isLoading={loading}
              emptyMessage={t("admin.hosts.emptyAssigned")}
              noBleeding
            />
          </AdminSectionCard>
        )}

        <AdminSectionCard title={t("admin.hosts.availableHosts")} icon={Users}>
          <DataGrid
            data={sortedAvailableHosts}
            columns={availableColumns}
            rowKey={(host) => host.id}
            sortBy={availableSortBy}
            sortDir={availableSortDir}
            onSort={handleAvailableSort}
            isLoading={loading}
            emptyMessage={
              selectedMarina
                ? t("admin.hosts.emptyAvailableAssigned")
                : t("admin.hosts.emptyAvailable")
            }
            noBleeding
          />
        </AdminSectionCard>
      </motion.div>
    </AdminLayout>
  );
};

export default AdminHosts;
