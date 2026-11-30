import { useEffect, useMemo, useRef, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { AnimatePresence, motion } from "framer-motion";
import {
  Braces,
  CalendarClock,
  FileText,
  Loader2,
  Lock,
  MessageSquareText,
  Paperclip,
  SendHorizontal,
  ShieldAlert,
  Sparkles,
  X,
  LayoutTemplate,
} from "lucide-react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { uploadConversationFiles } from "@/store/slices/conversationsSlice";
import {
  CONVERSATION_ATTACHMENTS_MAX,
  CONVERSATION_BODY_MAX,
  CONVERSATION_VARIABLES,
  insertVariable,
  isImageMime,
  pickTemplateBody,
  renderConversationTemplate,
  variableQueryAt,
  type ConversationAttachment,
  type ConversationTemplate,
  type ConversationVariable,
  type ConversationVariableValues,
} from "@shared/conversations";

export interface ComposerSubmit {
  body: string;
  attachments: Omit<ConversationAttachment, "id">[];
  kind: "text" | "note";
  templateId: number | null;
}

interface ConversationComposerProps {
  /** Unique per thread; drafts are kept per key. */
  draftKey: string;
  uploadKey: string;
  onSubmit: (value: ComposerSubmit) => void;
  onTyping?: (note: boolean) => void;
  /** Host only: enables {{variables}}, templates, notes, scheduling and cards. */
  variables?: ConversationVariableValues | null;
  templates?: ConversationTemplate[];
  templateLocale?: string | null;
  allowNotes?: boolean;
  onSchedule?: (body: string) => void;
  onOpenCards?: () => void;
  disabled?: boolean;
  placeholder?: string;
}

const schema = Yup.object({ body: Yup.string().max(CONVERSATION_BODY_MAX) });
const drafts = new Map<string, string>();

export default function ConversationComposer({
  draftKey,
  uploadKey,
  onSubmit,
  onTyping,
  variables,
  templates,
  templateLocale,
  allowNotes,
  onSchedule,
  onOpenCards,
  disabled,
  placeholder,
}: ConversationComposerProps) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const uploading = useAppSelector((s) => s.conversations.uploading);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const lastTyping = useRef(0);
  const [attachments, setAttachments] = useState<Omit<ConversationAttachment, "id">[]>([]);
  const [isNote, setIsNote] = useState(false);
  const [templateId, setTemplateId] = useState<number | null>(null);
  const [caret, setCaret] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);
  const [showNotice, setShowNotice] = useState(false);
  const hostTools = !!variables;

  const formik = useFormik({
    initialValues: { body: drafts.get(draftKey) || "" },
    validationSchema: schema,
    enableReinitialize: true,
    onSubmit: (values, helpers) => {
      const body = values.body.trim();
      if (!body && !attachments.length) return;
      onSubmit({ body, attachments, kind: isNote ? "note" : "text", templateId });
      drafts.delete(draftKey);
      helpers.resetForm({ values: { body: "" } });
      setAttachments([]);
      setTemplateId(null);
      requestAnimationFrame(() => textareaRef.current?.focus());
    },
  });
  const body = formik.values.body;

  useEffect(() => {
    drafts.set(draftKey, body);
  }, [draftKey, body]);

  // Auto-grow
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [body]);

  const render = useMemo(
    () => (hostTools ? renderConversationTemplate(body, variables || {}) : null),
    [body, hostTools, variables],
  );
  const hasVariables = hostTools && /\{\{/.test(body);
  const blocked = !!render?.unknown.length;

  const varQuery = hostTools ? variableQueryAt(body, caret) : null;
  const suggestions = useMemo(
    () =>
      varQuery
        ? CONVERSATION_VARIABLES.filter(
            (v) => v.includes(varQuery.query) || t(`conversations.variables.${v}`).toLowerCase().includes(varQuery.query),
          )
        : [],
    [varQuery, t],
  );
  useEffect(() => setActiveIdx(0), [varQuery?.query]);

  const setBody = (text: string, nextCaret?: number) => {
    void formik.setFieldValue("body", text.slice(0, CONVERSATION_BODY_MAX));
    if (nextCaret != null) {
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
        setCaret(nextCaret);
      });
    }
  };

  const pickVariable = (name: ConversationVariable) => {
    const el = textareaRef.current;
    const pos = el ? el.selectionStart : body.length;
    const next = insertVariable(body, pos, name);
    setBody(next.text, next.caret);
  };

  const pickTemplate = (tpl: ConversationTemplate) => {
    setBody(pickTemplateBody(tpl, templateLocale), pickTemplateBody(tpl, templateLocale).length);
    setTemplateId(tpl.id);
  };

  const typing = () => {
    if (!onTyping) return;
    const now = Date.now();
    if (now - lastTyping.current > 3000) {
      lastTyping.current = now;
      onTyping(isNote);
    }
  };

  const onFiles = async (list: FileList | null) => {
    const files = Array.from(list || []);
    if (!files.length) return;
    if (attachments.length + files.length > CONVERSATION_ATTACHMENTS_MAX) {
      toast.error(t("conversations.composer.tooMany", { max: CONVERSATION_ATTACHMENTS_MAX }));
      return;
    }
    const result = await dispatch(uploadConversationFiles({ files, entityKey: uploadKey }));
    if (uploadConversationFiles.fulfilled.match(result)) {
      setAttachments((prev) => [...prev, ...result.payload]);
    } else {
      const code = String(result.payload || "");
      const [kind, name] = code.split(":");
      if (kind === "too_big") toast.error(t("conversations.composer.tooBig", { name }));
      else if (kind === "type") toast.error(t("conversations.composer.badType", { name }));
      else toast.error(t("conversations.composer.uploadFailed"));
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (suggestions.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + suggestions.length) % suggestions.length);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        pickVariable(suggestions[activeIdx]);
        return;
      }
      if (e.key === "Escape") {
        setCaret(-1);
        return;
      }
    }
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
      e.preventDefault();
      if (!blocked) formik.handleSubmit();
    }
  };

  const canSend = !disabled && !uploading && !blocked && (!!body.trim() || attachments.length > 0);

  return (
    <div
      className={cn(
        "border-t bg-background/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur sm:px-4",
        isNote ? "border-primary/40" : "border-border",
      )}
    >
      {allowNotes && (
        <div className="mb-2 flex items-center gap-1 rounded-full bg-muted p-1 text-xs font-medium sm:w-fit">
          {[false, true].map((note) => (
            <button
              key={String(note)}
              type="button"
              onClick={() => setIsNote(note)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 transition sm:flex-none",
                isNote === note ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {note ? <Lock className="h-3.5 w-3.5" /> : <MessageSquareText className="h-3.5 w-3.5" />}
              {note ? t("conversations.composer.note") : t("conversations.composer.reply")}
            </button>
          ))}
        </div>
      )}

      <AnimatePresence>
        {showNotice && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-2 flex items-start gap-2 overflow-hidden rounded-xl bg-accent/10 px-3 py-2 text-xs text-foreground"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span className="flex-1">{t("conversations.composer.idNotice")}</span>
            <button type="button" onClick={() => setShowNotice(false)} aria-label="close">
              <X className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {(attachments.length > 0 || uploading) && (
        <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
          {attachments.map((a, i) => (
            <div key={a.url} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
              {isImageMime(a.mimeType) ? (
                <img src={a.url} alt={a.fileName} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1 p-1 text-[10px] text-muted-foreground">
                  <FileText className="h-5 w-5 text-destructive" />
                  <span className="w-full truncate text-center">{a.fileName}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setAttachments((prev) => prev.filter((_, j) => j !== i))}
                className="absolute right-0.5 top-0.5 rounded-full bg-foreground/70 p-0.5 text-background"
                aria-label="remove"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          {uploading && (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-border">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          )}
        </div>
      )}

      {hasVariables && render && (
        <div className="mb-2 rounded-xl border border-border/70 bg-secondary/50 px-3 py-2 text-xs">
          <p className="mb-0.5 flex items-center gap-1 font-semibold text-muted-foreground">
            <Sparkles className="h-3 w-3" /> {t("conversations.composer.preview")}
          </p>
          <p className="line-clamp-4 whitespace-pre-wrap text-foreground">{render.text}</p>
          {blocked && (
            <p className="mt-1 font-medium text-destructive">
              {t("conversations.composer.unknownVariables", { list: render.unknown.map((u) => `{{${u}}}`).join(", ") })}
            </p>
          )}
          {!blocked && render.missing.length > 0 && (
            <p className="mt-1 text-muted-foreground">
              {t("conversations.composer.missingVariables", {
                list: render.missing.map((m) => t(`conversations.variables.${m}`)).join(", "),
              })}
            </p>
          )}
        </div>
      )}

      <form onSubmit={formik.handleSubmit} className="relative flex items-end gap-1.5">
        <AnimatePresence>
          {suggestions.length > 0 && (
            <motion.ul
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="absolute bottom-full left-0 z-20 mb-2 max-h-60 w-72 overflow-y-auto rounded-2xl border border-border bg-popover p-1 shadow-xl"
              role="listbox"
            >
              {suggestions.map((v, i) => (
                <li key={v}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      pickVariable(v);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm",
                      i === activeIdx ? "bg-primary/10 text-foreground" : "hover:bg-muted",
                    )}
                  >
                    <span>
                      <span className="block font-medium">{t(`conversations.variables.${v}`)}</span>
                      <code className="text-[11px] text-muted-foreground">{`{{${v}}}`}</code>
                    </span>
                    <span className="max-w-[7rem] truncate text-xs text-muted-foreground">{variables?.[v] || "—"}</span>
                  </button>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>

        <div className="flex shrink-0 items-center">
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(e) => void onFiles(e.target.files)}
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => {
                  setShowNotice(true);
                  fileRef.current?.click();
                }}
                className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
                aria-label={t("conversations.composer.attach")}
              >
                <Paperclip className="h-5 w-5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>{t("conversations.composer.attach")}</TooltipContent>
          </Tooltip>
          {hostTools && (
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  aria-label={t("conversations.composer.templates")}
                >
                  <LayoutTemplate className="h-5 w-5" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-80 p-1">
                <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("conversations.composer.templates")}
                </p>
                <div className="max-h-72 overflow-y-auto">
                  {(templates || []).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => pickTemplate(tpl)}
                      className="block w-full rounded-xl px-3 py-2 text-left hover:bg-muted"
                    >
                      <span className="block text-sm font-medium">{tpl.name}</span>
                      <span className="line-clamp-2 text-xs text-muted-foreground">{pickTemplateBody(tpl, templateLocale)}</span>
                    </button>
                  ))}
                  {!templates?.length && <p className="px-3 py-4 text-center text-xs text-muted-foreground">—</p>}
                </div>
                <div className="border-t border-border p-1">
                  <p className="px-2 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("conversations.composer.variables")}
                  </p>
                  <div className="flex flex-wrap gap-1 p-1">
                    {CONVERSATION_VARIABLES.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => pickVariable(v)}
                        className="rounded-full bg-muted px-2 py-1 text-[11px] font-medium hover:bg-primary/10"
                      >
                        {t(`conversations.variables.${v}`)}
                      </button>
                    ))}
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          )}
          {onOpenCards && !isNote && (
            <button
              type="button"
              onClick={onOpenCards}
              className="hidden h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground sm:flex"
              aria-label={t("conversations.composer.cards")}
            >
              <Braces className="h-5 w-5" />
            </button>
          )}
        </div>

        <textarea
          ref={textareaRef}
          name="body"
          rows={1}
          value={body}
          disabled={disabled}
          onChange={(e) => {
            formik.handleChange(e);
            setCaret(e.target.selectionStart);
            typing();
          }}
          onSelect={(e) => setCaret((e.target as HTMLTextAreaElement).selectionStart)}
          onKeyDown={onKeyDown}
          placeholder={
            placeholder || (isNote ? t("conversations.composer.notePlaceholder") : t("conversations.composer.placeholder"))
          }
          className={cn(
            "max-h-[200px] min-h-[44px] flex-1 resize-none rounded-3xl border px-4 py-2.5 text-[15px] leading-relaxed outline-none transition placeholder:text-muted-foreground focus:ring-2",
            isNote
              ? "border-primary/40 bg-accent/10 focus:ring-primary/30"
              : "border-input bg-card focus:border-primary/50 focus:ring-ring/30",
          )}
        />

        {onSchedule && !isNote && (
          <button
            type="button"
            disabled={!body.trim() || blocked}
            onClick={() => onSchedule(body.trim())}
            className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-40 sm:flex"
            aria-label={t("conversations.composer.schedule")}
          >
            <CalendarClock className="h-5 w-5" />
          </button>
        )}
        <motion.button
          type="submit"
          whileTap={{ scale: 0.9 }}
          disabled={!canSend}
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-md transition disabled:opacity-40",
            isNote ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground",
          )}
          aria-label={t("conversations.composer.send")}
        >
          {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <SendHorizontal className="h-5 w-5" />}
        </motion.button>
      </form>
      <p className="mt-1 hidden px-14 text-[11px] text-muted-foreground sm:block">
        {t("conversations.composer.shortcuts")}
        {hostTools && (
          <>
            {" · "}
            <code>{"{{"}</code> {t("conversations.composer.forVariables")}
          </>
        )}
      </p>
    </div>
  );
}
