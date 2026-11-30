import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { motion } from "framer-motion";
import {
  BedDouble,
  Sparkles,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  DoorClosed,
  DoorOpen,
  Hotel,
  Pencil,
  Plus,
  Receipt,
  Trash2,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminSidePanel, { AdminEmptyState } from "@/components/admin/AdminSidePanel";
import HostClientPicker from "@/components/admin/HostClientPicker";
import MetaHelmet from "@/components/MetaHelmet";
import OpsKpiCard from "@/components/admin/ops/OpsKpiCard";
import OpsStatusBadge, { type OpsTone } from "@/components/admin/ops/OpsStatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { useOpsMarina } from "@/hooks/useOpsMarina";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchHotel,
  fetchRoomBookings,
  invoiceRoomBooking,
  saveRoom,
  saveRoomBooking,
  saveRoomType,
} from "@/store/slices/hospitalitySlice";
import { addDaysIso } from "@shared/marinaOps";
import {
  ACTIVE_ROOM_STATUSES,
  freeRooms,
  occupancyForNight,
  roomStayTotal,
  type Room,
  type RoomBooking,
  type RoomBookingStatus,
  type RoomType,
} from "@shared/hospitality";
import { toast } from "sonner";

const DAYS = 14;
const todayIso = () => new Date().toISOString().slice(0, 10);
const STATUS_TONE: Record<RoomBookingStatus, OpsTone> = {
  reserved: "primary",
  checked_in: "success",
  checked_out: "muted",
  cancelled: "danger",
  no_show: "danger",
};

