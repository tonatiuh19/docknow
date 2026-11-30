import { useMemo, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { Building2, Pencil, Plus, Trash2 } from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import { AdminMarinaListSkeleton } from "@/components/admin/AdminSkeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePortalMarinaManagement } from "@/hooks/usePortalMarinaManagement";
import { useAppLocale } from "@/i18n/useAppLocale";
import { useAppDispatch } from "@/store/hooks";
import { manageMarinaDocks } from "@/store/slices/adminMarinasSlice";

export default function MarinaDocksPage() {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { portalMarina, marina, isLoading, saving, error, refresh } =
    usePortalMarinaManagement();
  const [editingId, setEditingId] = useState<number | null>(null);

  const docks = useMemo(
    () =>
      [...(marina?.docks || [])].sort(
        (a, b) => a.sort_order - b.sort_order || a.id - b.id,
      ),
    [marina?.docks],
  );

  const formik = useFormik({
    initialValues: { name: "", sort_order: "0" },
    validationSchema: Yup.object({
      name: Yup.string().trim().required(t("validation.nameRequired")),
      sort_order: Yup.number().min(0).required(t("validation.nameRequired")),
    }),
    onSubmit: async (values, { resetForm }) => {
      if (!marina) return;
      if (editingId) {
        await dispatch(
          manageMarinaDocks({
            action: "update",
            dockId: editingId,
            dock: {
              name: values.name.trim(),
              sort_order: Number(values.sort_order),
            },
          }),
        );
      } else {
        await dispatch(
          manageMarinaDocks({
            action: "create",
            marinaId: marina.id,
            dock: {
              name: values.name.trim(),
              sort_order: Number(values.sort_order),
            },
          }),
        );
      }
      setEditingId(null);
      resetForm();
      refresh();
    },
  });

  const startEdit = (dock: { id: number; name: string; sort_order: number }) => {
    setEditingId(dock.id);
    formik.setValues({
      name: dock.name,
      sort_order: String(dock.sort_order),
    });
  };

  const handleDelete = async (dockId: number) => {
    await dispatch(manageMarinaDocks({ action: "delete", dockId }));
    if (editingId === dockId) {
      setEditingId(null);
      formik.resetForm();
    }
    refresh();
  };

  return (
    <AdminLayout>
      <div className="space-y-4">
        <AdminPageHeader
          title={t("admin.nav.myMarina.docks")}
          description={t("admin.nav.myMarina.docksDescription")}
          icon={Building2}
        />
        <AdminErrorMessage error={error} />

        {!portalMarina ? (
          <AdminSectionCard>
            <p className="text-sm text-muted-foreground">
              {t("admin.nav.myMarina.selectMarinaFirst")}
            </p>
          </AdminSectionCard>
        ) : isLoading && !marina ? (
          <AdminMarinaListSkeleton />
        ) : !marina ? (
          <AdminSectionCard>
            <p className="text-sm text-muted-foreground">
              {t("admin.nav.myMarina.marinaNotInManagement", {
                name: portalMarina.name,
              })}
            </p>
          </AdminSectionCard>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <AdminSectionCard
              title={portalMarina.name}
              description={t("admin.nav.myMarina.docksListDescription", {
                count: docks.length,
              })}
            >
              {docks.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("admin.nav.myMarina.docksEmpty")}
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {docks.map((dock) => (
                    <li
                      key={dock.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {dock.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t("admin.nav.myMarina.sortOrder")}: {dock.sort_order}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => startEdit(dock)}
                          aria-label={t("common.edit")}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          disabled={saving}
                          onClick={() => void handleDelete(dock.id)}
                          aria-label={t("common.delete")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </AdminSectionCard>

            <AdminSectionCard
              title={
                editingId
                  ? t("admin.nav.myMarina.editDock")
                  : t("admin.nav.myMarina.addDock")
              }
            >
              <form onSubmit={formik.handleSubmit} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">
                    {t("common.name")}
                  </label>
                  <Input
                    name="name"
                    value={formik.values.name}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                  />
                  {formik.touched.name && formik.errors.name ? (
                    <p className="mt-1 text-xs text-destructive">
                      {formik.errors.name}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">
                    {t("admin.nav.myMarina.sortOrder")}
                  </label>
                  <Input
                    name="sort_order"
                    type="number"
                    min={0}
                    value={formik.values.sort_order}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={saving} className="gap-1.5">
                    <Plus className="h-4 w-4" />
                    {editingId ? t("common.save") : t("admin.nav.myMarina.addDock")}
                  </Button>
                  {editingId ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setEditingId(null);
                        formik.resetForm();
                      }}
                    >
                      {t("common.cancel")}
                    </Button>
                  ) : null}
                </div>
              </form>
            </AdminSectionCard>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
