import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useFormik } from "formik";
import * as Yup from "yup";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CircleSlash,
  Link2,
  Loader2,
  MessageSquareText,
  Pencil,
  PhoneCall,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Star,
  Ticket,
  Unplug,
} from "lucide-react";
import { toast } from "sonner";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { AdminCardGridSkeleton } from "@/components/admin/AdminSkeletons";
import MetaHelmet from "@/components/MetaHelmet";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppLocale } from "@/i18n/useAppLocale";
import {
  addSupportPhoneLine,
  fetchSupportPhoneLines,
  setSupportPhoneLineWebhooks,
  updateSupportPhoneLine,
  type PhoneLineError,
} from "@/store/slices/supportPhoneLinesSlice";
import type {
  SupportPhoneLine,
  SupportPhoneLineStatus,
  SupportPhoneLineUpdateRequest,
  SupportPhoneLineWebhookStatus,
  TwilioAvailableNumber,
} from "@shared/api";
import { logger } from "@/lib/logger";

const formatPhone = (e164: string) => parsePhoneNumberFromString(e164)?.formatInternational() ?? e164;

const STATUS_STYLE: Record<SupportPhoneLineWebhookStatus, { className: string; icon: typeof CheckCircle2 }> = {
  connected: { className: "bg-accent text-accent-foreground", icon: CheckCircle2 },
  partial: { className: "bg-secondary text-secondary-foreground", icon: AlertTriangle },
  not_connected: { className: "bg-muted text-muted-foreground", icon: CircleSlash },
  elsewhere: { className: "bg-destructive/10 text-destructive", icon: ShieldAlert },
  not_in_account: { className: "bg-destructive/10 text-destructive", icon: ShieldAlert },
  unknown: { className: "bg-muted text-muted-foreground", icon: AlertTriangle },
};

/** API error codes with a translation in errors.codes.* */
const PHONE_LINE_ERROR_CODES = new Set([
  "platform_admin_required",
  "twilio_not_configured",
  "twilio_number_not_found",
  "twilio_number_in_use",
  "twilio_request_failed",
  "phone_line_exists",
  "phone_line_not_found",
  "phone_line_inactive",
  "phone_line_primary",
  "phone_line_no_channel",
]);

type Confirm =
  | { kind: "disconnect"; line: SupportPhoneLine }
  | { kind: "takeover"; line: SupportPhoneLine; usedBy: string }
  | { kind: "deactivate"; line: SupportPhoneLine };

