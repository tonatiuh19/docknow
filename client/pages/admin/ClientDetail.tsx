import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { motion } from "framer-motion";
import { ArrowLeft, Save, Users } from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import { AdminClientDetailSkeleton } from "@/components/admin/AdminSkeletons";
import MetaHelmet from "@/components/MetaHelmet";
import { DataGrid, type DataGridColumn } from "@/components/ui/data-grid";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppLocale } from "@/i18n/useAppLocale";
import { fetchHostMarinasForBookings } from "@/store/slices/adminBookingsSlice";
import {
  clearClientDetail,
  fetchHostClient,
  fetchHostClientRelated,
  setRelatedPage,
  setRelatedSort,
  updateHostClient,
  type ClientRelatedKind,
} from "@/store/slices/adminClientsSlice";
import type { TFunction } from "i18next";

const profileSchema = (t: TFunction) =>
  Yup.object({
    guestName: Yup.string().trim().required(t("validation.nameRequired")),
    guestPhone: Yup.string().trim(),
    marinaId: Yup.string().required(t("validation.marinaRequired")),
    notes: Yup.string().trim().max(4000),
  });

const AdminClientDetail = () => {
  const { t, formatAdminDate, formatDashboardCurrencyPrecise } = useAppLocale();
  const { userId: userIdParam } = useParams();
  const userId = Number(userIdParam);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { detail, detailLoading, saving, error, related } = useAppSelector(
    (state) => state.adminClients,
  );
  const marinas = useAppSelector((state) => state.adminBookings.marinas);
  const [activeTab, setActiveTab] = useState<ClientRelatedKind>("bookings");

  const relatedTabs: { kind: ClientRelatedKind; label: string }[] = useMemo(
    () => [
      { kind: "bookings", label: t("admin.clients.detail.tabs.bookings") },
      { kind: "boats", label: t("admin.clients.detail.tabs.boats") },
      { kind: "payments", label: t("admin.clients.detail.tabs.payments") },
      { kind: "fmm", label: t("admin.clients.detail.tabs.fmm") },
      { kind: "precheckout", label: t("admin.clients.detail.tabs.precheckout") },
      { kind: "tickets", label: t("admin.clients.detail.tabs.tickets") },
    ],
    [t],
  );

  const formatDate = (value: string | null | undefined) => {
    if (!value) return "—";
    return formatAdminDate(value);
  };

  const formatMoney = (value: number | string | null | undefined) =>
    formatDashboardCurrencyPrecise(Number(value || 0));

  useEffect(() => {
    dispatch(fetchHostMarinasForBookings());
  }, [dispatch]);

  useEffect(() => {
    if (!Number.isInteger(userId) || userId <= 0) return;
    dispatch(fetchHostClient(userId));
    return () => {
      dispatch(clearClientDetail());
    };
  }, [dispatch, userId]);

  const activeRelated = related[activeTab];
  useEffect(() => {
    if (!Number.isInteger(userId) || userId <= 0) return;
    dispatch(fetchHostClientRelated({ userId, kind: activeTab }));
  }, [
    dispatch,
    userId,
    activeTab,
    activeRelated.page,
    activeRelated.sortBy,
    activeRelated.sortDir,
  ]);

  const formik = useFormik({
    initialValues: {
      guestName: "",
      guestPhone: "",
      marinaId: "",
      notes: "",
    },
    validationSchema: profileSchema(t),
    onSubmit: async (values) => {
      const result = await dispatch(
        updateHostClient({
          userId,
          guestName: values.guestName.trim(),
          guestPhone: values.guestPhone.trim(),
          marinaId: Number(values.marinaId),
          notes: values.notes,
        }),
      );
      if (updateHostClient.fulfilled.match(result)) {
        dispatch(fetchHostClient(userId));
      }
    },
  });

  useEffect(() => {
    if (!detail) return;
    const currentMarina = formik.values.marinaId;
    const nextMarina =
      currentMarina ||
      (detail.profiles[0]
        ? String(detail.profiles[0].marina_id)
        : marinas[0]
          ? String(marinas[0].id)
          : "");
    const profile = detail.profiles.find(
      (item) => String(item.marina_id) === nextMarina,
    );
    formik.setValues({
      guestName: detail.full_name,
      guestPhone: detail.phone || "",
      marinaId: nextMarina,
      notes: profile ? profile.notes || "" : formik.values.notes,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail, marinas]);

  const bookingColumns: DataGridColumn<any>[] = useMemo(
    () => [
      { key: "id", label: t("admin.clients.detail.columns.id"), sortable: true, shrink: true },
      { key: "marina_name", label: t("admin.clients.detail.columns.marina"), sortable: true },
      { key: "slip_number", label: t("admin.clients.detail.columns.slip") },
      {
        key: "check_in_date",
        label: t("admin.clients.detail.columns.checkIn"),
        sortable: true,
        render: (row) => formatDate(row.check_in_date),
      },
      {
        key: "check_out_date",
        label: t("admin.clients.detail.columns.checkOut"),
        sortable: true,
        render: (row) => formatDate(row.check_out_date),
      },
      { key: "status", label: t("admin.clients.detail.columns.status"), sortable: true },
      {
        key: "total_amount",
        label: t("admin.clients.detail.columns.amount"),
        sortable: true,
        render: (row) => formatMoney(row.total_amount),
      },
      {
        key: "booking_origin",
        label: t("admin.clients.detail.columns.source"),
        render: (row) => (
          <Badge variant="outline">
            {row.booking_origin === "crm"
              ? t("admin.clients.detail.manualSource")
              : t("admin.clients.detail.checkoutSource")}
          </Badge>
        ),
      },
    ],
    [t, formatAdminDate, formatDashboardCurrencyPrecise],
  );

  const boatColumns: DataGridColumn<any>[] = useMemo(
    () => [
      { key: "name", label: t("admin.clients.detail.columns.boat"), sortable: true },
      { key: "boat_type", label: t("admin.clients.detail.columns.type"), sortable: true },
      {
        key: "length_meters",
        label: t("admin.clients.detail.columns.lengthM"),
        sortable: true,
        render: (row) => row.length_meters ?? "—",
      },
      {
        key: "registration_number",
        label: t("admin.clients.detail.columns.registration"),
        render: (row) => row.registration_number || "—",
      },
    ],
    [t],
  );

  const paymentColumns: DataGridColumn<any>[] = useMemo(
    () => [
      { key: "booking_id", label: t("admin.clients.detail.columns.booking"), shrink: true },
      { key: "marina_name", label: t("admin.clients.detail.columns.marina"), sortable: true },
      {
        key: "total_amount",
        label: t("admin.clients.detail.columns.amount"),
        sortable: true,
        render: (row) => formatMoney(row.total_amount),
      },
      { key: "status", label: t("admin.clients.detail.columns.status"), sortable: true },
      {
        key: "created_at",
        label: t("admin.clients.detail.columns.paymentDate"),
        sortable: true,
        render: (row) => formatDate(row.created_at),
      },
      {
        key: "booking_origin",
        label: t("admin.clients.detail.columns.source"),
        render: (row) =>
          row.booking_origin === "crm" || !row.stripe_payment_intent_id
            ? t("admin.clients.detail.paymentSource.manualNoStripe")
            : t("admin.clients.detail.paymentSource.card"),
      },
    ],
    [t, formatAdminDate, formatDashboardCurrencyPrecise],
  );

  const fmmColumns: DataGridColumn<any>[] = useMemo(
    () => [
      { key: "id", label: t("admin.clients.detail.columns.session"), shrink: true },
      { key: "marina_name", label: t("admin.clients.detail.columns.marina"), sortable: true },
      { key: "status", label: t("admin.clients.detail.columns.fmmStatus"), sortable: true },
      { key: "port_of_entry_code", label: t("admin.clients.detail.columns.port"), sortable: true },
      {
        key: "updated_at",
        label: t("admin.clients.detail.columns.updated"),
        sortable: true,
        render: (row) => formatDate(row.updated_at),
      },
    ],
    [t, formatAdminDate],
  );

  const precheckoutColumns: DataGridColumn<any>[] = useMemo(
    () => [
      { key: "booking_id", label: t("admin.clients.detail.columns.booking"), shrink: true },
      { key: "marina_name", label: t("admin.clients.detail.columns.marina"), sortable: true },
      { key: "step_name", label: t("admin.clients.detail.columns.step"), sortable: true },
      {
        key: "is_completed",
        label: t("admin.clients.detail.columns.done"),
        render: (row) =>
          Number(row.is_completed) === 1 ? t("common.yes") : t("common.no"),
      },
      {
        key: "completed_at",
        label: t("admin.clients.detail.columns.completed"),
        sortable: true,
        render: (row) => formatDate(row.completed_at),
      },
    ],
    [t, formatAdminDate],
  );

  const ticketColumns: DataGridColumn<any>[] = useMemo(
    () => [
      { key: "ticket_number", label: t("admin.clients.detail.columns.ticket"), sortable: true },
      { key: "subject", label: t("admin.clients.detail.columns.subject"), sortable: true, wrap: true },
      { key: "status", label: t("admin.clients.detail.columns.status"), sortable: true },
      { key: "priority", label: t("admin.clients.detail.columns.priority"), sortable: true },
      {
        key: "created_at",
        label: t("admin.clients.detail.columns.opened"),
        sortable: true,
        render: (row) => formatDate(row.created_at),
      },
    ],
    [t, formatAdminDate],
  );

  const columnsByKind: Record<ClientRelatedKind, DataGridColumn<any>[]> = {
    bookings: bookingColumns,
    boats: boatColumns,
    payments: paymentColumns,
    fmm: fmmColumns,
    precheckout: precheckoutColumns,
    tickets: ticketColumns,
  };

  useEffect(() => {
    if (!Number.isInteger(userId) || userId <= 0) {
      navigate("/admin/clients");
    }
  }, [navigate, userId]);

  if (!Number.isInteger(userId) || userId <= 0) {
    return null;
  }

  if (detailLoading && !detail) {
    return (
      <AdminLayout>
        <MetaHelmet
          title={t("admin.clients.detail.metaTitle")}
          description={t("admin.clients.detail.metaDescription")}
        />
        <AdminClientDetailSkeleton />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <MetaHelmet
        title={`${detail?.full_name || t("admin.clients.pageTitle")} | DockNow Host`}
        description={t("admin.clients.detail.metaDescription")}
      />
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <Link
          to="/admin/clients"
          className="mb-2 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          {t("admin.clients.detail.allClients")}
        </Link>

        <AdminPageHeader
          icon={Users}
          title={
            detailLoading
              ? t("common.loading")
              : detail?.full_name || t("admin.clients.pageTitle")
          }
          description={
            detail
              ? `${detail.email}${detail.phone ? ` · ${detail.phone}` : ""}`
              : t("admin.clients.detail.metaDescription")
          }
        />

        <AdminErrorMessage error={error} />

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {t("admin.clients.detail.profileSection")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={formik.handleSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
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
              </div>
              <div>
                <Label>{t("admin.clients.detail.marinaNotes")}</Label>
                <Select
                  value={formik.values.marinaId}
                  onValueChange={(value) => {
                    const profile = detail?.profiles.find(
                      (item) => String(item.marina_id) === value,
                    );
                    formik.setFieldValue("marinaId", value);
                    formik.setFieldValue("notes", profile?.notes || "");
                  }}
                >
                  <SelectTrigger className="mt-1 sm:w-72">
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
                <Textarea
                  name="notes"
                  rows={4}
                  className="mt-2"
                  placeholder={t("admin.clients.detail.privateNotesPlaceholder")}
                  value={formik.values.notes}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                />
              </div>
              <Button type="submit" disabled={saving || detailLoading}>
                <Save className="mr-2 h-4 w-4" />
                {saving
                  ? t("admin.clients.detail.saving")
                  : t("admin.clients.detail.saveProfile")}
              </Button>
            </form>
          </CardContent>
        </Card>

        <AdminSectionCard title={t("admin.clients.detail.relatedData")}>
          <Tabs
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as ClientRelatedKind)}
          >
            <TabsList className="mb-4 flex h-auto w-full flex-wrap justify-start">
              {relatedTabs.map((tab) => (
                <TabsTrigger key={tab.kind} value={tab.kind}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {relatedTabs.map((tab) => (
              <TabsContent key={tab.kind} value={tab.kind}>
                <DataGrid
                  data={related[tab.kind].rows}
                  columns={columnsByKind[tab.kind]}
                  rowKey={(row) =>
                    row.id ??
                    row.booking_id ??
                    row.ticket_number ??
                    `${tab.kind}-${JSON.stringify(row)}`
                  }
                  sortBy={related[tab.kind].sortBy}
                  sortDir={related[tab.kind].sortDir}
                  onSort={(key) =>
                    dispatch(setRelatedSort({ kind: tab.kind, sortBy: key }))
                  }
                  pagination={related[tab.kind].pagination}
                  onPageChange={(nextPage) =>
                    dispatch(setRelatedPage({ kind: tab.kind, page: nextPage }))
                  }
                  isLoading={related[tab.kind].isLoading}
                  emptyMessage={t("admin.clients.detail.emptyRelated", {
                    kind: tab.label.toLowerCase(),
                  })}
                  noBleeding
                />
              </TabsContent>
            ))}
          </Tabs>
        </AdminSectionCard>
      </motion.div>
    </AdminLayout>
  );
};

export default AdminClientDetail;
