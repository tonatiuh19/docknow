import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "sonner";
import {
  Check,
  Heart,
  Link2,
  Loader2,
  Megaphone,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import AdminErrorMessage from "@/components/admin/AdminErrorMessage";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminSidePanel from "@/components/admin/AdminSidePanel";
import MarketingPostsCalendar, {
  type MarketingCalendarViewMode,
} from "@/components/admin/MarketingPostsCalendar";
import MetaHelmet from "@/components/MetaHelmet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAppLocale } from "@/i18n/useAppLocale";
import { dateFnsLocaleFor } from "@/i18n/format";
import { uploadCdnImages } from "@/lib/cdnUpload";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectSelectedPortalMarina } from "@/store/slices/hostPortalSlice";
import {
  approveMarketingPost,
  cancelMarketingPost,
  clearSelectedMarketingPost,
  connectMarketingNetworkManual,
  createMarketingPost,
  disconnectMarketingConnection,
  fetchMarketingConnections,
  fetchMarketingNetworks,
  fetchMarketingPost,
  fetchMarketingPosts,
  publishMarketingPost,
  refreshMarketingPostMetrics,
  rejectMarketingPost,
  setMarketingStatusFilter,
  setSelectedMarketingPost,
  submitMarketingPost,
  updateMarketingPost,
} from "@/store/slices/adminMarketingSlice";
import {
  buildMarketingCalendarEvents,
  canHostPublishDirectly,
  marketingPostCalendarDay,
  type MarketingMediaType,
  type MarketingNetworkId,
  type MarketingPost,
  type MarketingPostStatus,
  validateMarketingCaption,
} from "@shared/marketing";

type MediaDraft = {
  mediaType: MarketingMediaType;
  cdnUrl: string;
  fileName?: string | null;
};

type ComposerValues = {
  caption: string;
  linkUrl: string;
  networkIds: MarketingNetworkId[];
  scheduledAt: string;
};

