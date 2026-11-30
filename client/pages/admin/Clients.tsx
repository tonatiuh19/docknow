import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { motion } from "framer-motion";
import { Plus, Search, Upload, Users } from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import MetaHelmet from "@/components/MetaHelmet";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import BulkImportWizard from "@/components/bulk-import/BulkImportWizard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppLocale } from "@/i18n/useAppLocale";
import { fetchHostMarinasForBookings } from "@/store/slices/adminBookingsSlice";
import {
  createHostClient,
  fetchHostClients,
  setClientFilters,
  setClientSort,
} from "@/store/slices/adminClientsSlice";
import { openHostClientImportWizard } from "@/store/slices/hostClientImportSlice";
import type { HostClientListItem, HostClientOrigin } from "@shared/api";
import type { TFunction } from "i18next";

const createClientSchema = (t: TFunction) =>
  Yup.object({
    marinaId: Yup.string().required(t("validation.marinaRequired")),
    guestName: Yup.string().trim().required(t("validation.guestNameRequired")),
    guestEmail: Yup.string()
      .trim()
      .email(t("validation.validEmail"))
      .required(t("validation.guestEmailRequired")),
    guestPhone: Yup.string().trim(),
    notes: Yup.string().trim().max(4000),
  });

const AdminClients = () => {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const {
    clients,
    pagination,
    isLoading,
    creating,
    error,
    q,
    marinaId,
    sortBy,
    sortDir,
  } = useAppSelector((state) => state.adminClients);
  const marinas = useAppSelector((state) => state.adminBookings.marinas);
  const [searchInput, setSearchInput] = useState(q);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const didMountSearch = useRef(false);

  const originBadge: Record<
    HostClientOrigin,
    { label: string; className: string }
  > = useMemo(
    () => ({
      checkout: {
        label: t("status.clientOrigin.checkout"),
        className: "bg-accent/10 text-accent border-accent/30",
      },
      crm: {
        label: t("status.clientOrigin.crm"),
        className: "bg-primary/10 text-primary border-primary/30",
      },
      both: {
        label: t("status.clientOrigin.both"),
        className: "bg-secondary text-secondary-foreground border-border",
      },
      directory: {
        label: t("status.clientOrigin.directory"),
        className: "bg-muted text-muted-foreground border-border",
      },
    }),
    [t],
  );

  const formatDate = (value: string | null) => {
    if (!value) return "—";
    return formatAdminDate(value);
  };

  useEffect(() => {
    dispatch(fetchHostMarinasForBookings());
  }, [dispatch]);

  const page = useAppSelector((state) => state.adminClients.page);
  useEffect(() => {
    dispatch(fetchHostClients());
  }, [dispatch, q, marinaId, sortBy, sortDir, page]);

  useEffect(() => {
    if (!didMountSearch.current) {
      didMountSearch.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      dispatch(setClientFilters({ q: searchInput, page: 1 }));
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchInput, dispatch]);

  const formik = useFormik({
    initialValues: {
      marinaId: "",
      guestName: "",
      guestEmail: "",
      guestPhone: "",
      notes: "",
    },
    validationSchema: createClientSchema(t),
    onSubmit: async (values, helpers) => {
      const result = await dispatch(
        createHostClient({
          marinaId: Number(values.marinaId),
          guestName: values.guestName.trim(),
          guestEmail: values.guestEmail.trim(),
          guestPhone: values.guestPhone.trim() || undefined,
          notes: values.notes.trim() || undefined,
        }),
      );
      if (createHostClient.fulfilled.match(result)) {
        helpers.resetForm();
        setIsCreateOpen(false);
        dispatch(fetchHostClients());
        navigate(`/admin/clients/${result.payload}`);
      }
    },
  });

  const columns: DataGridColumn<HostClientListItem>[] = useMemo(
    () => [
      {
        key: "full_name",
        label: t("admin.clients.columns.client"),
        sortable: true,
        sticky: true,
        render: (row) => (
          <div>
            <p className="font-medium text-foreground">{row.full_name}</p>
            <p className="text-xs text-muted-foreground">{row.email}</p>
          </div>
        ),
      },
      {
        key: "phone",
        label: t("admin.clients.columns.phone"),
        render: (row) => row.phone || "—",
      },
      {
        key: "marina_names",
        label: t("admin.clients.columns.marinas"),
        wrap: true,
        render: (row) => row.marina_names || "—",
      },
      {
        key: "total_bookings",
        label: t("admin.clients.columns.bookings"),
        sortable: true,
        render: (row) => row.total_bookings,
      },
      {
        key: "last_check_in",
        label: t("admin.clients.columns.lastStay"),
        sortable: true,
        render: (row) => formatDate(row.last_check_in),
      },
      {
        key: "origin",
        label: t("admin.clients.columns.source"),
        render: (row) => {
          const badge = originBadge[row.origin] || originBadge.directory;
          return (
            <Badge variant="outline" className={badge.className}>
              {badge.label}
            </Badge>
          );
        },
      },
    ],
    [t, originBadge, formatAdminDate],
  );

  return (
    <AdminLayout>
      <MetaHelmet
        title={t("admin.clients.metaTitle")}
        description={t("admin.clients.metaDescription")}
      />
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <AdminPageHeader
          icon={Users}
          title={t("admin.clients.pageTitle")}
          description={t("admin.clients.pageDescription")}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => dispatch(openHostClientImportWizard())}
              >
                <Upload className="mr-2 h-4 w-4" />
                {t("admin.clients.importCsv")}
              </Button>
              <Button size="sm" onClick={() => setIsCreateOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                {t("admin.clients.addClient")}
              </Button>
            </div>
          }
        />

        <AdminSectionCard
          title={t("admin.clients.directory")}
          icon={Users}
          toolbar={
            <>
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder={t("admin.clients.searchPlaceholder")}
                  className="pl-9"
                />
              </div>
              <Select
                value={marinaId}
                onValueChange={(value) =>
                  dispatch(setClientFilters({ marinaId: value, page: 1 }))
                }
              >
                <SelectTrigger className="sm:w-64">
                  <SelectValue placeholder={t("admin.clients.allMarinas")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("admin.clients.allMarinas")}</SelectItem>
                  {marinas.map((marina) => (
                    <SelectItem key={marina.id} value={String(marina.id)}>
                      {marina.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          }
        >
          <AdminErrorMessage error={error} className="mb-3" />

          <DataGrid
            data={clients}
            columns={columns}
            rowKey={(row) => row.id}
            sortBy={sortBy}
            sortDir={sortDir}
            onSort={(key) => dispatch(setClientSort(key))}
            pagination={pagination}
            onPageChange={(nextPage) =>
              dispatch(setClientFilters({ page: nextPage }))
            }
            isLoading={isLoading}
            emptyMessage={t("admin.clients.emptyMessage")}
            onRowClick={(row) => navigate(`/admin/clients/${row.id}`)}
            mobileCard={(row) => (
              <button
                type="button"
                onClick={() => navigate(`/admin/clients/${row.id}`)}
                className="w-full rounded-lg border border-border bg-card p-4 text-left"
              >
                <p className="font-medium">{row.full_name}</p>
                <p className="text-xs text-muted-foreground">{row.email}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {row.marina_names || t("admin.clients.mobileNoMarina")} ·{" "}
                  {t("admin.clients.mobileBookings", { count: row.total_bookings })}
                </p>
              </button>
            )}
          />
        </AdminSectionCard>
      </motion.div>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("admin.clients.createDialog.title")}</DialogTitle>
            <DialogDescription>
              {t("admin.clients.createDialog.description")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={formik.handleSubmit} className="space-y-3">
            <div>
              <Label>{t("common.activeMarina")}</Label>
              <Select
                value={formik.values.marinaId}
                onValueChange={(value) =>
                  formik.setFieldValue("marinaId", value)
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder={t("common.selectMarina")} />
                </SelectTrigger>
                <SelectContent>
                  {marinas.map((marina) => (
                    <SelectItem key={marina.id} value={String(marina.id)}>
                      {marina.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formik.touched.marinaId && formik.errors.marinaId && (
                <p className="mt-1 text-xs text-destructive">
                  {formik.errors.marinaId}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="guestName">{t("common.name")}</Label>
              <Input
                id="guestName"
                name="guestName"
                className="mt-1"
                value={formik.values.guestName}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
              {formik.touched.guestName && formik.errors.guestName && (
                <p className="mt-1 text-xs text-destructive">
                  {formik.errors.guestName}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="guestEmail">{t("common.email")}</Label>
              <Input
                id="guestEmail"
                name="guestEmail"
                type="email"
                className="mt-1"
                value={formik.values.guestEmail}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
              {formik.touched.guestEmail && formik.errors.guestEmail && (
                <p className="mt-1 text-xs text-destructive">
                  {formik.errors.guestEmail}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="guestPhone">{t("common.phone")}</Label>
              <Input
                id="guestPhone"
                name="guestPhone"
                className="mt-1"
                value={formik.values.guestPhone}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </div>
            <div>
              <Label htmlFor="notes">{t("common.notes")}</Label>
              <Textarea
                id="notes"
                name="notes"
                rows={3}
                className="mt-1"
                value={formik.values.notes}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
            </div>
            <AdminErrorMessage error={error} />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
              >
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={creating}>
                {creating
                  ? t("admin.clients.createDialog.saving")
                  : t("admin.clients.createDialog.saveClient")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <BulkImportWizard />
    </AdminLayout>
  );
};

export default AdminClients;
