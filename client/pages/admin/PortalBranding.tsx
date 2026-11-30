import React, { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Palette, Upload, RotateCcw, Sparkles } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import MetaHelmet from "@/components/MetaHelmet";
import DockNowLogo from "@/components/DockNowLogo";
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
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppLocale } from "@/i18n/useAppLocale";
import {
  fetchHostPortalMarinas,
  selectCanManageSelectedPortalBranding,
  selectSelectedPortalMarina,
  setSelectedPortalMarinaId,
  updateHostPortalBranding,
  clearHostPortalError,
} from "@/store/slices/hostPortalSlice";
import { uploadCdnImages, toPublicCdnUrl } from "@/lib/cdnUpload";
import {
  DOCKNOW_PORTAL_DEFAULT_ACCENT,
  isValidPortalAccentColor,
  portalAccentGradient,
  resolvePortalBranding,
} from "@shared/hostPortalBranding";
import { cn } from "@/lib/utils";
import { AdminPageHeaderSkeleton } from "@/components/admin/AdminSkeletons";

const ACCENT_PRESET_KEYS = [
  { labelKey: "admin.portal.accentPresets.docknowOcean", value: DOCKNOW_PORTAL_DEFAULT_ACCENT },
  { labelKey: "admin.portal.accentPresets.emerald", value: "#10b981" },
  { labelKey: "admin.portal.accentPresets.indigo", value: "#6366f1" },
  { labelKey: "admin.portal.accentPresets.amber", value: "#f59e0b" },
  { labelKey: "admin.portal.accentPresets.rose", value: "#f43f5e" },
] as const;