/** DockNow staff: the Twilio numbers the support assistant answers (SMS + calls). */
export default function AdminSupportPhoneLines() {
  const { t, appLocale } = useAppLocale();
  const dispatch = useAppDispatch();
  const host = useAppSelector((s) => s.hostAuth.host);
  const { data, loading, error, saving } = useAppSelector((s) => s.supportPhoneLines);
  const isPlatformAdmin = !!host?.is_platform_admin;
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<SupportPhoneLineStatus | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  const errorText = useCallback(
    (e: PhoneLineError | null | undefined) =>
      e?.code && PHONE_LINE_ERROR_CODES.has(e.code) ? t(`errors.codes.${e.code}`, { host: e.used_by || "" }) : t("errors.generic"),
    [t],
  );

  const load = useCallback(
    (silent = false) => {
      if (isPlatformAdmin) void dispatch(fetchSupportPhoneLines({ silent }));
    },
    [dispatch, isPlatformAdmin],
  );
  useEffect(() => load(), [load]);

  const update = async (line: SupportPhoneLine, changes: SupportPhoneLineUpdateRequest, okKey = "admin.support.phoneLines.saved") => {
    const r = await dispatch(updateSupportPhoneLine({ id: line.id, changes }));
    if (updateSupportPhoneLine.rejected.match(r)) {
      logger.warn("[phone-lines] update failed", r.payload);
      toast.error(errorText(r.payload));
      load(true);
      return false;
    }
    toast.success(t(okKey));
    return true;
  };

  const webhooks = async (line: SupportPhoneLine, mode: "connect" | "disconnect", force = false) => {
    const r = await dispatch(setSupportPhoneLineWebhooks({ id: line.id, mode, force }));
    if (setSupportPhoneLineWebhooks.rejected.match(r)) {
      if (r.payload?.code === "twilio_number_in_use" && !force) {
        setConfirm({ kind: "takeover", line, usedBy: r.payload.used_by || "" });
        return;
      }
      toast.error(errorText(r.payload));
      return;
    }
    if (r.payload.sms_routed_by_service) {
      toast.warning(t("admin.support.phoneLines.serviceWarning", { service: r.payload.sms_routed_by_service }));
    } else {
      toast.success(t(mode === "connect" ? "admin.support.phoneLines.connected" : "admin.support.phoneLines.disconnected"));
    }
    load(true);
  };

  const lines = data?.lines ?? [];
  const totals = useMemo(
    () =>
      lines.reduce(
        (acc, l) => ({
          texts: acc.texts + l.stats.sms_chats_30d,
          calls: acc.calls + l.stats.calls_30d,
          tickets: acc.tickets + l.stats.open_tickets,
        }),
        { texts: 0, calls: 0, tickets: 0 },
      ),
    [lines],
  );

  if (host && !isPlatformAdmin) {
    return (
      <AdminLayout>
        <div className="flex h-[60vh] flex-col items-center justify-center gap-3 text-center">
          <ShieldAlert className="h-10 w-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{t("admin.support.phoneLines.platformOnly")}</p>
        </div>
      </AdminLayout>
    );
  }

  const number = new Intl.NumberFormat(appLocale);

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.support.phoneLines.metaTitle")} description={t("admin.support.phoneLines.description")} noindex />
      <div className="space-y-6" data-testid="phone-lines-page">
        <Link to="/admin/support" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" />
          {t("admin.support.phoneLines.back")}
        </Link>
        <AdminPageHeader
          icon={PhoneCall}
          title={t("admin.support.phoneLines.title")}
          description={t("admin.support.phoneLines.description")}
          actions={
            <>
              <Button variant="outline" size="sm" onClick={() => load()} disabled={loading}>
                <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                {t("admin.support.refresh")}
              </Button>
              <Button size="sm" onClick={() => setAddOpen(true)} disabled={!data?.twilio.reachable} data-testid="phone-lines-add">
                <Plus className="mr-2 h-4 w-4" />
                {t("admin.support.phoneLines.add")}
              </Button>
            </>
          }
        />

        {data && (!data.twilio.configured || !data.phone_enabled || !data.twilio.reachable) ? (
          <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive" role="alert" data-testid="phone-lines-alert">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              {!data.twilio.configured
                ? t("admin.support.phoneLines.twilioMissing")
                : !data.twilio.reachable
                  ? t("admin.support.phoneLines.twilioDown")
                  : t("admin.support.phoneLines.phoneOff")}
            </p>
          </div>
        ) : null}
        {error && !data ? <p className="text-sm text-destructive">{errorText(error)}</p> : null}
        {data && !data.natural_voice.healthy && lines.some((l) => l.voice_engine === "natural") ? (
          <div className="flex items-start gap-3 rounded-xl border border-border bg-secondary p-4 text-sm text-secondary-foreground" role="status" data-testid="natural-voice-paused">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>{t("admin.support.phoneLines.engine.paused", { count: data.natural_voice.failures_15m })}</p>
          </div>
        ) : null}

        {data && lines.length > 0 ? (
          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: MessageSquareText, label: t("admin.support.phoneLines.stats.texts"), value: totals.texts },
              { icon: PhoneCall, label: t("admin.support.phoneLines.stats.calls"), value: totals.calls },
              { icon: Ticket, label: t("admin.support.phoneLines.stats.tickets"), value: totals.tickets },
            ].map(({ icon: Icon, label, value }) => (
              <Card key={label}>
                <CardContent className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/20 bg-primary/10">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xl font-bold leading-none text-foreground">{number.format(value)}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">{label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : null}

        {loading && !data ? (
          <AdminCardGridSkeleton />
        ) : data && lines.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
                <PhoneCall className="h-6 w-6 text-primary" />
              </div>
              <p className="font-semibold text-foreground">{t("admin.support.phoneLines.emptyTitle")}</p>
              <p className="max-w-sm text-sm text-muted-foreground">{t("admin.support.phoneLines.emptyBody")}</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {lines.map((line, i) => (
              <motion.div key={line.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.25 }}>
                <PhoneLineCard
                  line={line}
                  busy={saving === line.id}
                  onToggle={(changes) =>
                    changes.is_active === false ? setConfirm({ kind: "deactivate", line }) : void update(line, changes)
                  }
                  onPrimary={() => void update(line, { is_primary: true }, "admin.support.phoneLines.primarySet")}
                  onEdit={() => setEditing(line)}
                  onConnect={() => void webhooks(line, "connect")}
                  onDisconnect={() => setConfirm({ kind: "disconnect", line })}
                />
              </motion.div>
            ))}
          </div>
        )}

        {data ? (
          <p className="text-xs text-muted-foreground">
            {t("admin.support.phoneLines.webhookHint", { sms: data.webhooks.sms, voice: data.webhooks.voice })}
          </p>
        ) : null}
      </div>

      <AddLineDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        available={data?.available ?? []}
        busy={saving === "add"}
        onAdd={async (values) => {
          const r = await dispatch(addSupportPhoneLine({ twilio_sid: values.sid, label: values.label || null, default_locale: values.locale === "ask" ? null : values.locale }));
          if (addSupportPhoneLine.rejected.match(r)) {
            toast.error(errorText(r.payload));
            return;
          }
          setAddOpen(false);
          toast.success(t("admin.support.phoneLines.added"));
          if (values.connect) {
            await webhooks(r.payload, "connect");
          } else {
            load(true);
          }
        }}
      />

      <EditLineDialog
        line={editing}
        busy={!!editing && saving === editing.id}
        onClose={() => setEditing(null)}
        onSave={async (values) => {
          if (!editing) return;
          const ok = await update(editing, { label: values.label.trim() || null, default_locale: values.locale === "ask" ? null : values.locale });
          if (ok) setEditing(null);
        }}
      />

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm ? t(`admin.support.phoneLines.confirm.${confirm.kind}.title`, { phone: formatPhone(confirm.line.phone_e164) }) : ""}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm
                ? t(`admin.support.phoneLines.confirm.${confirm.kind}.body`, {
                    phone: formatPhone(confirm.line.phone_e164),
                    host: confirm.kind === "takeover" ? confirm.usedBy : "",
                  })
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.support.phoneLines.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (!confirm) return;
                const c = confirm;
                setConfirm(null);
                if (c.kind === "disconnect") void webhooks(c.line, "disconnect");
                else if (c.kind === "takeover") void webhooks(c.line, "connect", true);
                else void update(c.line, { is_active: false });
              }}
            >
              {confirm ? t(`admin.support.phoneLines.confirm.${confirm.kind}.action`) : ""}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}