export default function AdminMarketing() {
  const { t, appLocale, formatAdminDateTime } = useAppLocale();
  const dateFnsLocale = dateFnsLocaleFor(appLocale);
  const dispatch = useAppDispatch();
  const selectedMarina = useAppSelector(selectSelectedPortalMarina);
  const marinaId = selectedMarina?.id ?? null;
  const hostRole = selectedMarina?.host_role ?? "staff";
  const canPublish = canHostPublishDirectly(hostRole);

  const {
    networks,
    connections,
    posts,
    selectedPost,
    networksLoading,
    connectionsLoading,
    postsLoading,
    postLoading,
    saving,
    connecting,
    actionLoading,
    error,
    statusFilter,
  } = useAppSelector((s) => s.adminMarketing);

  const [viewMode, setViewMode] = useState<MarketingCalendarViewMode>("month");
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingPostId, setEditingPostId] = useState<number | null>(null);
  const [mediaDrafts, setMediaDrafts] = useState<MediaDraft[]>([]);
  const [mediaUrlInput, setMediaUrlInput] = useState("");
  const [mediaTypeInput, setMediaTypeInput] = useState<MarketingMediaType>("image");
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [connectNetwork, setConnectNetwork] = useState<MarketingNetworkId | null>(
    null,
  );
  const [rejectNote, setRejectNote] = useState("");
  const [approveScheduleAt, setApproveScheduleAt] = useState("");

  const connectFormik = useFormik({
    initialValues: {
      externalAccountId: "",
      externalAccountName: "",
      accessToken: "",
    },
    validationSchema: Yup.object({
      externalAccountId: Yup.string().required(
        t("admin.marketing.validation.accountIdRequired"),
      ),
      accessToken: Yup.string().required(
        t("admin.marketing.validation.accessTokenRequired"),
      ),
      externalAccountName: Yup.string(),
    }),
    onSubmit: async (values, helpers) => {
      if (!marinaId || !connectNetwork) return;
      const result = await dispatch(
        connectMarketingNetworkManual({
          marinaId,
          network: connectNetwork,
          externalAccountId: values.externalAccountId.trim(),
          externalAccountName: values.externalAccountName.trim() || undefined,
          accessToken: values.accessToken.trim(),
        }),
      );
      if (connectMarketingNetworkManual.fulfilled.match(result)) {
        toast.success(t("admin.marketing.toast.connected"));
        setConnectNetwork(null);
        helpers.resetForm();
      }
    },
  });

  const composerSchema = useMemo(
    () =>
      Yup.object({
        caption: Yup.string()
          .trim()
          .required(t("admin.marketing.validation.captionRequired")),
        linkUrl: Yup.string()
          .transform((v) => (typeof v === "string" && v.trim() === "" ? undefined : v))
          .url()
          .optional(),
        networkIds: Yup.array()
          .of(Yup.string())
          .min(1, t("admin.marketing.validation.networksRequired")),
        scheduledAt: Yup.string(),
      }),
    [t],
  );

  const composer = useFormik<ComposerValues>({
    initialValues: {
      caption: "",
      linkUrl: "",
      networkIds: [],
      scheduledAt: "",
    },
    validationSchema: composerSchema,
    enableReinitialize: false,
    onSubmit: async () => undefined,
  });

  useEffect(() => {
    dispatch(fetchMarketingNetworks());
  }, [dispatch]);

  useEffect(() => {
    if (!marinaId) return;
    dispatch(fetchMarketingConnections(marinaId));
    dispatch(
      fetchMarketingPosts({
        marinaId,
        status: statusFilter === "all" ? "" : statusFilter,
      }),
    );
  }, [dispatch, marinaId, statusFilter]);

  const connectionByNetwork = useMemo(() => {
    const map = new Map<string, (typeof connections)[0]>();
    for (const c of connections) {
      if (!map.has(c.network) || c.status === "active") {
        map.set(c.network, c);
      }
    }
    return map;
  }, [connections]);

  const calendarEvents = useMemo(
    () => buildMarketingCalendarEvents(posts),
    [posts],
  );

  const eventsByDay = useMemo(() => {
    const map = new Map<string, typeof calendarEvents>();
    for (const post of posts) {
      const day = marketingPostCalendarDay(post);
      if (!day) continue;
      const event = calendarEvents.find((e) => e.postId === post.id);
      if (!event) continue;
      const list = map.get(day) || [];
      list.push(event);
      map.set(day, list);
    }
    return map;
  }, [posts, calendarEvents]);

  const visibleDays = useMemo(() => {
    if (viewMode === "day") return [startOfDay(cursorDate)];
    if (viewMode === "week") {
      const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
      return Array.from({ length: 7 }, (_, i) => addDays(start, i));
    }
    const monthStart = startOfMonth(cursorDate);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const gridEnd = endOfWeek(endOfMonth(cursorDate), { weekStartsOn: 1 });
    const days: Date[] = [];
    let current = gridStart;
    while (current <= gridEnd) {
      days.push(current);
      current = addDays(current, 1);
    }
    return days;
  }, [viewMode, cursorDate]);

  const periodLabel = useMemo(() => {
    if (viewMode === "day") {
      return format(cursorDate, "EEEE, MMMM d, yyyy", { locale: dateFnsLocale });
    }
    if (viewMode === "week") {
      const start = startOfWeek(cursorDate, { weekStartsOn: 1 });
      const end = addDays(start, 6);
      return `${format(start, "MMM d", { locale: dateFnsLocale })} – ${format(end, "MMM d, yyyy", { locale: dateFnsLocale })}`;
    }
    return format(cursorDate, "MMMM yyyy", { locale: dateFnsLocale });
  }, [viewMode, cursorDate, dateFnsLocale]);

  const loadPostIntoComposer = (post: MarketingPost) => {
    setEditingPostId(post.id);
    void composer.setValues({
      caption: post.caption || "",
      linkUrl: post.link_url || "",
      networkIds: post.networks.map((n) => n.network),
      scheduledAt: post.scheduled_at
        ? format(new Date(post.scheduled_at), "yyyy-MM-dd'T'HH:mm")
        : "",
    });
    setMediaDrafts(
      post.media.map((m) => ({
        mediaType: m.media_type,
        cdnUrl: m.cdn_url,
        fileName: m.file_name,
      })),
    );
  };

  const resetComposer = () => {
    setEditingPostId(null);
    void composer.resetForm();
    setMediaDrafts([]);
    setMediaUrlInput("");
    setMediaTypeInput("image");
  };

  const buildUpsertBody = () => {
    const captionError = validateMarketingCaption(
      composer.values.caption,
      composer.values.networkIds,
    );
    if (captionError) {
      toast.error(captionError);
      return null;
    }
    if (!composer.values.networkIds.length) {
      toast.error(t("admin.marketing.validation.networksRequired"));
      return null;
    }
    return {
      caption: composer.values.caption.trim(),
      linkUrl: composer.values.linkUrl.trim() || null,
      networkIds: composer.values.networkIds,
      media: mediaDrafts.map((m, index) => ({
        mediaType: m.mediaType,
        cdnUrl: m.cdnUrl,
        fileName: m.fileName || null,
        sortOrder: index,
      })),
      scheduledAt: composer.values.scheduledAt
        ? new Date(composer.values.scheduledAt).toISOString()
        : null,
    };
  };

  const handleSaveDraft = async () => {
    if (!marinaId) return;
    const body = buildUpsertBody();
    if (!body) return;
    if (editingPostId) {
      const result = await dispatch(
        updateMarketingPost({ postId: editingPostId, ...body }),
      );
      if (updateMarketingPost.fulfilled.match(result)) {
        toast.success(t("admin.marketing.toast.draftSaved"));
      }
      return;
    }
    const result = await dispatch(
      createMarketingPost({ marinaId, ...body }),
    );
    if (createMarketingPost.fulfilled.match(result)) {
      toast.success(t("admin.marketing.toast.draftSaved"));
      setEditingPostId(result.payload.id);
    }
  };

  const handleSubmitApproval = async () => {
    if (!marinaId) return;
    let postId = editingPostId;
    if (!postId) {
      const body = buildUpsertBody();
      if (!body) return;
      const created = await dispatch(
        createMarketingPost({ marinaId, ...body }),
      );
      if (!createMarketingPost.fulfilled.match(created)) return;
      postId = created.payload.id;
      setEditingPostId(postId);
    } else {
      const body = buildUpsertBody();
      if (!body) return;
      const updated = await dispatch(
        updateMarketingPost({ postId, ...body }),
      );
      if (!updateMarketingPost.fulfilled.match(updated)) return;
    }
    const result = await dispatch(submitMarketingPost(postId));
    if (submitMarketingPost.fulfilled.match(result)) {
      toast.success(t("admin.marketing.toast.submitted"));
    }
  };

  const handleManagerPublishNow = async () => {
    if (!marinaId || !canPublish) return;
    let postId = editingPostId;
    if (!postId) {
      const body = buildUpsertBody();
      if (!body) return;
      const created = await dispatch(
        createMarketingPost({ marinaId, ...body }),
      );
      if (!createMarketingPost.fulfilled.match(created)) return;
      postId = created.payload.id;
      setEditingPostId(postId);
    } else {
      const body = buildUpsertBody();
      if (!body) return;
      const updated = await dispatch(
        updateMarketingPost({ postId, ...body }),
      );
      if (!updateMarketingPost.fulfilled.match(updated)) return;
    }
    const result = await dispatch(publishMarketingPost(postId));
    if (publishMarketingPost.fulfilled.match(result)) {
      toast.success(t("admin.marketing.toast.published"));
      resetComposer();
    }
  };

  const handleManagerScheduleApprove = async () => {
    if (!marinaId || !canPublish) return;
    const scheduledAt = composer.values.scheduledAt;
    if (!scheduledAt) {
      toast.error(t("admin.marketing.validation.scheduleRequired"));
      return;
    }
    let postId = editingPostId;
    if (!postId) {
      const body = buildUpsertBody();
      if (!body) return;
      const created = await dispatch(
        createMarketingPost({ marinaId, ...body }),
      );
      if (!createMarketingPost.fulfilled.match(created)) return;
      postId = created.payload.id;
      setEditingPostId(postId);
    } else {
      const body = buildUpsertBody();
      if (!body) return;
      await dispatch(updateMarketingPost({ postId, ...body }));
    }
    const result = await dispatch(
      approveMarketingPost({
        postId,
        scheduledAt: new Date(scheduledAt).toISOString(),
        publishNow: false,
      }),
    );
    if (approveMarketingPost.fulfilled.match(result)) {
      toast.success(t("admin.marketing.toast.approved"));
      resetComposer();
    }
  };

  const openPostDetail = async (postId: number) => {
    setPanelOpen(true);
    setRejectNote("");
    setApproveScheduleAt("");
    await dispatch(fetchMarketingPost(postId));
  };

  const addMediaFromUrl = () => {
    const url = mediaUrlInput.trim();
    if (!url) {
      toast.error(t("admin.marketing.validation.mediaUrlRequired"));
      return;
    }
    setMediaDrafts((prev) => [
      ...prev,
      { mediaType: mediaTypeInput, cdnUrl: url },
    ]);
    setMediaUrlInput("");
  };

  const handleUploadImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !marinaId) return;
    setUploadingMedia(true);
    try {
      const { mainImage } = await uploadCdnImages({
        entityId: `marketing-${marinaId}`,
        mainImage: file,
      });
      if (mainImage?.url) {
        setMediaDrafts((prev) => [
          ...prev,
          {
            mediaType: "image",
            cdnUrl: mainImage.url,
            fileName: mainImage.original_name || mainImage.filename,
          },
        ]);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "CDN upload failed",
      );
    } finally {
      setUploadingMedia(false);
    }
  };

  const filteredPosts = useMemo(() => {
    if (statusFilter === "all") return posts;
    return posts.filter((p) => p.status === statusFilter);
  }, [posts, statusFilter]);

  return (
    <AdminLayout>
      <MetaHelmet
        title={`${t("admin.marketing.title")} | DockNow`}
        description={t("admin.marketing.description")}
      />
      <AdminPageHeader
        icon={Megaphone}
        title={t("admin.marketing.title")}
        description={t("admin.marketing.description")}
      />

      <AdminErrorMessage error={error} className="mb-4" />

      {!marinaId ? (
        <p className="text-sm text-muted-foreground">
          {t("admin.marketing.marinaRequired")}
        </p>
      ) : (
        <div className="space-y-6">
          <AdminSectionCard
            title={t("admin.marketing.networks.title")}
            description={t("admin.marketing.networks.description")}
          >
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {(networksLoading ? [] : networks).map((net) => {
                const conn = connectionByNetwork.get(net.id);
                const isReady = net.availability === "ready";
                const isComingSoon = net.availability === "coming_soon";
                const needsConfig = net.availability === "needs_config";

                return (
                  <div
                    key={net.id}
                    className="rounded-xl border border-border bg-card p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-foreground">
                          {t(net.labelKey)}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t(net.descriptionKey)}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn(
                          "shrink-0",
                          isReady && "border-primary/30 text-primary",
                          isComingSoon && "border-border text-muted-foreground",
                          needsConfig && "border-accent/30 text-accent",
                        )}
                      >
                        {isReady
                          ? t("admin.marketing.networks.ready")
                          : isComingSoon
                            ? t("admin.marketing.networks.comingSoon")
                            : t("admin.marketing.networks.needsConfig")}
                      </Badge>
                    </div>

                    {conn ? (
                      <div className="mt-3 space-y-2">
                        <p className="text-sm text-foreground">
                          {t("admin.marketing.networks.connectedAs", {
                            name:
                              conn.external_account_name ||
                              conn.external_account_id,
                          })}
                        </p>
                        <Badge variant="secondary" className="capitalize">
                          {conn.status === "active"
                            ? t("admin.marketing.networks.statusActive")
                            : conn.status === "expired"
                              ? t("admin.marketing.networks.statusExpired")
                              : conn.status === "revoked"
                                ? t("admin.marketing.networks.statusRevoked")
                                : t("admin.marketing.networks.statusError")}
                        </Badge>
                        {canPublish && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={connecting}
                            onClick={async () => {
                              const result = await dispatch(
                                disconnectMarketingConnection(conn.id),
                              );
                              if (
                                disconnectMarketingConnection.fulfilled.match(
                                  result,
                                )
                              ) {
                                toast.success(
                                  t("admin.marketing.toast.disconnected"),
                                );
                              }
                            }}
                          >
                            {t("admin.marketing.networks.disconnect")}
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="mt-3">
                        {canPublish && isReady ? (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              setConnectNetwork(net.id);
                              void connectFormik.resetForm();
                            }}
                          >
                            <Plus className="mr-1.5 h-3.5 w-3.5" />
                            {t("admin.marketing.networks.connect")}
                          </Button>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            {isComingSoon
                              ? t("admin.marketing.networks.comingSoon")
                              : needsConfig
                                ? t("admin.marketing.networks.needsConfig")
                                : t("admin.marketing.networks.accountId")}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {(networksLoading || connectionsLoading) && (
                <div className="col-span-full flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t("common.loading")}
                </div>
              )}
            </div>
          </AdminSectionCard>

          <AdminSectionCard
            title={t("admin.marketing.composer.title")}
            description={t("admin.marketing.composer.description")}
            toolbar={
              editingPostId ? (
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    {t("admin.marketing.composer.editingPost", {
                      id: editingPostId,
                    })}
                  </Badge>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={resetComposer}
                  >
                    {t("admin.marketing.composer.newPost")}
                  </Button>
                </div>
              ) : null
            }
          >
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="caption">
                  {t("admin.marketing.composer.caption")}
                </Label>
                <Textarea
                  id="caption"
                  rows={4}
                  placeholder={t("admin.marketing.composer.captionPlaceholder")}
                  value={composer.values.caption}
                  onChange={composer.handleChange}
                  onBlur={composer.handleBlur}
                  name="caption"
                />
                {composer.touched.caption && composer.errors.caption && (
                  <p className="text-xs text-destructive">
                    {composer.errors.caption}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="linkUrl">
                  {t("admin.marketing.composer.linkUrl")}
                </Label>
                <Input
                  id="linkUrl"
                  name="linkUrl"
                  placeholder={t("admin.marketing.composer.linkPlaceholder")}
                  value={composer.values.linkUrl}
                  onChange={composer.handleChange}
                  onBlur={composer.handleBlur}
                />
              </div>

              <div className="space-y-2">
                <Label>{t("admin.marketing.composer.networks")}</Label>
                <div className="flex flex-wrap gap-3">
                  {networks.map((net) => {
                    const checked = composer.values.networkIds.includes(net.id);
                    const disabled = net.availability !== "ready";
                    return (
                      <label
                        key={net.id}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm",
                          disabled && "opacity-50",
                        )}
                      >
                        <Checkbox
                          checked={checked}
                          disabled={disabled}
                          onCheckedChange={(next) => {
                            const ids = new Set(composer.values.networkIds);
                            if (next) ids.add(net.id);
                            else ids.delete(net.id);
                            void composer.setFieldValue(
                              "networkIds",
                              Array.from(ids),
                            );
                          }}
                        />
                        {t(net.labelKey)}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <Label>{t("admin.marketing.composer.media")}</Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Select
                    value={mediaTypeInput}
                    onValueChange={(v) =>
                      setMediaTypeInput(v as MarketingMediaType)
                    }
                  >
                    <SelectTrigger className="sm:w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="image">
                        {t("admin.marketing.composer.mediaImage")}
                      </SelectItem>
                      <SelectItem value="video">
                        {t("admin.marketing.composer.mediaVideo")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    className="flex-1"
                    placeholder={t(
                      "admin.marketing.composer.mediaUrlPlaceholder",
                    )}
                    value={mediaUrlInput}
                    onChange={(e) => setMediaUrlInput(e.target.value)}
                  />
                  <Button type="button" variant="outline" onClick={addMediaFromUrl}>
                    {t("admin.marketing.composer.addMedia")}
                  </Button>
                  <label className="inline-flex cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={handleUploadImage}
                      disabled={uploadingMedia}
                    />
                    <span className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-secondary px-4 text-sm font-medium text-secondary-foreground hover:bg-secondary/80">
                      {uploadingMedia ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      {uploadingMedia
                        ? t("admin.marketing.composer.uploading")
                        : t("admin.marketing.composer.uploadImage")}
                    </span>
                  </label>
                </div>
                {mediaDrafts.length > 0 && (
                  <ul className="space-y-2">
                    {mediaDrafts.map((m, index) => (
                      <li
                        key={`${m.cdnUrl}-${index}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                      >
                        <span className="min-w-0 truncate">
                          <Badge variant="outline" className="mr-2 capitalize">
                            {m.mediaType}
                          </Badge>
                          {m.cdnUrl}
                        </span>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            setMediaDrafts((prev) =>
                              prev.filter((_, i) => i !== index),
                            )
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {canPublish && (
                <div className="space-y-2">
                  <Label htmlFor="scheduledAt">
                    {t("admin.marketing.composer.scheduledAt")}
                  </Label>
                  <Input
                    id="scheduledAt"
                    name="scheduledAt"
                    type="datetime-local"
                    value={composer.values.scheduledAt}
                    onChange={composer.handleChange}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("admin.marketing.composer.scheduledHint")}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving || actionLoading}
                  onClick={handleSaveDraft}
                >
                  {saving ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : null}
                  {editingPostId
                    ? t("admin.marketing.composer.updateDraft")
                    : t("admin.marketing.composer.saveDraft")}
                </Button>
                <Button
                  type="button"
                  disabled={saving || actionLoading}
                  onClick={handleSubmitApproval}
                >
                  {t("admin.marketing.composer.submitApproval")}
                </Button>
                {canPublish && (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={saving || actionLoading}
                      onClick={handleManagerScheduleApprove}
                    >
                      {t("admin.marketing.composer.scheduleApprove")}
                    </Button>
                    <Button
                      type="button"
                      disabled={saving || actionLoading}
                      onClick={handleManagerPublishNow}
                    >
                      <Check className="mr-1.5 h-4 w-4" />
                      {t("admin.marketing.composer.publishNow")}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </AdminSectionCard>

          <AdminSectionCard title={t("admin.marketing.calendar.title")}>
            <MarketingPostsCalendar
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              cursorDate={cursorDate}
              onCursorDateChange={setCursorDate}
              visibleDays={visibleDays}
              eventsByDay={eventsByDay}
              loading={postsLoading}
              onSelectPost={openPostDetail}
              onPrev={() => {
                if (viewMode === "day") setCursorDate(addDays(cursorDate, -1));
                if (viewMode === "week")
                  setCursorDate(subWeeks(cursorDate, 1));
                if (viewMode === "month")
                  setCursorDate(subMonths(cursorDate, 1));
              }}
              onNext={() => {
                if (viewMode === "day") setCursorDate(addDays(cursorDate, 1));
                if (viewMode === "week")
                  setCursorDate(addWeeks(cursorDate, 1));
                if (viewMode === "month")
                  setCursorDate(addMonths(cursorDate, 1));
              }}
              periodLabel={periodLabel}
            />
          </AdminSectionCard>

          <AdminSectionCard
            title={t("admin.marketing.list.title")}
            toolbar={
              <Select
                value={statusFilter}
                onValueChange={(v) =>
                  dispatch(
                    setMarketingStatusFilter(
                      v as MarketingPostStatus | "all",
                    ),
                  )
                }
              >
                <SelectTrigger className="w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {t("admin.marketing.list.filterAll")}
                  </SelectItem>
                  {(
                    [
                      "draft",
                      "pending_approval",
                      "scheduled",
                      "publishing",
                      "published",
                      "failed",
                      "cancelled",
                    ] as MarketingPostStatus[]
                  ).map((status) => (
                    <SelectItem key={status} value={status}>
                      {t(`admin.marketing.status.${status}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          >
            {filteredPosts.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("admin.marketing.list.empty")}
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border">
                {filteredPosts.map((post) => (
                  <li
                    key={post.id}
                    className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {post.caption.slice(0, 100) || `#${post.id}`}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="capitalize">
                          {t(`admin.marketing.status.${post.status}`)}
                        </Badge>
                        {post.networks.map((n) => (
                          <Badge
                            key={n.id}
                            variant="secondary"
                            className="capitalize"
                          >
                            {t(`admin.marketing.networks.${n.network}.short`)}
                          </Badge>
                        ))}
                        {post.total_engagement > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Heart className="h-3 w-3" />
                            {post.total_engagement}
                          </span>
                        )}
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openPostDetail(post.id)}
                    >
                      {t("admin.marketing.list.open")}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </AdminSectionCard>
        </div>
      )}

      <Dialog
        open={Boolean(connectNetwork)}
        onOpenChange={(open) => {
          if (!open) setConnectNetwork(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("admin.marketing.networks.connectDialog.title", {
                network: connectNetwork
                  ? t(`admin.marketing.networks.${connectNetwork}.label`)
                  : "",
              })}
            </DialogTitle>
            <DialogDescription>
              {t("admin.marketing.networks.connectDialog.description")}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={connectFormik.handleSubmit}
          >
            <div className="space-y-2">
              <Label htmlFor="externalAccountId">
                {t("admin.marketing.networks.connectDialog.accountId")}
              </Label>
              <Input
                id="externalAccountId"
                name="externalAccountId"
                value={connectFormik.values.externalAccountId}
                onChange={connectFormik.handleChange}
                onBlur={connectFormik.handleBlur}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="externalAccountName">
                {t("admin.marketing.networks.connectDialog.accountName")}
              </Label>
              <Input
                id="externalAccountName"
                name="externalAccountName"
                value={connectFormik.values.externalAccountName}
                onChange={connectFormik.handleChange}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="accessToken">
                {t("admin.marketing.networks.connectDialog.accessToken")}
              </Label>
              <Input
                id="accessToken"
                name="accessToken"
                type="password"
                value={connectFormik.values.accessToken}
                onChange={connectFormik.handleChange}
                onBlur={connectFormik.handleBlur}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConnectNetwork(null)}
              >
                {t("admin.marketing.networks.connectDialog.cancel")}
              </Button>
              <Button type="submit" disabled={connecting}>
                {connecting
                  ? t("admin.marketing.networks.connectDialog.saving")
                  : t("admin.marketing.networks.connectDialog.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AdminSidePanel
        open={panelOpen}
        onOpenChange={(open) => {
          setPanelOpen(open);
          if (!open) {
            dispatch(clearSelectedMarketingPost());
          }
        }}
        title={t("admin.marketing.detail.title")}
        description={
          selectedPost
            ? `#${selectedPost.id} · ${t(`admin.marketing.status.${selectedPost.status}`)}`
            : undefined
        }
        width="wide"
        footer={
          selectedPost ? (
            <div className="flex flex-wrap gap-2">
              {(selectedPost.status === "draft" ||
                selectedPost.status === "failed") && (
                <Button
                  type="button"
                  disabled={actionLoading}
                  onClick={async () => {
                    const result = await dispatch(
                      submitMarketingPost(selectedPost.id),
                    );
                    if (submitMarketingPost.fulfilled.match(result)) {
                      toast.success(t("admin.marketing.toast.submitted"));
                    }
                  }}
                >
                  {t("admin.marketing.detail.submit")}
                </Button>
              )}
              {canPublish &&
                (selectedPost.status === "pending_approval" ||
                  selectedPost.status === "draft") && (
                  <>
                    <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-end">
                      <div className="flex-1 space-y-1">
                        <Label htmlFor="approveScheduleAt">
                          {t("admin.marketing.detail.scheduleAt")}
                        </Label>
                        <Input
                          id="approveScheduleAt"
                          type="datetime-local"
                          value={approveScheduleAt}
                          onChange={(e) => setApproveScheduleAt(e.target.value)}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={actionLoading || !approveScheduleAt}
                        onClick={async () => {
                          const result = await dispatch(
                            approveMarketingPost({
                              postId: selectedPost.id,
                              scheduledAt: new Date(
                                approveScheduleAt,
                              ).toISOString(),
                              publishNow: false,
                            }),
                          );
                          if (approveMarketingPost.fulfilled.match(result)) {
                            toast.success(t("admin.marketing.toast.approved"));
                          }
                        }}
                      >
                        {t("admin.marketing.detail.approveSchedule")}
                      </Button>
                    </div>
                    <Button
                      type="button"
                      disabled={actionLoading}
                      onClick={async () => {
                        const result = await dispatch(
                          approveMarketingPost({
                            postId: selectedPost.id,
                            publishNow: true,
                          }),
                        );
                        if (approveMarketingPost.fulfilled.match(result)) {
                          toast.success(t("admin.marketing.toast.published"));
                        }
                      }}
                    >
                      {t("admin.marketing.detail.approvePublish")}
                    </Button>
                  </>
                )}
              {canPublish &&
                ["draft", "pending_approval", "scheduled", "failed"].includes(
                  selectedPost.status,
                ) && (
                  <Button
                    type="button"
                    disabled={actionLoading}
                    onClick={async () => {
                      const result = await dispatch(
                        publishMarketingPost(selectedPost.id),
                      );
                      if (publishMarketingPost.fulfilled.match(result)) {
                        toast.success(t("admin.marketing.toast.published"));
                      }
                    }}
                  >
                    {t("admin.marketing.detail.publish")}
                  </Button>
                )}
              {canPublish && selectedPost.status === "pending_approval" && (
                <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-end">
                  <div className="flex-1 space-y-1">
                    <Label htmlFor="rejectNote">
                      {t("admin.marketing.detail.rejectNote")}
                    </Label>
                    <Input
                      id="rejectNote"
                      value={rejectNote}
                      onChange={(e) => setRejectNote(e.target.value)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={actionLoading}
                    onClick={async () => {
                      const result = await dispatch(
                        rejectMarketingPost({
                          postId: selectedPost.id,
                          note: rejectNote || undefined,
                        }),
                      );
                      if (rejectMarketingPost.fulfilled.match(result)) {
                        toast.success(t("admin.marketing.toast.rejected"));
                      }
                    }}
                  >
                    <X className="mr-1.5 h-4 w-4" />
                    {t("admin.marketing.detail.reject")}
                  </Button>
                </div>
              )}
              {["draft", "pending_approval", "scheduled", "failed"].includes(
                selectedPost.status,
              ) && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={actionLoading}
                  onClick={async () => {
                    const result = await dispatch(
                      cancelMarketingPost(selectedPost.id),
                    );
                    if (cancelMarketingPost.fulfilled.match(result)) {
                      toast.success(t("admin.marketing.toast.cancelled"));
                    }
                  }}
                >
                  {t("admin.marketing.detail.cancel")}
                </Button>
              )}
              {selectedPost.status === "published" && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={actionLoading}
                  onClick={async () => {
                    const result = await dispatch(
                      refreshMarketingPostMetrics(selectedPost.id),
                    );
                    if (refreshMarketingPostMetrics.fulfilled.match(result)) {
                      toast.success(
                        t("admin.marketing.toast.metricsRefreshed"),
                      );
                    }
                  }}
                >
                  {t("admin.marketing.detail.refreshMetrics")}
                </Button>
              )}
              {["draft", "failed", "pending_approval"].includes(
                selectedPost.status,
              ) && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    loadPostIntoComposer(selectedPost);
                    setPanelOpen(false);
                    dispatch(setSelectedMarketingPost(selectedPost));
                  }}
                >
                  {t("admin.marketing.detail.edit")}
                </Button>
              )}
            </div>
          ) : null
        }
      >
        {postLoading && !selectedPost ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t("common.loading")}
          </div>
        ) : selectedPost ? (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("admin.marketing.detail.caption")}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                {selectedPost.caption}
              </p>
            </div>
            {selectedPost.link_url && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("admin.marketing.detail.link")}
                </p>
                <a
                  href={selectedPost.link_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-sm text-primary hover:underline"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  {selectedPost.link_url}
                </a>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("admin.marketing.detail.scheduledAt")}
                </p>
                <p className="mt-1 text-sm">
                  {selectedPost.scheduled_at
                    ? formatAdminDateTime(selectedPost.scheduled_at)
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("admin.marketing.detail.publishedAt")}
                </p>
                <p className="mt-1 text-sm">
                  {selectedPost.published_at
                    ? formatAdminDateTime(selectedPost.published_at)
                    : "—"}
                </p>
              </div>
            </div>
            {selectedPost.rejection_note && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("admin.marketing.detail.rejectionNote")}
                </p>
                <p className="mt-1 text-sm text-destructive">
                  {selectedPost.rejection_note}
                </p>
              </div>
            )}
            {selectedPost.last_error && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("admin.marketing.detail.lastError")}
                </p>
                <p className="mt-1 text-sm text-destructive">
                  {selectedPost.last_error}
                </p>
              </div>
            )}
            {selectedPost.media.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("admin.marketing.detail.media")}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {selectedPost.media.map((m) =>
                    m.media_type === "image" ? (
                      <img
                        key={m.id}
                        src={m.cdn_url}
                        alt={m.file_name || "media"}
                        className="h-32 w-full rounded-lg border border-border object-cover"
                      />
                    ) : (
                      <a
                        key={m.id}
                        href={m.cdn_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-32 items-center justify-center rounded-lg border border-border bg-muted text-sm text-primary hover:underline"
                      >
                        {t("admin.marketing.composer.mediaVideo")}
                      </a>
                    ),
                  )}
                </div>
              </div>
            )}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("admin.marketing.detail.engagement")}
              </p>
              <div className="space-y-2">
                {selectedPost.networks.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-lg border border-border bg-card p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="outline" className="capitalize">
                        {t(`admin.marketing.networks.${n.network}.label`)}
                      </Badge>
                      <Badge variant="secondary" className="capitalize">
                        {n.status}
                      </Badge>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
                      <div>
                        <p className="text-muted-foreground">
                          {t("admin.marketing.detail.impressions")}
                        </p>
                        <p className="font-semibold">{n.impressions}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">
                          {t("admin.marketing.detail.reach")}
                        </p>
                        <p className="font-semibold">{n.reach}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">
                          {t("admin.marketing.detail.likes")}
                        </p>
                        <p className="font-semibold">{n.likes}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">
                          {t("admin.marketing.detail.comments")}
                        </p>
                        <p className="font-semibold">{n.comments}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">
                          {t("admin.marketing.detail.shares")}
                        </p>
                        <p className="font-semibold">{n.shares}</p>
                      </div>
                    </div>
                    {n.external_post_url && (
                      <a
                        href={n.external_post_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex text-xs text-primary hover:underline"
                      >
                        {n.external_post_url}
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("admin.marketing.list.empty")}
          </p>
        )}
      </AdminSidePanel>
    </AdminLayout>
  );
}
