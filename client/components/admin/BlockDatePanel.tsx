import { type FormikProps } from "formik";
import { Lock } from "lucide-react";
import AdminSidePanel, { AdminPanelSection } from "@/components/admin/AdminSidePanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { useAppLocale } from "@/i18n/useAppLocale";

interface MarinaOption {
  id: number;
  name: string;
}

interface SlipOption {
  id: number;
  marina_id: number;
  marina_name: string;
  slip_number: string;
}

interface BlockDateFormValues {
  marinaId: string;
  slipId: string;
  startDate: string;
  endDate: string;
  reason: string;
  isAllDay: boolean;
  startTime: string;
  endTime: string;
}

interface BlockDatePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formik: FormikProps<BlockDateFormValues>;
  wizardStep: number;
  onWizardStepChange: (step: number) => void;
  marinas: MarinaOption[];
  slips: SlipOption[];
  creating: boolean;
}

export default function BlockDatePanel({
  open,
  onOpenChange,
  formik,
  wizardStep,
  onWizardStepChange,
  marinas,
  slips,
  creating,
}: BlockDatePanelProps) {
  const { t } = useAppLocale();
  const selectedMarinaSlips = slips.filter(
    (slip) =>
      !formik.values.marinaId ||
      Number(formik.values.marinaId) === slip.marina_id,
  );

  return (
    <AdminSidePanel
      open={open}
      onOpenChange={onOpenChange}
      title={t("admin.bookings.blockDate.title")}
      description={t("admin.bookings.blockDate.description")}
      badges={
        <Badge variant="outline">
          {t("admin.bookings.blockDate.stepOf", {
            current: wizardStep,
            total: 2,
          })}
        </Badge>
      }
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {wizardStep === 2 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => onWizardStepChange(1)}
            >
              {t("common.back")}
            </Button>
          )}
          {wizardStep === 1 ? (
            <Button
              type="button"
              onClick={async () => {
                await formik.setTouched({
                  marinaId: true,
                  startDate: true,
                  endDate: true,
                });
                const errors = await formik.validateForm();
                if (!errors.marinaId && !errors.startDate && !errors.endDate) {
                  onWizardStepChange(2);
                }
              }}
            >
              {t("common.continue")}
            </Button>
          ) : (
            <Button
              type="submit"
              form="block-date-form"
              disabled={
                creating ||
                !formik.values.reason ||
                !formik.values.reason.trim()
              }
            >
              {creating
                ? t("admin.bookings.blockDate.creating")
                : t("admin.bookings.blockDate.createBlock")}
            </Button>
          )}
        </div>
      }
    >
      <form
        id="block-date-form"
        onSubmit={formik.handleSubmit}
        className="space-y-4"
      >
        {wizardStep === 1 && (
          <AdminPanelSection
            title={t("admin.bookings.blockDate.whereAndWhen")}
            description={t("admin.bookings.blockDate.whereAndWhenDescription")}
            icon={<Lock className="h-4 w-4" />}
          >
            <div className="space-y-4">
              <div>
                <Label>{t("admin.bookings.detail.marina")}</Label>
                <Select
                  value={formik.values.marinaId}
                  onValueChange={(value) =>
                    formik.setFieldValue("marinaId", value)
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue
                      placeholder={t("admin.bookings.manualBooking.selectMarina")}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {marinas.map((marina) => (
                      <SelectItem key={marina.id} value={String(marina.id)}>
                        {marina.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>{t("admin.bookings.blockDate.slipOptional")}</Label>
                <Select
                  value={formik.values.slipId || "all"}
                  onValueChange={(value) =>
                    formik.setFieldValue(
                      "slipId",
                      value === "all" ? "" : value,
                    )
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue
                      placeholder={t("admin.bookings.blockDate.allSlips")}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {t("admin.bookings.blockDate.allSlips")}
                    </SelectItem>
                    {selectedMarinaSlips.map((slip) => (
                      <SelectItem key={slip.id} value={String(slip.id)}>
                        {t("admin.bookings.blockDate.slipOption", {
                          marina: slip.marina_name,
                          number: slip.slip_number,
                        })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{t("admin.bookings.blockDate.startDate")}</Label>
                  <Input
                    type="date"
                    name="startDate"
                    value={formik.values.startDate}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    className="mt-1"
                  />
                  {formik.touched.startDate && formik.errors.startDate && (
                    <p className="mt-1 text-xs text-destructive">
                      {formik.errors.startDate}
                    </p>
                  )}
                </div>
                <div>
                  <Label>{t("admin.bookings.blockDate.endDate")}</Label>
                  <Input
                    type="date"
                    name="endDate"
                    value={formik.values.endDate}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    className="mt-1"
                  />
                  {formik.touched.endDate && formik.errors.endDate && (
                    <p className="mt-1 text-xs text-destructive">
                      {formik.errors.endDate}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </AdminPanelSection>
        )}

        {wizardStep === 2 && (
          <AdminPanelSection
            title={t("admin.bookings.blockDate.blockDetails")}
            description={t("admin.bookings.blockDate.blockDetailsDescription")}
            icon={<Lock className="h-4 w-4" />}
          >
            <div className="space-y-4">
              <div>
                <Label>{t("admin.bookings.blockDate.reason")}</Label>
                <Textarea
                  name="reason"
                  value={formik.values.reason}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  rows={3}
                  placeholder={t("admin.bookings.blockDate.reasonPlaceholder")}
                  className="mt-1"
                />
                {formik.touched.reason && formik.errors.reason && (
                  <p className="mt-1 text-xs text-destructive">
                    {formik.errors.reason}
                  </p>
                )}
              </div>

              <div>
                <Label>{t("admin.bookings.blockDate.blockType")}</Label>
                <Select
                  value={formik.values.isAllDay ? "all_day" : "interval"}
                  onValueChange={(value) => {
                    const nextAllDay = value === "all_day";
                    formik.setFieldValue("isAllDay", nextAllDay);
                    if (nextAllDay) {
                      formik.setFieldValue("startTime", "");
                      formik.setFieldValue("endTime", "");
                    }
                  }}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue
                      placeholder={t("admin.bookings.blockDate.selectBlockType")}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all_day">
                      {t("admin.bookings.blockDate.fullDay")}
                    </SelectItem>
                    <SelectItem value="interval">
                      {t("admin.bookings.blockDate.timeInterval")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {!formik.values.isAllDay && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>{t("admin.bookings.blockDate.startTime")}</Label>
                    <Input
                      type="time"
                      name="startTime"
                      value={formik.values.startTime}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      className="mt-1"
                    />
                    {formik.touched.startTime && formik.errors.startTime && (
                      <p className="mt-1 text-xs text-destructive">
                        {formik.errors.startTime}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>{t("admin.bookings.blockDate.endTime")}</Label>
                    <Input
                      type="time"
                      name="endTime"
                      value={formik.values.endTime}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      className="mt-1"
                    />
                    {formik.touched.endTime && formik.errors.endTime && (
                      <p className="mt-1 text-xs text-destructive">
                        {formik.errors.endTime}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </AdminPanelSection>
        )}
      </form>
    </AdminSidePanel>
  );
}