export default function AdminHotel() {
  const { t, appLocale } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinaId, money } = useOpsMarina();
  const { rooms, roomTypes, roomBookings, hotelLoading, error } = useAppSelector((s) => s.hospitality);
  const [start, setStart] = useState(addDaysIso(todayIso(), -1));
  const [tab, setTab] = useState("calendar");
  const [newBooking, setNewBooking] = useState<{ roomId?: number; checkIn: string } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const end = addDaysIso(start, DAYS);
  const today = todayIso();

  useEffect(() => {
    if (marinaId) void dispatch(fetchHotel({ marinaId }));
  }, [dispatch, marinaId]);
  const reload = () => marinaId && void dispatch(fetchRoomBookings({ marinaId, from: start, to: end }));
  useEffect(reload, [dispatch, marinaId, start, end]); // eslint-disable-line react-hooks/exhaustive-deps

  const days = useMemo(() => Array.from({ length: DAYS }, (_, i) => addDaysIso(start, i)), [start]);
  const active = roomBookings.filter((b) => ACTIVE_ROOM_STATUSES.includes(b.status));
  const arrivals = active.filter((b) => b.checkIn === today && b.status === "reserved");
  const departures = active.filter((b) => b.checkOut === today && b.status === "checked_in");
  const dirty = rooms.filter((r) => r.housekeeping === "dirty").length;
  const occTonight = occupancyForNight(rooms, roomBookings, today);
  const open = roomBookings.find((b) => b.publicId === openId) || null;

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.hosp.hotel.title")} />
      <div className="space-y-6">
        <AdminPageHeader
          icon={Hotel}
          title={t("admin.hosp.hotel.title")}
          description={t("admin.hosp.hotel.subtitle")}
          actions={
            <Button onClick={() => setNewBooking({ checkIn: today })} disabled={!rooms.length}>
              <Plus className="mr-1.5 h-4 w-4" />
              {t("admin.hosp.hotel.newBooking")}
            </Button>
          }
        />
        <AdminErrorMessage error={error} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <OpsKpiCard icon={BedDouble} label={t("admin.hosp.hotel.kpi.occupancy")} value={`${occTonight}%`} tone="primary" index={0} />
          <OpsKpiCard icon={DoorOpen} label={t("admin.hosp.hotel.kpi.arrivals")} value={arrivals.length} index={1} />
          <OpsKpiCard icon={DoorClosed} label={t("admin.hosp.hotel.kpi.departures")} value={departures.length} index={2} />
          <OpsKpiCard icon={Sparkles} label={t("admin.hosp.hotel.kpi.dirty")} value={dirty} tone={dirty ? "danger" : "default"} index={3} onClick={() => setTab("rooms")} />
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="calendar" className="gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              {t("admin.hosp.hotel.tabs.calendar")}
            </TabsTrigger>
            <TabsTrigger value="rooms" className="gap-1.5">
              <BedDouble className="h-3.5 w-3.5" />
              {t("admin.hosp.hotel.tabs.rooms")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="calendar" className="mt-4">
            <AdminSectionCard
              toolbar={
                <div className="flex items-center gap-1">
                  <Button size="icon" variant="ghost" onClick={() => setStart(addDaysIso(start, -7))} aria-label={t("admin.ops.common.previous")}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setStart(addDaysIso(today, -1))}>
                    {t("admin.hosp.hotel.today")}
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => setStart(addDaysIso(start, 7))} aria-label={t("admin.ops.common.next")}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              }
            >
              {!rooms.length && !hotelLoading ? (
                <AdminEmptyState icon={<BedDouble className="h-5 w-5" />} title={t("admin.hosp.hotel.noRooms")} description={t("admin.hosp.hotel.noRoomsHint")} />
              ) : (
                <div className="overflow-x-auto">
                  <div className="min-w-[900px]">
                    <div className="grid" style={{ gridTemplateColumns: `140px repeat(${DAYS}, minmax(0, 1fr))` }}>
                      <div />
                      {days.map((d) => {
                        const date = new Date(`${d}T00:00:00Z`);
                        return (
                          <div key={d} className={cn("border-b border-border px-1 pb-1 text-center", d === today && "rounded-t-lg bg-primary/10")}>
                            <p className="text-[10px] uppercase text-muted-foreground">{date.toLocaleDateString(appLocale, { weekday: "short", timeZone: "UTC" })}</p>
                            <p className={cn("text-sm font-semibold", d === today && "text-primary")}>{date.getUTCDate()}</p>
                            <p className="text-[10px] text-muted-foreground">{occupancyForNight(rooms, roomBookings, d)}%</p>
                          </div>
                        );
                      })}
                    </div>
                    {rooms.map((room) => {
                      const rowBookings = roomBookings.filter((b) => b.roomId === room.id && b.status !== "cancelled" && b.checkIn < end && b.checkOut > start);
                      return (
                        <div key={room.id} className="relative grid border-b border-border" style={{ gridTemplateColumns: `140px repeat(${DAYS}, minmax(0, 1fr))` }}>
                          <div className="flex items-center gap-2 py-2 pr-2">
                            <span className={cn("h-2 w-2 rounded-full", room.housekeeping === "dirty" ? "bg-destructive" : room.housekeeping === "inspected" ? "bg-primary" : "bg-accent")} />
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold">{room.roomNumber}</span>
                              <span className="block truncate text-[11px] text-muted-foreground">{room.roomTypeName}</span>
                            </span>
                          </div>
                          {days.map((d) => (
                            <button
                              key={d}
                              type="button"
                              disabled={room.status === "out_of_service" || d < today}
                              onClick={() => setNewBooking({ roomId: room.id, checkIn: d })}
                              className={cn(
                                "h-12 border-l border-border transition-colors hover:bg-primary/5 disabled:cursor-default disabled:hover:bg-transparent",
                                room.status === "out_of_service" && "bg-muted bg-[repeating-linear-gradient(45deg,transparent,transparent_6px,hsl(var(--border))_6px,hsl(var(--border))_7px)]",
                                d === today && "bg-primary/5",
                              )}
                              aria-label={t("admin.hosp.hotel.bookCell", { room: room.roomNumber, date: d })}
                            />
                          ))}
                          {rowBookings.map((b) => {
                            const from = b.checkIn < start ? start : b.checkIn;
                            const to = b.checkOut > end ? end : b.checkOut;
                            const col = days.indexOf(from);
                            const span = Math.max(1, days.indexOf(addDaysIso(to, -1)) - col + 1);
                            return (
                              <motion.button
                                key={b.publicId}
                                type="button"
                                layout
                                initial={{ opacity: 0, scaleX: 0.9 }}
                                animate={{ opacity: 1, scaleX: 1 }}
                                onClick={() => setOpenId(b.publicId)}
                                className={cn(
                                  "absolute top-1.5 z-10 flex h-9 items-center overflow-hidden rounded-lg px-2 text-left text-xs font-semibold shadow-sm transition-transform hover:-translate-y-0.5",
                                  b.status === "checked_in" && "bg-primary text-primary-foreground",
                                  b.status === "reserved" && "border border-primary bg-primary/15 text-primary",
                                  b.status === "checked_out" && "bg-muted text-muted-foreground",
                                  b.status === "no_show" && "bg-destructive/10 text-destructive line-through",
                                )}
                                style={{
                                  left: `calc(140px + (100% - 140px) * ${col} / ${DAYS} + 3px)`,
                                  width: `calc((100% - 140px) * ${span} / ${DAYS} - 6px)`,
                                }}
                              >
                                <span className="truncate">{b.guestName}</span>
                              </motion.button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </AdminSectionCard>
          </TabsContent>

          <TabsContent value="rooms" className="mt-4">
            {marinaId ? <RoomsSetup marinaId={marinaId} rooms={rooms} roomTypes={roomTypes} money={money} /> : null}
          </TabsContent>
        </Tabs>
      </div>

      {marinaId && newBooking ? (
        <BookingDialog marinaId={marinaId} initial={newBooking} rooms={rooms} roomTypes={roomTypes} money={money} onClose={() => setNewBooking(null)} onSaved={(id) => { setNewBooking(null); reload(); setOpenId(id); }} />
      ) : null}
      {marinaId ? <BookingPanel marinaId={marinaId} booking={open} money={money} onClose={() => setOpenId(null)} onChanged={reload} /> : null}
    </AdminLayout>
  );
}

function BookingDialog({
  marinaId,
  initial,
  rooms,
  roomTypes,
  money,
  onClose,
  onSaved,
}: {
  marinaId: number;
  initial: { roomId?: number; checkIn: string };
  rooms: Room[];
  roomTypes: RoomType[];
  money: (n: number) => string;
  onClose: () => void;
  onSaved: (publicId: string) => void;
}) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { roomBookings, saving } = useAppSelector((s) => s.hospitality);
  const firstRoom = rooms.find((r) => r.id === initial.roomId);
  const formik = useFormik({
    initialValues: {
      userId: "" as number | "",
      clientLabel: "",
      clientEmail: "",
      roomId: initial.roomId ? String(initial.roomId) : "",
      checkIn: initial.checkIn,
      checkOut: addDaysIso(initial.checkIn, 2),
      guests: "2",
      nightlyRate: firstRoom ? String(roomTypes.find((rt) => rt.id === firstRoom.roomTypeId)?.baseRate ?? "") : "",
      notes: "",
    },
    validationSchema: Yup.object({
      userId: Yup.number().typeError(t("admin.ops.errors.clientRequired")).required(t("admin.ops.errors.clientRequired")),
      roomId: Yup.string().required(t("admin.hosp.errors.roomRequired")),
      checkOut: Yup.string().test("after", t("admin.ops.errors.departureAfterArrival"), function (v) {
        return !!v && v > (this.parent as { checkIn: string }).checkIn;
      }),
      guests: Yup.number().min(1).required(),
      nightlyRate: Yup.number().typeError(t("admin.ops.errors.amountInvalid")).min(0).required(t("admin.ops.errors.amountInvalid")),
    }),
    onSubmit: async (v) => {
      const res = await dispatch(
        saveRoomBooking({
          marinaId,
          roomId: Number(v.roomId),
          userId: Number(v.userId),
          checkIn: v.checkIn,
          checkOut: v.checkOut,
          guests: Number(v.guests),
          nightlyRate: Number(v.nightlyRate),
          notes: v.notes || null,
        }),
      );
      if (saveRoomBooking.fulfilled.match(res)) {
        toast.success(t("admin.hosp.hotel.bookingCreated", { number: res.payload.bookingNumber }));
        onSaved(res.payload.publicId);
      } else toast.error(res.payload as string);
    },
  });
  const v = formik.values;
  const available = v.checkOut > v.checkIn ? freeRooms(rooms, roomBookings, v.checkIn, v.checkOut) : [];
  const err = (k: keyof typeof v) => (formik.submitCount > 0 && formik.errors[k] ? <p className="mt-1 text-xs text-destructive">{String(formik.errors[k])}</p> : null);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <form onSubmit={formik.handleSubmit} className="space-y-3">
          <DialogHeader>
            <DialogTitle>{t("admin.hosp.hotel.newBooking")}</DialogTitle>
          </DialogHeader>
          <HostClientPicker
            marinaId={String(marinaId)}
            selectedUserId={v.userId}
            selectedLabel={v.clientLabel}
            selectedEmail={v.clientEmail}
            onSelect={(c) => void formik.setValues({ ...v, userId: c.id, clientLabel: c.full_name, clientEmail: c.email })}
          />
          {err("userId")}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t("admin.hosp.hotel.checkIn")}</Label>
              <Input type="date" {...formik.getFieldProps("checkIn")} />
            </div>
            <div>
              <Label>{t("admin.hosp.hotel.checkOut")}</Label>
              <Input type="date" min={v.checkIn} {...formik.getFieldProps("checkOut")} />
              {err("checkOut")}
            </div>
          </div>
          <div>
            <Label>{t("admin.hosp.hotel.room")}</Label>
            <Select
              value={v.roomId || undefined}
              onValueChange={(id) => {
                const room = rooms.find((r) => String(r.id) === id);
                const rate = roomTypes.find((rt) => rt.id === room?.roomTypeId)?.baseRate;
                void formik.setValues({ ...v, roomId: id, nightlyRate: rate != null ? String(rate) : v.nightlyRate });
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("admin.hosp.hotel.pickRoom", { count: available.length })} />
              </SelectTrigger>
              <SelectContent>
                {available.map((r) => (
                  <SelectItem key={r.id} value={String(r.id)}>
                    {r.roomNumber} · {r.roomTypeName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {err("roomId")}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t("admin.hosp.hotel.guests")}</Label>
              <Input type="number" min="1" {...formik.getFieldProps("guests")} />
            </div>
            <div>
              <Label>{t("admin.hosp.hotel.nightlyRate")}</Label>
              <Input type="number" step="0.01" {...formik.getFieldProps("nightlyRate")} />
              {err("nightlyRate")}
            </div>
          </div>
          <div>
            <Label>{t("admin.ops.common.notes")}</Label>
            <Textarea rows={2} {...formik.getFieldProps("notes")} />
          </div>
          <DialogFooter className="items-center sm:justify-between">
            <span className="text-sm font-semibold">{money(roomStayTotal(v.checkIn, v.checkOut, Number(v.nightlyRate) || 0))}</span>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                {t("admin.ops.common.cancel")}
              </Button>
              <Button type="submit" disabled={saving}>
                {t("admin.hosp.hotel.reserve")}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BookingPanel({
  marinaId,
  booking: b,
  money,
  onClose,
  onChanged,
}: {
  marinaId: number;
  booking: RoomBooking | null;
  money: (n: number) => string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t, formatAdminDate } = useAppLocale();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const saving = useAppSelector((s) => s.hospitality.saving);
  const setStatus = async (status: RoomBookingStatus) => {
    if (!b) return;
    const res = await dispatch(saveRoomBooking({ marinaId, publicId: b.publicId, status }));
    if (saveRoomBooking.fulfilled.match(res)) {
      toast.success(t(`admin.hosp.hotel.statusDone.${status}`));
      onChanged();
    } else toast.error(res.payload as string);
  };
  const actions: Partial<Record<RoomBookingStatus, Array<[RoomBookingStatus, string]>>> = {
    reserved: [["checked_in", "checkInNow"], ["no_show", "noShow"], ["cancelled", "cancel"]],
    checked_in: [["checked_out", "checkOutNow"]],
    cancelled: [["reserved", "reinstate"]],
    no_show: [["reserved", "reinstate"]],
  };
  return (
    <AdminSidePanel
      open={Boolean(b)}
      onOpenChange={(o) => !o && onClose()}
      title={b ? `${b.bookingNumber} · ${t("admin.hosp.hotel.room")} ${b.roomNumber}` : ""}
      description={b ? `${b.guestName} · ${b.roomTypeName}` : undefined}
      badges={b ? <OpsStatusBadge status={b.status} tone={STATUS_TONE[b.status]} label={t(`admin.hosp.hotel.status.${b.status}`)} /> : null}
      footer={
        b ? (
          <div className="flex flex-wrap justify-end gap-2">
            {b.invoicePublicId ? (
              <Button variant="outline" size="sm" onClick={() => navigate(`/admin/invoicing?open=${b.invoicePublicId}`)}>
                <Receipt className="mr-1 h-3.5 w-3.5" />
                {t("admin.hosp.pos.viewInvoice")}
              </Button>
            ) : b.status !== "cancelled" ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  void dispatch(invoiceRoomBooking({ marinaId, publicId: b.publicId })).then((r) => {
                    if (invoiceRoomBooking.fulfilled.match(r)) navigate(`/admin/invoicing?open=${r.payload}`);
                    else toast.error(r.payload as string);
                  })
                }
              >
                <Receipt className="mr-1 h-3.5 w-3.5" />
                {t("admin.hosp.hotel.createInvoice")}
              </Button>
            ) : null}
            {(actions[b.status] || []).map(([next, key]) => (
              <Button key={next} size="sm" variant={next === "cancelled" || next === "no_show" ? "outline" : "default"} className={cn((next === "cancelled" || next === "no_show") && "text-destructive")} disabled={saving} onClick={() => void setStatus(next)}>
                {t(`admin.hosp.hotel.actions.${key}`)}
              </Button>
            ))}
          </div>
        ) : null
      }
    >
      {b ? (
        <div className="grid grid-cols-2 gap-3 text-sm">
          {[
            [t("admin.hosp.hotel.checkIn"), formatAdminDate(b.checkIn)],
            [t("admin.hosp.hotel.checkOut"), formatAdminDate(b.checkOut)],
            [t("admin.ops.common.nightsCount", { count: b.nights }), `${b.guests} ${t("admin.hosp.hotel.guestsShort")}`],
            [t("admin.hosp.hotel.nightlyRate"), money(b.nightlyRate)],
            [t("admin.ops.common.total"), money(b.total)],
            [t("admin.ops.common.email"), b.guestEmail || "—"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="font-semibold">{value}</p>
            </div>
          ))}
          {b.notes ? <p className="col-span-2 whitespace-pre-line rounded-xl border border-border p-3">{b.notes}</p> : null}
        </div>
      ) : null}
    </AdminSidePanel>
  );
}

function RoomsSetup({ marinaId, rooms, roomTypes, money }: { marinaId: number; rooms: Room[]; roomTypes: RoomType[]; money: (n: number) => string }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const [typeDialog, setTypeDialog] = useState<RoomType | "new" | null>(null);
  const [roomDialog, setRoomDialog] = useState<Room | "new" | null>(null);
  const cycle: Record<Room["housekeeping"], Room["housekeeping"]> = { dirty: "clean", clean: "inspected", inspected: "dirty" };
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <AdminSectionCard
        title={t("admin.hosp.hotel.roomTypes")}
        icon={BedDouble}
        toolbar={
          <Button size="sm" onClick={() => setTypeDialog("new")}>
            <Plus className="mr-1 h-3.5 w-3.5" />
            {t("admin.hosp.hotel.addType")}
          </Button>
        }
      >
        {roomTypes.length ? (
          <div className="space-y-2">
            {roomTypes.map((rt) => (
              <div key={rt.id} className={cn("flex items-center justify-between gap-2 rounded-2xl border border-border p-3", !rt.isActive && "opacity-60")}>
                <div>
                  <p className="font-semibold">{rt.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("admin.hosp.hotel.typeMeta", { capacity: rt.capacity, rooms: rt.roomCount })} · {money(rt.baseRate)} / {t("admin.hosp.hotel.night")}
                  </p>
                </div>
                <Button size="icon" variant="ghost" aria-label={t("admin.ops.common.edit")} onClick={() => setTypeDialog(rt)}>
                  <Pencil className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <AdminEmptyState icon={<BedDouble className="h-5 w-5" />} title={t("admin.hosp.hotel.noTypes")} description={t("admin.hosp.hotel.noTypesHint")} />
        )}
      </AdminSectionCard>
      <AdminSectionCard
        title={t("admin.hosp.hotel.rooms")}
        icon={DoorOpen}
        toolbar={
          <Button size="sm" onClick={() => setRoomDialog("new")} disabled={!roomTypes.length}>
            <Plus className="mr-1 h-3.5 w-3.5" />
            {t("admin.hosp.hotel.addRoom")}
          </Button>
        }
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {rooms.map((r) => (
            <div key={r.id} className={cn("group rounded-2xl border border-border p-3", r.status === "out_of_service" && "border-dashed bg-muted")}>
              <div className="flex items-start justify-between">
                <p className="text-lg font-bold">{r.roomNumber}</p>
                <Button size="icon" variant="ghost" className="h-7 w-7 opacity-60 group-hover:opacity-100" aria-label={t("admin.ops.common.edit")} onClick={() => setRoomDialog(r)}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              </div>
              <p className="truncate text-xs text-muted-foreground">{r.roomTypeName}{r.floor ? ` · ${t("admin.hosp.hotel.floor")} ${r.floor}` : ""}</p>
              <button
                type="button"
                onClick={() => void dispatch(saveRoom({ marinaId, roomId: r.id, housekeeping: cycle[r.housekeeping] }))}
                className={cn(
                  "mt-2 w-full rounded-lg px-2 py-1 text-xs font-semibold transition-colors",
                  r.housekeeping === "dirty" && "bg-destructive/10 text-destructive",
                  r.housekeeping === "clean" && "bg-accent/15 text-primary",
                  r.housekeeping === "inspected" && "bg-primary text-primary-foreground",
                )}
              >
                {t(`admin.hosp.hotel.housekeeping.${r.housekeeping}`)}
              </button>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{t("admin.hosp.hotel.housekeepingHint")}</p>
      </AdminSectionCard>
      {typeDialog ? <RoomTypeDialog marinaId={marinaId} roomType={typeDialog === "new" ? null : typeDialog} onClose={() => setTypeDialog(null)} /> : null}
      {roomDialog ? <RoomDialog marinaId={marinaId} room={roomDialog === "new" ? null : roomDialog} roomTypes={roomTypes} onClose={() => setRoomDialog(null)} /> : null}
    </div>
  );
}

function RoomTypeDialog({ marinaId, roomType, onClose }: { marinaId: number; roomType: RoomType | null; onClose: () => void }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.hospitality.saving);
  const formik = useFormik({
    initialValues: {
      name: roomType?.name || "",
      description: roomType?.description || "",
      capacity: String(roomType?.capacity ?? 2),
      baseRate: roomType ? String(roomType.baseRate) : "",
      taxPercent: roomType ? String(Math.round(roomType.taxRate * 10000) / 100) : "",
      amenities: (roomType?.amenities || []).join(", "),
      isActive: roomType ? roomType.isActive : true,
    },
    validationSchema: Yup.object({
      name: Yup.string().trim().required(t("admin.ops.errors.nameRequired")),
      baseRate: Yup.number().typeError(t("admin.ops.errors.amountInvalid")).min(0).required(t("admin.ops.errors.amountInvalid")),
      capacity: Yup.number().min(1).required(),
    }),
    onSubmit: async (v) => {
      const res = await dispatch(
        saveRoomType({
          marinaId,
          roomTypeId: roomType?.id,
          name: v.name.trim(),
          description: v.description || null,
          capacity: Number(v.capacity),
          baseRate: Number(v.baseRate),
          taxRate: (Number(v.taxPercent) || 0) / 100,
          amenities: v.amenities.split(",").map((a) => a.trim()).filter(Boolean),
          isActive: v.isActive,
        }),
      );
      if (saveRoomType.fulfilled.match(res)) onClose();
      else toast.error(res.payload as string);
    },
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <form onSubmit={formik.handleSubmit} className="space-y-3">
          <DialogHeader>
            <DialogTitle>{roomType ? t("admin.hosp.hotel.editType") : t("admin.hosp.hotel.addType")}</DialogTitle>
          </DialogHeader>
          <div>
            <Label>{t("admin.ops.common.name")} *</Label>
            <Input placeholder={t("admin.hosp.hotel.typeNameHint")} {...formik.getFieldProps("name")} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label>{t("admin.hosp.hotel.capacity")}</Label>
              <Input type="number" min="1" {...formik.getFieldProps("capacity")} />
            </div>
            <div>
              <Label>{t("admin.hosp.hotel.nightlyRate")} *</Label>
              <Input type="number" step="0.01" {...formik.getFieldProps("baseRate")} />
            </div>
            <div>
              <Label>{t("admin.hosp.inventory.taxPercent")}</Label>
              <Input type="number" {...formik.getFieldProps("taxPercent")} />
            </div>
          </div>
          <div>
            <Label>{t("admin.hosp.hotel.amenities")}</Label>
            <Input placeholder={t("admin.hosp.hotel.amenitiesHint")} {...formik.getFieldProps("amenities")} />
          </div>
          <div>
            <Label>{t("admin.ops.common.details")}</Label>
            <Textarea rows={2} {...formik.getFieldProps("description")} />
          </div>
          <DialogFooter className="items-center sm:justify-between">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={formik.values.isActive} onCheckedChange={(c) => formik.setFieldValue("isActive", c)} />
              {t("admin.hosp.common.active")}
            </label>
            <div className="flex gap-2">
              {roomType ? (
                <Button type="button" variant="ghost" className="text-destructive" onClick={() => void dispatch(saveRoomType({ marinaId, roomTypeId: roomType.id, remove: true })).then((r) => (saveRoomType.fulfilled.match(r) ? onClose() : toast.error(r.payload as string)))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              ) : null}
              <Button type="submit" disabled={saving}>
                {t("admin.ops.common.save")}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RoomDialog({ marinaId, room, roomTypes, onClose }: { marinaId: number; room: Room | null; roomTypes: RoomType[]; onClose: () => void }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.hospitality.saving);
  const formik = useFormik({
    initialValues: {
      roomNumber: room?.roomNumber || "",
      roomTypeId: room ? String(room.roomTypeId) : String(roomTypes[0]?.id || ""),
      floor: room?.floor || "",
      outOfService: room?.status === "out_of_service",
      notes: room?.notes || "",
    },
    validationSchema: Yup.object({
      roomNumber: Yup.string().trim().required(t("admin.hosp.errors.roomNumber")),
      roomTypeId: Yup.string().required(t("admin.hosp.errors.roomType")),
    }),
    onSubmit: async (v) => {
      const res = await dispatch(
        saveRoom({
          marinaId,
          roomId: room?.id,
          roomNumber: v.roomNumber.trim(),
          roomTypeId: Number(v.roomTypeId),
          floor: v.floor || null,
          status: v.outOfService ? "out_of_service" : "available",
          notes: v.notes || null,
        }),
      );
      if (saveRoom.fulfilled.match(res)) onClose();
      else toast.error(res.payload as string);
    },
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <form onSubmit={formik.handleSubmit} className="space-y-3">
          <DialogHeader>
            <DialogTitle>{room ? t("admin.hosp.hotel.editRoom") : t("admin.hosp.hotel.addRoom")}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>{t("admin.hosp.hotel.roomNumber")} *</Label>
              <Input {...formik.getFieldProps("roomNumber")} />
              {formik.touched.roomNumber && formik.errors.roomNumber ? <p className="mt-1 text-xs text-destructive">{formik.errors.roomNumber}</p> : null}
            </div>
            <div>
              <Label>{t("admin.hosp.hotel.floor")}</Label>
              <Input {...formik.getFieldProps("floor")} />
            </div>
          </div>
          <div>
            <Label>{t("admin.hosp.hotel.roomType")}</Label>
            <Select value={formik.values.roomTypeId} onValueChange={(v) => formik.setFieldValue("roomTypeId", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {roomTypes.map((rt) => (
                  <SelectItem key={rt.id} value={String(rt.id)}>
                    {rt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={formik.values.outOfService} onCheckedChange={(c) => formik.setFieldValue("outOfService", c)} />
            {t("admin.hosp.hotel.outOfService")}
          </label>
          <Input placeholder={t("admin.ops.common.notes")} {...formik.getFieldProps("notes")} />
          <DialogFooter>
            {room ? (
              <Button type="button" variant="ghost" className="text-destructive" onClick={() => void dispatch(saveRoom({ marinaId, roomId: room.id, remove: true })).then((r) => (saveRoom.fulfilled.match(r) ? onClose() : toast.error(r.payload as string)))}>
                <Trash2 className="h-4 w-4" />
              </Button>
            ) : null}
            <Button type="submit" disabled={saving}>
              {t("admin.ops.common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