function PhoneLineCard({
  line,
  busy,
  onToggle,
  onPrimary,
  onEdit,
  onConnect,
  onDisconnect,
}: {
  line: SupportPhoneLineStatus;
  busy: boolean;
  onToggle: (changes: SupportPhoneLineUpdateRequest) => void;
  onPrimary: () => void;
  onEdit: () => void;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  const { t, appLocale } = useAppLocale();
  const status = STATUS_STYLE[line.webhook_status];
  const StatusIcon = status.icon;
  const lastActivity = line.stats.last_activity_at
    ? new Intl.DateTimeFormat(appLocale, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(line.stats.last_activity_at))
    : null;
  const canConnect = line.webhook_status !== "connected" && line.webhook_status !== "not_in_account" && line.webhook_status !== "unknown";
  const engineEditable = line.voice_enabled && line.is_active;

  return (
    <Card className={`relative overflow-hidden transition-opacity ${line.is_active ? "" : "opacity-70"}`} data-testid={`phone-line-${line.id}`}>
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-primary/60 to-accent" aria-hidden />
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-bold tracking-tight text-foreground tabular-nums">{formatPhone(line.phone_e164)}</p>
              {line.is_primary ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                  <Star className="h-3 w-3 fill-current" />
                  {t("admin.support.phoneLines.primary")}
                </span>
              ) : null}
            </div>
            <button type="button" onClick={onEdit} className="group mt-0.5 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              {line.label || t("admin.support.phoneLines.noLabel")}
              <Pencil className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            {busy ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : null}
            <Switch
              checked={line.is_active}
              disabled={busy}
              onCheckedChange={(v) => onToggle({ is_active: v })}
              aria-label={t("admin.support.phoneLines.active")}
              data-testid="phone-line-active"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`} data-testid="phone-line-status">
            <StatusIcon className="h-3.5 w-3.5" />
            {t(`admin.support.phoneLines.status.${line.webhook_status}`, { host: line.used_by || "" })}
          </span>
          <span className="text-xs text-muted-foreground">
            {line.default_locale ? t(`admin.support.phoneLines.locale.${line.default_locale}`) : t("admin.support.phoneLines.locale.ask")}
          </span>
        </div>

        {line.sms_routed_by_service ? (
          <p className="flex items-start gap-2 rounded-lg bg-destructive/10 p-2.5 text-xs text-destructive">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t("admin.support.phoneLines.serviceWarning", { service: line.sms_routed_by_service })}
          </p>
        ) : null}

        <div className="grid grid-cols-2 gap-2">
          {(["sms", "voice"] as const).map((ch) => {
            const enabled = ch === "sms" ? line.sms_enabled : line.voice_enabled;
            const capable = line.capabilities ? line.capabilities[ch] : true;
            const Icon = ch === "sms" ? MessageSquareText : PhoneCall;
            return (
              <label key={ch} className={`flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary/40 px-3 py-2.5 ${capable ? "cursor-pointer" : "opacity-60"}`}>
                <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Icon className="h-4 w-4 text-primary" />
                  {t(`admin.support.phoneLines.channel.${ch}`)}
                </span>
                <Switch
                  checked={enabled && capable}
                  disabled={busy || !capable || !line.is_active}
                  onCheckedChange={(v) => onToggle(ch === "sms" ? { sms_enabled: v } : { voice_enabled: v })}
                  data-testid={`phone-line-${ch}`}
                />
              </label>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <div
            role="radiogroup"
            aria-label={t("admin.support.phoneLines.engine.label")}
            aria-disabled={!engineEditable}
            className={`grid grid-cols-2 gap-1 rounded-xl bg-secondary/60 p-1 transition-opacity ${engineEditable ? "" : "opacity-60"}`}
            data-testid="phone-line-engine"
          >
            {(["classic", "natural"] as const).map((engine) => {
              const selected = line.voice_engine === engine;
              return (
                <button
                  key={engine}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={busy || selected || !engineEditable}
                  onClick={() => onToggle({ voice_engine: engine })}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                    selected ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {engine === "natural" ? <Sparkles className={`h-3.5 w-3.5 ${selected ? "text-primary" : ""}`} /> : <PhoneCall className="h-3.5 w-3.5" />}
                  {t(`admin.support.phoneLines.engine.${engine}`)}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            {t(line.voice_engine === "natural" ? "admin.support.phoneLines.engine.naturalHint" : "admin.support.phoneLines.engine.classicHint")}
          </p>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>{t("admin.support.phoneLines.lineStats", { texts: line.stats.sms_chats_30d, calls: line.stats.calls_30d })}</span>
          {line.stats.open_tickets ? <span className="text-primary">{t("admin.support.phoneLines.openTickets", { count: line.stats.open_tickets })}</span> : null}
          {lastActivity ? <span>{t("admin.support.phoneLines.lastActivity", { date: lastActivity })}</span> : null}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          {canConnect ? (
            <Button size="sm" onClick={onConnect} disabled={busy} data-testid="phone-line-connect">
              <Link2 className="mr-1.5 h-3.5 w-3.5" />
              {t("admin.support.phoneLines.connect")}
            </Button>
          ) : null}
          {line.webhook_status === "connected" || line.webhook_status === "partial" ? (
            <Button size="sm" variant="outline" onClick={onDisconnect} disabled={busy} data-testid="phone-line-disconnect">
              <Unplug className="mr-1.5 h-3.5 w-3.5" />
              {t("admin.support.phoneLines.disconnect")}
            </Button>
          ) : null}
          {!line.is_primary && line.is_active ? (
            <Button size="sm" variant="ghost" onClick={onPrimary} disabled={busy}>
              <Star className="mr-1.5 h-3.5 w-3.5" />
              {t("admin.support.phoneLines.makePrimary")}
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

type LocaleChoice = "ask" | "en" | "es";

function LocaleSelect({ value, onChange }: { value: LocaleChoice; onChange: (v: LocaleChoice) => void }) {
  const { t } = useAppLocale();
  return (
    <Select value={value} onValueChange={(v) => onChange(v as LocaleChoice)}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="ask">{t("admin.support.phoneLines.locale.ask")}</SelectItem>
        <SelectItem value="en">{t("admin.support.phoneLines.locale.en")}</SelectItem>
        <SelectItem value="es">{t("admin.support.phoneLines.locale.es")}</SelectItem>
      </SelectContent>
    </Select>
  );
}

const lineSchema = Yup.object({ label: Yup.string().trim().max(80) });

function EditLineDialog({
  line,
  busy,
  onClose,
  onSave,
}: {
  line: SupportPhoneLineStatus | null;
  busy: boolean;
  onClose: () => void;
  onSave: (v: { label: string; locale: LocaleChoice }) => Promise<void>;
}) {
  const { t } = useAppLocale();
  const formik = useFormik({
    initialValues: { label: line?.label ?? "", locale: (line?.default_locale ?? "ask") as LocaleChoice },
    enableReinitialize: true,
    validationSchema: lineSchema,
    onSubmit: onSave,
  });
  return (
    <Dialog open={!!line} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{line ? formatPhone(line.phone_e164) : ""}</DialogTitle>
          <DialogDescription>{t("admin.support.phoneLines.editDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={formik.handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="line-label">{t("admin.support.phoneLines.labelField")}</Label>
            <Input id="line-label" {...formik.getFieldProps("label")} placeholder={t("admin.support.phoneLines.labelPlaceholder")} maxLength={80} />
            {formik.touched.label && formik.errors.label ? <p className="text-xs text-destructive">{t("admin.support.phoneLines.labelTooLong")}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label>{t("admin.support.phoneLines.localeField")}</Label>
            <LocaleSelect value={formik.values.locale} onChange={(v) => formik.setFieldValue("locale", v)} />
            <p className="text-xs text-muted-foreground">{t("admin.support.phoneLines.localeHint")}</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("admin.support.phoneLines.cancel")}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
              {t("admin.support.phoneLines.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddLineDialog({
  open,
  onOpenChange,
  available,
  busy,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  available: TwilioAvailableNumber[];
  busy: boolean;
  onAdd: (v: { sid: string; label: string; locale: LocaleChoice; connect: boolean }) => Promise<void>;
}) {
  const { t } = useAppLocale();
  const formik = useFormik({
    initialValues: { sid: "", label: "", locale: "ask" as LocaleChoice, connect: true },
    validationSchema: lineSchema.shape({ sid: Yup.string().required() }),
    onSubmit: async (v, helpers) => {
      await onAdd(v);
      helpers.resetForm();
    },
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("admin.support.phoneLines.addTitle")}</DialogTitle>
          <DialogDescription>{t("admin.support.phoneLines.addDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={formik.handleSubmit} className="space-y-4">
          {available.length === 0 ? (
            <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">{t("admin.support.phoneLines.noneAvailable")}</p>
          ) : (
            <div className="space-y-2" role="radiogroup" data-testid="phone-lines-available">
              {available.map((n) => {
                const taken = !!n.used_by;
                const selected = formik.values.sid === n.sid;
                return (
                  <button
                    key={n.sid}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={taken}
                    onClick={() => formik.setFieldValue("sid", n.sid)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      selected ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-secondary/60"
                    } ${taken ? "cursor-not-allowed opacity-60" : ""}`}
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold tabular-nums text-foreground">{formatPhone(n.phone_e164)}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {taken ? t("admin.support.phoneLines.usedBy", { host: n.used_by }) : n.friendly_name}
                      </span>
                    </span>
                    <span className="flex shrink-0 gap-1">
                      {n.capabilities.sms ? <MessageSquareText className="h-4 w-4 text-primary" aria-label={t("admin.support.phoneLines.channel.sms")} /> : null}
                      {n.capabilities.voice ? <PhoneCall className="h-4 w-4 text-primary" aria-label={t("admin.support.phoneLines.channel.voice")} /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="new-line-label">{t("admin.support.phoneLines.labelField")}</Label>
            <Input id="new-line-label" {...formik.getFieldProps("label")} placeholder={t("admin.support.phoneLines.labelPlaceholder")} maxLength={80} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("admin.support.phoneLines.localeField")}</Label>
            <LocaleSelect value={formik.values.locale} onChange={(v) => formik.setFieldValue("locale", v)} />
          </div>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5 text-sm">
            <span>{t("admin.support.phoneLines.connectNow")}</span>
            <Switch checked={formik.values.connect} onCheckedChange={(v) => formik.setFieldValue("connect", v)} />
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("admin.support.phoneLines.cancel")}
            </Button>
            <Button type="submit" disabled={busy || !formik.values.sid}>
              {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}
              {t("admin.support.phoneLines.addAction")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
