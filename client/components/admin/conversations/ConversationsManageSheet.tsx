import { useEffect, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { Bot, LayoutTemplate, Pencil, Plus, Settings2, Trash2, Zap } from "lucide-react";
import { toast } from "sonner";
import AdminSidePanel, { AdminEmptyState } from "@/components/admin/AdminSidePanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppLocale } from "@/i18n/useAppLocale";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  deleteConversationAutomation,
  deleteConversationTemplate,
  fetchConversationAutomations,
  fetchConversationSettings,
  saveConversationAutomation,
  saveConversationSettings,
  saveConversationTemplate,
} from "@/store/slices/conversationsSlice";
import {
  AUTOMATION_TRIGGERS,
  CONVERSATION_BODY_MAX,
  CONVERSATION_VARIABLES,
  extractVariables,
  isConversationVariable,
  type AutomationTrigger,
  type ConversationAutomation,
  type ConversationTemplate,
} from "@shared/conversations";

const CATEGORIES = ["general", "welcome", "arrival", "payment", "documents", "departure", "review"];

function VariableChips({ onPick }: { onPick: (v: string) => void }) {
  const { t } = useAppLocale();
  return (
    <div className="flex flex-wrap gap-1">
      {CONVERSATION_VARIABLES.map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onPick(`{{${v}}}`)}
          className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-primary/10 hover:text-foreground"
        >
          {t(`conversations.variables.${v}`)}
        </button>
      ))}
    </div>
  );
}

const unknownTest = (msg: string) =>
  Yup.string().test("vars", msg, (v) => extractVariables(v || "").every((n) => isConversationVariable(n)));