export default function PortalBranding() {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const { marinas, loading, saving, error } = useAppSelector(
    (state) => state.hostPortal,
  );
  const selectedMarina = useAppSelector(selectSelectedPortalMarina);
  const canManage = useAppSelector(selectCanManageSelectedPortalBranding);

  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [accentColor, setAccentColor] = useState(DOCKNOW_PORTAL_DEFAULT_ACCENT);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    dispatch(fetchHostPortalMarinas());
  }, [dispatch]);

  useEffect(() => {
    if (!selectedMarina) return;
    const branding = resolvePortalBranding(selectedMarina);
    setLogoPreview(branding.logoUrl);
    setAccentColor(branding.accentColor);
    setLogoFile(null);
    setFormError(null);
  }, [selectedMarina]);

  const manageableMarinas = useMemo(
    () =>
      marinas.filter(
        (m) => m.host_role === "primary" || m.host_role === "manager",
      ),
    [marinas],
  );

  const previewBranding = useMemo(
    () =>
      resolvePortalBranding({
        portal_logo_url: logoPreview,
        portal_accent_color: accentColor,
      }),
    [logoPreview, accentColor],
  );

  const previewNavItems = useMemo(
    () => [
      t("admin.portal.previewNav.dashboard"),
      t("admin.portal.previewNav.bookings"),
      t("admin.portal.previewNav.clients"),
    ],
    [t],
  );

  if (!loading && manageableMarinas.length === 0) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setFormError(null);
  };

  const handleSave = async () => {
    if (!selectedMarina || !canManage) return;

    if (!isValidPortalAccentColor(accentColor)) {
      setFormError(t("validation.accentColorHex"));
      return;
    }

    setFormError(null);
    dispatch(clearHostPortalError());

    try {
      setUploading(true);
      let logoUrl = selectedMarina.portal_logo_url ?? null;

      if (logoFile) {
        const uploaded = await uploadCdnImages({
          entityId: selectedMarina.id,
          mainImage: logoFile,
        });
        logoUrl = uploaded.mainImage?.path ?? logoUrl;
      }

      await dispatch(
        updateHostPortalBranding({
          marinaId: selectedMarina.id,
          branding: {
            portal_logo_url: logoUrl,
            portal_accent_color: accentColor,
          },
        }),
      ).unwrap();

      setLogoFile(null);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : t("admin.portal.saveFailed"),
      );
    } finally {
      setUploading(false);
    }
  };

  const handleReset = async () => {
    if (!selectedMarina || !canManage) return;
    setFormError(null);
    dispatch(clearHostPortalError());
    await dispatch(
      updateHostPortalBranding({
        marinaId: selectedMarina.id,
        branding: {
          portal_logo_url: null,
          portal_accent_color: null,
        },
      }),
    ).unwrap();
    setLogoFile(null);
    setLogoPreview(null);
    setAccentColor(DOCKNOW_PORTAL_DEFAULT_ACCENT);
  };

  if (loading && marinas.length === 0) {
    return (
      <AdminLayout>
        <MetaHelmet title={t("admin.portal.metaTitle")} />
        <AdminPageHeaderSkeleton />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <MetaHelmet title={t("admin.portal.metaTitle")} />

      <AdminPageHeader
        title={t("admin.portal.pageTitle")}
        description={t("admin.portal.pageDescription")}
        icon={Palette}
      />

      {(error || formError) && (
        <div className="mb-6 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {formError || error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <AdminSectionCard title={t("admin.portal.brandSettings")}>
          <div className="space-y-6">
            <div className="space-y-2">
              <Label>{t("common.activeMarina")}</Label>
              <Select
                value={selectedMarina ? String(selectedMarina.id) : undefined}
                onValueChange={(value) =>
                  dispatch(setSelectedPortalMarinaId(Number(value)))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("admin.portal.selectMarina")} />
                </SelectTrigger>
                <SelectContent>
                  {manageableMarinas.map((marina) => (
                    <SelectItem key={marina.id} value={String(marina.id)}>
                      {marina.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!canManage && selectedMarina && (
                <p className="text-sm text-muted-foreground">
                  {t("admin.portal.onlyPrimaryManager")}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <Label htmlFor="portal-logo">{t("admin.portal.portalLogo")}</Label>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-border bg-muted/40">
                  {previewBranding.hasCustomLogo && logoPreview ? (
                    <img
                      src={logoFile ? logoPreview : toPublicCdnUrl(logoPreview)}
                      alt={t("admin.portal.logoPreviewAlt")}
                      className="h-full w-full object-contain p-2"
                    />
                  ) : (
                    <DockNowLogo className="h-12 w-12" />
                  )}
                </div>
                <div className="space-y-2">
                  <Input
                    id="portal-logo"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoChange}
                    disabled={!canManage || saving || uploading}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("admin.portal.logoHint")}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Label htmlFor="accent-color">{t("admin.portal.accentColor")}</Label>
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  id="accent-color"
                  type="color"
                  value={accentColor}
                  onChange={(event) => setAccentColor(event.target.value)}
                  disabled={!canManage || saving || uploading}
                  className="h-11 w-16 cursor-pointer p-1"
                />
                <Input
                  value={accentColor}
                  onChange={(event) => setAccentColor(event.target.value)}
                  disabled={!canManage || saving || uploading}
                  className="max-w-[8rem] font-mono text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {ACCENT_PRESET_KEYS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    disabled={!canManage || saving || uploading}
                    onClick={() => setAccentColor(preset.value)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      accentColor === preset.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card hover:bg-muted",
                    )}
                  >
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: preset.value }}
                    />
                    {t(preset.labelKey)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                onClick={handleSave}
                disabled={!canManage || saving || uploading}
              >
                <Upload className="mr-2 h-4 w-4" />
                {uploading || saving
                  ? t("admin.portal.saving")
                  : t("admin.portal.saveBranding")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                disabled={!canManage || saving || uploading}
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                {t("admin.portal.resetToDefault")}
              </Button>
            </div>
          </div>
        </AdminSectionCard>

        <div className="space-y-4">
          <AdminSectionCard title={t("admin.portal.livePreview")}>
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b0f1a] p-4">
              <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-white/5 ring-1 ring-white/10">
                    {previewBranding.hasCustomLogo && logoPreview ? (
                      <img
                        src={logoFile ? logoPreview : toPublicCdnUrl(logoPreview)}
                        alt=""
                        className="h-full w-full object-contain p-1.5"
                      />
                    ) : (
                      <DockNowLogo className="h-9 w-9" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {previewBranding.hasCustomLogo
                        ? selectedMarina?.name
                        : t("admin.portal.docknowFallback")}
                    </p>
                    <p className="text-[11px] text-white/50">
                      {t("admin.portal.hostPortal")}
                    </p>
                  </div>
                </div>
                {previewBranding.hasCustomLogo && (
                  <div className="mt-3 flex items-center justify-center gap-1.5 border-t border-white/[0.06] pt-2.5">
                    <DockNowLogo className="h-3.5 w-3.5 opacity-70" />
                    <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/40">
                      {t("common.poweredBy")}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-1">
                {previewNavItems.map((item, index) => (
                  <div
                    key={item}
                    className={cn(
                      "rounded-xl px-3 py-2 text-sm font-medium",
                      index === 0 ? "text-white" : "text-white/50",
                    )}
                    style={
                      index === 0
                        ? {
                            background: portalAccentGradient(accentColor),
                            boxShadow: `0 8px 24px ${accentColor}40`,
                          }
                        : undefined
                    }
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </AdminSectionCard>

          <div className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
            <div className="mb-2 flex items-center gap-2 font-medium text-foreground">
              <Sparkles className="h-4 w-4 text-primary" />
              {t("admin.portal.brandingTips")}
            </div>
            <ul className="list-disc space-y-1 pl-5">
              <li>{t("admin.portal.tips.transparentLogo")}</li>
              <li>{t("admin.portal.tips.accentNav")}</li>
              <li>{t("admin.portal.tips.darkSidebar")}</li>
            </ul>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
