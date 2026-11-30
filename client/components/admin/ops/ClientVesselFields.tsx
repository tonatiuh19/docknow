import { useEffect } from "react";
import { Plus, Sailboat, Ship } from "lucide-react";
import HostClientPicker from "@/components/admin/HostClientPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchHostClientPickerBoats } from "@/store/slices/adminClientsSlice";
import { fetchBoatTypes } from "@/store/slices/bookingSlice";

export interface ClientVesselValue {
  userId: number | "";
  clientLabel: string;
  clientEmail: string;
  boatId: number | "";
  useNewBoat: boolean;
  newBoatName: string;
  newBoatLength: string;
  newBoatWidth: string;
  newBoatDraft: string;
  newBoatTypeId: string;
  newBoatRegistration: string;
}

export const emptyClientVessel: ClientVesselValue = {
  userId: "",
  clientLabel: "",
  clientEmail: "",
  boatId: "",
  useNewBoat: false,
  newBoatName: "",
  newBoatLength: "",
  newBoatWidth: "",
  newBoatDraft: "",
  newBoatTypeId: "",
  newBoatRegistration: "",
};

/** Validation message keys for the client + vessel step (Yup-free helper). */
export function clientVesselErrors(v: ClientVesselValue): Partial<Record<keyof ClientVesselValue, string>> {
  const errors: Partial<Record<keyof ClientVesselValue, string>> = {};
  if (!v.userId) errors.userId = "admin.ops.errors.clientRequired";
  if (v.useNewBoat) {
    if (!v.newBoatName.trim()) errors.newBoatName = "admin.ops.errors.vesselNameRequired";
    if (!(Number(v.newBoatLength) > 0)) errors.newBoatLength = "admin.ops.errors.lengthRequired";
  } else if (!v.boatId) {
    errors.boatId = "admin.ops.errors.vesselRequired";
  }
  return errors;
}

/** API payload pieces for `userId` + `boatId | newBoat`. */
export function clientVesselPayload(v: ClientVesselValue) {
  return {
    userId: Number(v.userId),
    ...(v.useNewBoat
      ? {
          newBoat: {
            name: v.newBoatName.trim(),
            lengthMeters: Number(v.newBoatLength),
            widthMeters: v.newBoatWidth ? Number(v.newBoatWidth) : null,
            draftMeters: v.newBoatDraft ? Number(v.newBoatDraft) : null,
            boatTypeId: v.newBoatTypeId ? Number(v.newBoatTypeId) : null,
            registrationNumber: v.newBoatRegistration.trim() || null,
          },
        }
      : { boatId: Number(v.boatId) }),
  };
}

/**
 * Client picker (with quick-add) + the client's vessels or an inline new
 * vessel. Shared by berth requests, contracts and the vessel registry.
 */
export default function ClientVesselFields({
  marinaId,
  value,
  onChange,
  errors = {},
  showVessel = true,
}: {
  marinaId: number;
  value: ClientVesselValue;
  onChange: (next: ClientVesselValue) => void;
  errors?: Partial<Record<keyof ClientVesselValue, string>>;
  showVessel?: boolean;
}) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { boats, boatsLoading } = useAppSelector((state) => state.adminClients.picker);
  const boatTypes = useAppSelector((state) => state.booking.boatTypes);

  useEffect(() => {
    if (value.userId) void dispatch(fetchHostClientPickerBoats(Number(value.userId)));
  }, [dispatch, value.userId]);

  useEffect(() => {
    if (showVessel && !boatTypes.length) void dispatch(fetchBoatTypes());
  }, [dispatch, showVessel, boatTypes.length]);

  // Pre-select the only boat, or switch to "new vessel" when none exist.
  useEffect(() => {
    if (!value.userId || boatsLoading || value.boatId || value.useNewBoat) return;
    if (boats.length === 1) onChange({ ...value, boatId: boats[0].id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boats, boatsLoading]);

  const set = (patch: Partial<ClientVesselValue>) => onChange({ ...value, ...patch });
  const err = (key: keyof ClientVesselValue) =>
    errors[key] ? <p className="mt-1 text-xs text-destructive">{t(errors[key]!)}</p> : null;

  return (
    <div className="space-y-5">
      <div>
        <HostClientPicker
          marinaId={String(marinaId)}
          selectedUserId={value.userId}
          selectedLabel={value.clientLabel}
          selectedEmail={value.clientEmail}
          onSelect={(client) =>
            onChange({
              ...value,
              userId: client.id,
              clientLabel: client.full_name,
              clientEmail: client.email,
              boatId: "",
              useNewBoat: false,
            })
          }
        />
        {err("userId")}
      </div>

      {showVessel && value.userId ? (
        <div className="space-y-3 rounded-2xl border border-border bg-muted/30 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Ship className="h-4 w-4 text-primary" />
              {t("admin.ops.common.vessel")}
            </p>
            <Button
              type="button"
              size="sm"
              variant={value.useNewBoat ? "default" : "outline"}
              onClick={() => set({ useNewBoat: !value.useNewBoat, boatId: "" })}
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              {t("admin.ops.common.addVessel")}
            </Button>
          </div>

          {!value.useNewBoat ? (
            <div>
              {boatsLoading ? (
                <p className="text-xs text-muted-foreground">{t("admin.ops.common.loading")}</p>
              ) : boats.length ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {boats.map((boat) => (
                    <button
                      key={boat.id}
                      type="button"
                      onClick={() => set({ boatId: boat.id })}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border bg-card p-3 text-left transition-all hover:border-primary/50",
                        value.boatId === boat.id
                          ? "border-primary ring-2 ring-primary/20"
                          : "border-border",
                      )}
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Sailboat className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {boat.name}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {[boat.length_meters ? `${boat.length_meters} m` : null, boat.boat_type]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">{t("admin.ops.common.noVessels")}</p>
              )}
              {err("boatId")}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>{t("admin.ops.common.vesselName")} *</Label>
                <Input
                  value={value.newBoatName}
                  onChange={(e) => set({ newBoatName: e.target.value })}
                />
                {err("newBoatName")}
              </div>
              <div>
                <Label>{t("admin.ops.common.lengthM")} *</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={value.newBoatLength}
                  onChange={(e) => set({ newBoatLength: e.target.value })}
                />
                {err("newBoatLength")}
              </div>
              <div>
                <Label>{t("admin.ops.common.beamM")}</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={value.newBoatWidth}
                  onChange={(e) => set({ newBoatWidth: e.target.value })}
                />
              </div>
              <div>
                <Label>{t("admin.ops.common.draftM")}</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={value.newBoatDraft}
                  onChange={(e) => set({ newBoatDraft: e.target.value })}
                />
              </div>
              <div>
                <Label>{t("admin.ops.common.boatType")}</Label>
                <Select
                  value={value.newBoatTypeId || undefined}
                  onValueChange={(v) => set({ newBoatTypeId: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("admin.ops.common.select")} />
                  </SelectTrigger>
                  <SelectContent>
                    {boatTypes.map((bt) => (
                      <SelectItem key={bt.id} value={String(bt.id)}>
                        {bt.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label>{t("admin.ops.common.registration")}</Label>
                <Input
                  value={value.newBoatRegistration}
                  onChange={(e) => set({ newBoatRegistration: e.target.value })}
                />
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
