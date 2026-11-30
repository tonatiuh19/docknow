import { type FormikProps } from "formik";
import { CalendarDays, Ship, Users } from "lucide-react";
import AdminSidePanel, { AdminPanelSection } from "@/components/admin/AdminSidePanel";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import HostClientPicker from "@/components/admin/HostClientPicker";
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
import type { HostClientListItem } from "@shared/api";
import { useAppLocale } from "@/i18n/useAppLocale";

interface MarinaOption {
  id: number;
  name: string;
  slip_selection?: "guest_required" | "host_assigns";
}

interface SlipOption {
  id: number;
  slip_number: string;
  price_per_day?: number | string;
}

interface BoatOption {
  id: number;
  name: string;
  length_meters?: number | null;
  boat_type?: string | null;
}

interface ManualBookingFormValues {
  marinaId: string;
  slipId: string;
  checkIn: string;
  checkOut: string;
  guestUserId: number | "";
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  boatId: string;
  boatName: string;
  boatLengthMeters: string;
  boatWidthMeters: string;
  boatDraftMeters: string;
  pricePerDay: string;
  notes: string;
}

interface ManualBookingPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formik: FormikProps<ManualBookingFormValues>;
  marinas: MarinaOption[];
  slips: SlipOption[];
  pickerBoats: BoatOption[];
  pickerBoatsLoading: boolean;
  creating: boolean;
  error: string | null;
  onSelectClient: (client: HostClientListItem) => void;
  onMarinaChange: (marinaId: string) => void;
  hostAssignsSlip?: boolean;
  showTieredDimensions?: boolean;
}