function TemplateForm({ marinaId, template, onDone }: { marinaId: number; template: ConversationTemplate | null; onDone: () => void }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.conversations.saving);
  const [focus, setFocus] = useState<"bodyEn" | "bodyEs">("bodyEn");
  const formik = useFormik({
    initialValues: {
      name: template?.name || "",
      category: template?.category || "general",
      bodyEn: template?.bodyEn || "",
      bodyEs: template?.bodyEs || "",
    },
    enableReinitialize: true,
    validationSchema: Yup.object({
      name: Yup.string().trim().required(t("admin.conv.manage.nameRequired")).max(120),
      bodyEn: unknownTest(t("admin.conv.manage.unknownVars")).trim().required(t("admin.conv.manage.bodyRequired")).max(CONVERSATION_BODY_MAX),
      bodyEs: unknownTest(t("admin.conv.manage.unknownVars")).max(CONVERSATION_BODY_MAX),
    }),
    onSubmit: async (values) => {
      const r = await dispatch(saveConversationTemplate({ id: template?.id, marinaId, ...values, bodyEs: values.bodyEs || null }));
      if (saveConversationTemplate.fulfilled.match(r)) {
        toast.success(t("admin.conv.manage.saved"));
        onDone();
      } else toast.error(r.payload || "Error");
    },
  });
  const append = (token: string) => void formik.setFieldValue(focus, `${formik.values[focus]}${token}`);
  return (
    <form onSubmit={formik.handleSubmit} className="space-y-3 rounded-2xl border border-primary/30 bg-primary/5 p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>{t("admin.conv.manage.name")}</Label>
          <Input name="name" value={formik.values.name} onChange={formik.handleChange} />
          {formik.touched.name && formik.errors.name && <p className="text-xs text-destructive">{formik.errors.name}</p>}
        </div>
        <div className="space-y-1.5">
          <Label>{t("admin.conv.manage.category")}</Label>
          <Select value={formik.values.category} onValueChange={(v) => void formik.setFieldValue("category", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {t(`admin.conv.categories.${c}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>{t("common.english")}</Label>
        <Textarea name="bodyEn" rows={4} value={formik.values.bodyEn} onChange={formik.handleChange} onFocus={() => setFocus("bodyEn")} />
        {formik.touched.bodyEn && formik.errors.bodyEn && <p className="text-xs text-destructive">{formik.errors.bodyEn}</p>}
      </div>
      <div className="space-y-1.5">
        <Label>{t("common.spanish")}</Label>
        <Textarea name="bodyEs" rows={4} value={formik.values.bodyEs} onChange={formik.handleChange} onFocus={() => setFocus("bodyEs")} />
        {formik.errors.bodyEs && <p className="text-xs text-destructive">{formik.errors.bodyEs}</p>}
      </div>
      <VariableChips onPick={append} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={saving}>
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
}

function AutomationForm({
  marinaId,
  automation,
  templates,
  onDone,
}: {
  marinaId: number;
  automation: ConversationAutomation | null;
  templates: ConversationTemplate[];
  onDone: () => void;
}) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.conversations.saving);
  const formik = useFormik({
    initialValues: {
      name: automation?.name || "",
      templateId: automation?.templateId ? String(automation.templateId) : "",
      triggerType: (automation?.triggerType || "before_check_in") as AutomationTrigger,
      offsetDays: automation?.offsetDays ?? 1,
      sendHour: automation?.sendHour ?? 9,
    },
    enableReinitialize: true,
    validationSchema: Yup.object({
      name: Yup.string().trim().required(t("admin.conv.manage.nameRequired")),
      templateId: Yup.string().required(t("admin.conv.manage.templateRequired")),
      offsetDays: Yup.number().min(0).max(90),
      sendHour: Yup.number().min(0).max(23),
    }),
    onSubmit: async (v) => {
      const r = await dispatch(
        saveConversationAutomation({
          id: automation?.id,
          marinaId,
          name: v.name,
          templateId: Number(v.templateId),
          triggerType: v.triggerType,
          offsetDays: Number(v.offsetDays),
          sendHour: Number(v.sendHour),
          isActive: automation ? automation.isActive : true,
        }),
      );
      if (saveConversationAutomation.fulfilled.match(r)) {
        toast.success(t("admin.conv.manage.saved"));
        onDone();
      } else toast.error(r.payload || "Error");
    },
  });
  const usesOffset = !["booking_confirmed", "check_in_day"].includes(formik.values.triggerType);
  return (
    <form onSubmit={formik.handleSubmit} className="space-y-3 rounded-2xl border border-primary/30 bg-primary/5 p-4">
      <div className="space-y-1.5">
        <Label>{t("admin.conv.manage.name")}</Label>
        <Input name="name" value={formik.values.name} onChange={formik.handleChange} />
        {formik.touched.name && formik.errors.name && <p className="text-xs text-destructive">{formik.errors.name}</p>}
      </div>
      <div className="space-y-1.5">
        <Label>{t("admin.conv.manage.template")}</Label>
        <Select value={formik.values.templateId} onValueChange={(v) => void formik.setFieldValue("templateId", v)}>
          <SelectTrigger>
            <SelectValue placeholder={t("admin.conv.manage.pickTemplate")} />
          </SelectTrigger>
          <SelectContent>
            {templates.map((tpl) => (
              <SelectItem key={tpl.id} value={String(tpl.id)}>
                {tpl.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {formik.touched.templateId && formik.errors.templateId && <p className="text-xs text-destructive">{formik.errors.templateId}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5 sm:col-span-3">
          <Label>{t("admin.conv.manage.trigger")}</Label>
          <Select value={formik.values.triggerType} onValueChange={(v) => void formik.setFieldValue("triggerType", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {AUTOMATION_TRIGGERS.map((tr) => (
                <SelectItem key={tr} value={tr}>
                  {t(`admin.conv.triggers.${tr}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {usesOffset && (
          <div className="space-y-1.5">
            <Label>{t("admin.conv.manage.offsetDays")}</Label>
            <Input type="number" min={0} max={90} name="offsetDays" value={formik.values.offsetDays} onChange={formik.handleChange} />
          </div>
        )}
        <div className="space-y-1.5">
          <Label>{t("admin.conv.manage.sendHour")}</Label>
          <Input type="number" min={0} max={23} name="sendHour" value={formik.values.sendHour} onChange={formik.handleChange} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t("admin.conv.manage.automationHint")}</p>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={saving}>
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
}

function SettingsForm({ marinaId }: { marinaId: number }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { settings, saving } = useAppSelector((s) => s.conversations);
  const formik = useFormik({
    initialValues: {
      arrivalInstructionsEn: settings?.arrivalInstructionsEn || "",
      arrivalInstructionsEs: settings?.arrivalInstructionsEs || "",
      awayMessageEn: settings?.awayMessageEn || "",
      awayMessageEs: settings?.awayMessageEs || "",
    },
    enableReinitialize: true,
    validationSchema: Yup.object({
      awayMessageEn: unknownTest(t("admin.conv.manage.unknownVars")),
      awayMessageEs: unknownTest(t("admin.conv.manage.unknownVars")),
    }),
    onSubmit: async (v) => {
      const r = await dispatch(saveConversationSettings({ marinaId, ...v }));
      if (saveConversationSettings.fulfilled.match(r)) toast.success(t("admin.conv.manage.saved"));
      else toast.error(r.payload || "Error");
    },
  });
  const field = (name: keyof typeof formik.values, label: string, rows = 4) => (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Textarea name={name} rows={rows} value={formik.values[name]} onChange={formik.handleChange} />
      {formik.errors[name] && <p className="text-xs text-destructive">{formik.errors[name]}</p>}
    </div>
  );
  return (
    <form onSubmit={formik.handleSubmit} className="space-y-5">
      <div className="space-y-3">
        <div>
          <p className="text-sm font-semibold">{t("admin.conv.manage.arrivalTitle")}</p>
          <p className="text-xs text-muted-foreground">{t("admin.conv.manage.arrivalHint")}</p>
        </div>
        {field("arrivalInstructionsEn", t("common.english"))}
        {field("arrivalInstructionsEs", t("common.spanish"))}
      </div>
      <div className="space-y-3">
        <div>
          <p className="text-sm font-semibold">{t("admin.conv.manage.awayTitle")}</p>
          <p className="text-xs text-muted-foreground">{t("admin.conv.manage.awayHint")}</p>
        </div>
        {field("awayMessageEn", t("common.english"), 3)}
        {field("awayMessageEs", t("common.spanish"), 3)}
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
}

export default function ConversationsManageSheet({
  open,
  onOpenChange,
  marinaId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  marinaId: number | null;
}) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { templates, automations } = useAppSelector((s) => s.conversations);
  const [editTpl, setEditTpl] = useState<ConversationTemplate | "new" | null>(null);
  const [editAuto, setEditAuto] = useState<ConversationAutomation | "new" | null>(null);

  useEffect(() => {
    if (open && marinaId) {
      void dispatch(fetchConversationAutomations({ marinaId }));
      void dispatch(fetchConversationSettings({ marinaId }));
    }
  }, [dispatch, open, marinaId]);

  if (!marinaId) return null;

  return (
    <AdminSidePanel open={open} onOpenChange={onOpenChange} title={t("admin.conv.manage.title")} description={t("admin.conv.manage.subtitle")} width="wide">
      <Tabs defaultValue="templates">
        <TabsList className="mb-4 grid w-full grid-cols-3">
          <TabsTrigger value="templates">
            <LayoutTemplate className="mr-1.5 h-4 w-4" />
            {t("conversations.composer.templates")}
          </TabsTrigger>
          <TabsTrigger value="automations">
            <Zap className="mr-1.5 h-4 w-4" />
            {t("admin.conv.manage.automations")}
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings2 className="mr-1.5 h-4 w-4" />
            {t("admin.conv.manage.settings")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="space-y-3">
          {editTpl ? (
            <TemplateForm marinaId={marinaId} template={editTpl === "new" ? null : editTpl} onDone={() => setEditTpl(null)} />
          ) : (
            <Button onClick={() => setEditTpl("new")} className="w-full">
              <Plus className="mr-1.5 h-4 w-4" /> {t("admin.conv.manage.newTemplate")}
            </Button>
          )}
          {!templates.length && !editTpl && (
            <AdminEmptyState icon={<LayoutTemplate className="h-5 w-5" />} title={t("admin.conv.manage.noTemplates")} description={t("admin.conv.manage.noTemplatesHint")} />
          )}
          {templates.map((tpl) => (
            <div key={tpl.id} className="group rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold">{tpl.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t(`admin.conv.categories.${tpl.category}`, { defaultValue: tpl.category })} · {t("admin.conv.manage.used", { count: tpl.usageCount })}
                    {tpl.bodyEs ? " · EN/ES" : " · EN"}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button size="icon" variant="ghost" onClick={() => setEditTpl(tpl)} aria-label="edit">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => void dispatch(deleteConversationTemplate({ id: tpl.id }))}
                    aria-label={t("common.delete")}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
              <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">{tpl.bodyEn}</p>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="automations" className="space-y-3">
          {editAuto ? (
            <AutomationForm
              marinaId={marinaId}
              automation={editAuto === "new" ? null : editAuto}
              templates={templates}
              onDone={() => setEditAuto(null)}
            />
          ) : (
            <Button onClick={() => setEditAuto("new")} className="w-full" disabled={!templates.length}>
              <Plus className="mr-1.5 h-4 w-4" /> {t("admin.conv.manage.newAutomation")}
            </Button>
          )}
          {!automations.length && !editAuto && (
            <AdminEmptyState icon={<Bot className="h-5 w-5" />} title={t("admin.conv.manage.noAutomations")} description={t("admin.conv.manage.noAutomationsHint")} />
          )}
          {automations.map((a) => (
            <div key={a.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Zap className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{a.name}</p>
                <p className="text-xs text-muted-foreground">
                  {t(`admin.conv.triggerSummary.${a.triggerType}`, { count: a.offsetDays, hour: `${String(a.sendHour).padStart(2, "0")}:00` })} ·{" "}
                  {a.templateName}
                </p>
              </div>
              <Switch
                checked={a.isActive}
                onCheckedChange={(v) => void dispatch(saveConversationAutomation({ id: a.id, marinaId, isActive: v }))}
              />
              <Button size="icon" variant="ghost" onClick={() => setEditAuto(a)} aria-label="edit">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => void dispatch(deleteConversationAutomation({ id: a.id }))} aria-label={t("common.delete")}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="settings">
          <SettingsForm marinaId={marinaId} />
        </TabsContent>
      </Tabs>
    </AdminSidePanel>
  );
}
