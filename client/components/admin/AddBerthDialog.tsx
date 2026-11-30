import { useEffect, useRef, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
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
import type { MarinaDockItem } from "@/store/slices/adminMarinasSlice";
import { useAppLocale } from "@/i18n/useAppLocale";
import type { SlipBerthType } from "@shared/slipLayoutGeo";

export type AddBerthFormValues = {
  slip_number: string;
  dock_id: string;
  berth_type: SlipBerthType;
  length_ft: string;
  width_ft: string;
  depth_ft: string;
  price_per_day: string;
};

interface AddBerthDialogProps {
  open: boolean;
  docks: MarinaDockItem[];
  saving?: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateDock: (name: string) => Promise<number | null>;
  onSubmit: (values: AddBerthFormValues) => Promise<void>;
}

export default function AddBerthDialog({
  open,
  docks,
  saving,
  onOpenChange,
  onCreateDock,
  onSubmit,
}: AddBerthDialogProps) {
  const { t } = useAppLocale();
  const [tab, setTab] = useState<"basic" | "pricing">("basic");
  const [newDockName, setNewDockName] = useState("");

  const formik = useFormik<AddBerthFormValues>({
    enableReinitialize: true,
    initialValues: {
      slip_number: "",
      dock_id: docks[0] ? String(docks[0].id) : "none",
      berth_type: "fixed",
      length_ft: "40",
      width_ft: "14",
      depth_ft: "",
      price_per_day: "",
    },
    validationSchema: Yup.object({
      slip_number: Yup.string().required(t("validation.slipNumberRequired")),
      length_ft: Yup.number().min(1).required(t("validation.lengthRequired")),
      width_ft: Yup.number().min(1).required(t("validation.widthRequired")),
      price_per_day: Yup.number().min(0).required(t("validation.priceRequired")),
    }),
    onSubmit: async (values) => {
      await onSubmit(values);
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("admin.slips.addBerth.title")}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          {t("admin.slips.addBerth.subtitle")}
        </p>
        <div className="inline-flex rounded-lg border border-border p-0.5">
          <Button
            type="button"
            size="sm"
            variant={tab === "basic" ? "default" : "ghost"}
            className="h-8"
            onClick={() => setTab("basic")}
          >
            {t("admin.slips.addBerth.basic")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === "pricing" ? "default" : "ghost"}
            className="h-8"
            onClick={() => setTab("pricing")}
          >
            {t("admin.slips.addBerth.pricing")}
          </Button>
        </div>
        <form className="space-y-4" onSubmit={formik.handleSubmit}>
          {tab === "basic" ? (
            <>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">
                  {t("admin.slips.addBerth.code")}
                </span>
                <Input
                  name="slip_number"
                  value={formik.values.slip_number}
                  onChange={formik.handleChange}
                  placeholder="A-01"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">
                  {t("admin.slips.list.dock")}
                </span>
                <Select
                  value={formik.values.dock_id}
                  onValueChange={(value) =>
                    formik.setFieldValue("dock_id", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      {t("admin.slips.docks.unassigned")}
                    </SelectItem>
                    {docks.map((dock) => (
                      <SelectItem key={dock.id} value={String(dock.id)}>
                        {dock.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <div className="flex gap-2">
                <Input
                  value={newDockName}
                  onChange={(e) => setNewDockName(e.target.value)}
                  placeholder={t("admin.slips.docks.newName")}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={!newDockName.trim()}
                  onClick={async () => {
                    const id = await onCreateDock(newDockName.trim());
                    if (id != null) {
                      formik.setFieldValue("dock_id", String(id));
                      setNewDockName("");
                    }
                  }}
                >
                  {t("admin.slips.docks.add")}
                </Button>
              </div>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">
                  {t("admin.slips.list.type")}
                </span>
                <Select
                  value={formik.values.berth_type}
                  onValueChange={(value) =>
                    formik.setFieldValue("berth_type", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fixed">
                      {t("admin.slips.berthTypes.fixed")}
                    </SelectItem>
                    <SelectItem value="floating">
                      {t("admin.slips.berthTypes.floating")}
                    </SelectItem>
                    <SelectItem value="mooring">
                      {t("admin.slips.berthTypes.mooring")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </label>
            </>
          ) : (
            <>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">
                  {t("admin.slips.addBerth.basePrice")}
                </span>
                <Input
                  name="price_per_day"
                  type="number"
                  min="0"
                  value={formik.values.price_per_day}
                  onChange={formik.handleChange}
                />
              </label>
              <div className="grid grid-cols-3 gap-2">
                <Input
                  name="length_ft"
                  type="number"
                  min="1"
                  placeholder={t("admin.slips.placeholders.lengthFt")}
                  value={formik.values.length_ft}
                  onChange={formik.handleChange}
                />
                <Input
                  name="width_ft"
                  type="number"
                  min="1"
                  placeholder={t("admin.slips.placeholders.widthFt")}
                  value={formik.values.width_ft}
                  onChange={formik.handleChange}
                />
                <Input
                  name="depth_ft"
                  type="number"
                  min="0"
                  placeholder={t("admin.slips.placeholders.depthFt")}
                  value={formik.values.depth_ft}
                  onChange={formik.handleChange}
                />
              </div>
            </>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={saving}>
              {t("admin.slips.addBerth.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