export default function ManualBookingPanel({
  open,
  onOpenChange,
  formik,
  marinas,
  slips,
  pickerBoats,
  pickerBoatsLoading,
  creating,
  error,
  onSelectClient,
  onMarinaChange,
  hostAssignsSlip = false,
  showTieredDimensions = false,
}: ManualBookingPanelProps) {
  const { t } = useAppLocale();
  const bookingMarinaSlips = slips;

  return (
    <AdminSidePanel
      open={open}
      onOpenChange={onOpenChange}
      title={t("admin.bookings.manualBooking.title")}
      description={t("admin.bookings.manualBooking.description")}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="manual-booking-form" disabled={creating}>
            {creating
              ? t("common.saving")
              : t("admin.bookings.manualBooking.saveBooking")}
          </Button>
        </div>
      }
    >
      <form
        id="manual-booking-form"
        onSubmit={formik.handleSubmit}
        className="space-y-4"
      >
        <AdminPanelSection
          title={t("admin.bookings.manualBooking.marinaAndSlip")}
          description={t("admin.bookings.manualBooking.marinaAndSlipDescription")}
          icon={<Ship className="h-4 w-4" />}
        >
          <div className="space-y-4">
            <div>
              <Label>{t("admin.bookings.detail.marina")}</Label>
              <Select
                value={formik.values.marinaId}
                onValueChange={(value) => {
                  onMarinaChange(value);
                  formik.setFieldValue("marinaId", value);
                }}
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
              {formik.touched.marinaId && formik.errors.marinaId && (
                <p className="mt-1 text-xs text-destructive">
                  {formik.errors.marinaId}
                </p>
              )}
            </div>

            <div>
              {hostAssignsSlip ? (
                <p className="text-sm text-muted-foreground">
                  {t("pricing.hostAssignsSlip")}
                </p>
              ) : (
                <>
                  <Label>{t("admin.bookings.manualBooking.slip")}</Label>
                  <Select
                    value={formik.values.slipId}
                    onValueChange={(value) => {
                      formik.setFieldValue("slipId", value);
                      const slip = bookingMarinaSlips.find(
                        (item) => String(item.id) === value,
                      );
                      if (slip?.price_per_day != null) {
                        formik.setFieldValue(
                          "pricePerDay",
                          String(slip.price_per_day),
                        );
                      }
                    }}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue
                        placeholder={t("admin.bookings.manualBooking.selectSlip")}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {bookingMarinaSlips.map((slip) => (
                        <SelectItem key={slip.id} value={String(slip.id)}>
                          {slip.slip_number}
                          {slip.price_per_day != null
                            ? t("admin.bookings.manualBooking.perDaySuffix", {
                                rate: Number(slip.price_per_day).toFixed(0),
                              })
                            : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formik.touched.slipId && formik.errors.slipId && (
                    <p className="mt-1 text-xs text-destructive">
                      {formik.errors.slipId}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </AdminPanelSection>

        <AdminPanelSection
          title={t("admin.bookings.manualBooking.stayDates")}
          icon={<CalendarDays className="h-4 w-4" />}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>{t("admin.bookings.manualBooking.checkIn")}</Label>
              <Input
                type="date"
                name="checkIn"
                className="mt-1"
                value={formik.values.checkIn}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
              {formik.touched.checkIn && formik.errors.checkIn && (
                <p className="mt-1 text-xs text-destructive">
                  {formik.errors.checkIn}
                </p>
              )}
            </div>
            <div>
              <Label>{t("admin.bookings.manualBooking.checkOut")}</Label>
              <Input
                type="date"
                name="checkOut"
                className="mt-1"
                value={formik.values.checkOut}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
              />
              {formik.touched.checkOut && formik.errors.checkOut && (
                <p className="mt-1 text-xs text-destructive">
                  {formik.errors.checkOut}
                </p>
              )}
            </div>
          </div>
        </AdminPanelSection>

        <AdminPanelSection
          title={t("admin.bookings.manualBooking.guestAndVessel")}
          description={t("admin.bookings.manualBooking.guestAndVesselDescription")}
          icon={<Users className="h-4 w-4" />}
        >
          <div className="space-y-4">
            <div>
              <Label>{t("admin.bookings.manualBooking.client")}</Label>
              <HostClientPicker
                key={formik.values.marinaId || "none"}
                marinaId={formik.values.marinaId}
                selectedUserId={formik.values.guestUserId}
                selectedLabel={formik.values.guestName}
                selectedEmail={formik.values.guestEmail}
                onSelect={onSelectClient}
              />
              {formik.touched.guestUserId && formik.errors.guestUserId && (
                <p className="mt-1 text-xs text-destructive">
                  {formik.errors.guestUserId}
                </p>
              )}
            </div>

            {formik.values.guestUserId && pickerBoats.length > 0 ? (
              <div>
                <Label>{t("admin.bookings.manualBooking.boatProfile")}</Label>
                <Select
                  value={formik.values.boatId || "new"}
                  onValueChange={(value) => {
                    if (value === "new") {
                      formik.setFieldValue("boatId", "new");
                      formik.setFieldValue("boatName", "");
                      formik.setFieldValue("boatLengthMeters", "");
                      return;
                    }
                    const boat = pickerBoats.find(
                      (item) => String(item.id) === value,
                    );
                    formik.setFieldValue("boatId", value);
                    formik.setFieldValue("boatName", boat?.name || "");
                    formik.setFieldValue(
                      "boatLengthMeters",
                      boat?.length_meters != null
                        ? String(boat.length_meters)
                        : "",
                    );
                  }}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue
                      placeholder={
                        pickerBoatsLoading
                          ? t("admin.bookings.manualBooking.loadingBoats")
                          : t("admin.bookings.manualBooking.selectBoat")
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">
                      {t("admin.bookings.manualBooking.newBoat")}
                    </SelectItem>
                    {pickerBoats.map((boat) => (
                      <SelectItem key={boat.id} value={String(boat.id)}>
                        {boat.name}
                        {boat.length_meters != null
                          ? ` · ${boat.length_meters}m`
                          : ""}
                        {boat.boat_type ? ` · ${boat.boat_type}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{t("admin.bookings.manualBooking.boatName")}</Label>
                <Input
                  name="boatName"
                  className="mt-1"
                  value={formik.values.boatName}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  disabled={
                    Boolean(formik.values.boatId) &&
                    formik.values.boatId !== "new"
                  }
                />
                {formik.touched.boatName && formik.errors.boatName && (
                  <p className="mt-1 text-xs text-destructive">
                    {formik.errors.boatName}
                  </p>
                )}
              </div>
              <div>
                <Label>{t("admin.bookings.manualBooking.lengthM")}</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0.1"
                  name="boatLengthMeters"
                  className="mt-1"
                  value={formik.values.boatLengthMeters}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  disabled={
                    Boolean(formik.values.boatId) &&
                    formik.values.boatId !== "new"
                  }
                />
                {formik.touched.boatLengthMeters &&
                  formik.errors.boatLengthMeters && (
                    <p className="mt-1 text-xs text-destructive">
                      {formik.errors.boatLengthMeters}
                    </p>
                  )}
              </div>
            </div>
            {showTieredDimensions && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{t("pricing.manualBookingBeam")}</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0.1"
                    name="boatWidthMeters"
                    className="mt-1"
                    value={formik.values.boatWidthMeters}
                    onChange={formik.handleChange}
                  />
                </div>
                <div>
                  <Label>{t("pricing.manualBookingDraft")}</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0.1"
                    name="boatDraftMeters"
                    className="mt-1"
                    value={formik.values.boatDraftMeters}
                    onChange={formik.handleChange}
                  />
                </div>
              </div>
            )}
          </div>
        </AdminPanelSection>

        <AdminPanelSection title={t("admin.bookings.manualBooking.pricingAndNotes")}>
          <div className="space-y-4">
            <div>
              <Label>{t("admin.bookings.manualBooking.dailyRateUsd")}</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                name="pricePerDay"
                className="mt-1"
                value={formik.values.pricePerDay}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder={t("admin.bookings.manualBooking.dailyRatePlaceholder")}
              />
            </div>
            <div>
              <Label>{t("admin.bookings.manualBooking.notesOptional")}</Label>
              <Textarea
                name="notes"
                className="mt-1"
                value={formik.values.notes}
                onChange={formik.handleChange}
                rows={3}
              />
            </div>
          </div>
        </AdminPanelSection>

        <AdminErrorMessage error={error} />
      </form>
    </AdminSidePanel>
  );
}
