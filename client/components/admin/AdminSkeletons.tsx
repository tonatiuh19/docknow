import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Shimmer as AdminShimmer } from "@/components/ui/shimmer";
import { useAppLocale } from "@/i18n/useAppLocale";

export { AdminShimmer };

export function AdminPageHeaderSkeleton() {
  const { t } = useAppLocale();

  return (
    <div
      className="flex flex-wrap items-start justify-between gap-3 mb-6"
      role="status"
      aria-busy="true"
      aria-label={t("admin.layout.skeletons.pageHeader")}
    >
      <div className="flex items-center gap-3 min-w-0">
        <AdminShimmer className="w-10 h-10 rounded-xl shrink-0" />
        <div className="space-y-2 min-w-0">
          <AdminShimmer className="h-6 w-40 sm:w-56" />
          <AdminShimmer className="h-4 w-56 sm:w-72 max-w-full" />
        </div>
      </div>
      <div className="flex gap-2">
        <AdminShimmer className="h-9 w-28 rounded-lg" />
        <AdminShimmer className="h-9 w-32 rounded-lg" />
      </div>
    </div>
  );
}

export function AdminStatCardsSkeleton({
  count = 3,
  className,
}: {
  count?: number;
  className?: string;
}) {
  const { t } = useAppLocale();

  return (
    <div
      className={cn(
        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
        count === 3 && "lg:grid-cols-3",
        className,
      )}
      role="status"
      aria-busy="true"
      aria-label={t("admin.layout.skeletons.stats")}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-border bg-card p-6 animate-in fade-in-0 duration-500"
          style={{ animationDelay: `${i * 80}ms` }}
        >
          <div className="flex items-center gap-4">
            <AdminShimmer className="w-12 h-12 rounded-xl shrink-0" />
            <div className="space-y-2 flex-1">
              <AdminShimmer className="h-3 w-20" />
              <AdminShimmer className="h-7 w-16" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminSectionCardSkeleton({
  title = true,
  toolbar = false,
  children,
  className,
}: {
  title?: boolean;
  toolbar?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card px-4 py-4 sm:px-6",
        className,
      )}
      role="status"
      aria-busy="true"
    >
      {(title || toolbar) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
          {title && <AdminShimmer className="h-5 w-36" />}
          {toolbar && (
            <div className="flex flex-wrap gap-3 flex-1 sm:justify-end">
              <AdminShimmer className="h-10 flex-1 min-w-[160px] max-w-xs rounded-lg" />
              <AdminShimmer className="h-10 w-40 rounded-lg" />
            </div>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

export function AdminGridSkeleton({
  columns = 5,
  rows = 6,
  className,
}: {
  columns?: number;
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-3", className)} aria-hidden>
      <div className="flex gap-4 pb-2 border-b border-border/60">
        {Array.from({ length: columns }).map((_, i) => (
          <AdminShimmer
            key={i}
            className={cn("h-3 rounded", i === 0 ? "w-28" : "w-16")}
          />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, row) => (
        <div
          key={row}
          className="flex gap-4 py-1 animate-in fade-in-0 duration-500"
          style={{ animationDelay: `${row * 60}ms`, opacity: 1 - row * 0.1 }}
        >
          {Array.from({ length: columns }).map((_, col) => (
            <AdminShimmer
              key={col}
              className={cn(
                "h-4 rounded",
                col === 0 ? "w-36" : col === columns - 1 ? "w-14" : "w-20",
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function AdminToolbarSkeleton() {
  return (
    <div className="flex flex-wrap gap-3 items-center" aria-hidden>
      <AdminShimmer className="h-10 flex-1 min-w-[200px] rounded-lg" />
      <AdminShimmer className="h-10 w-36 rounded-lg" />
      <AdminShimmer className="h-10 w-32 rounded-lg" />
    </div>
  );
}

export function AdminFormCardSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <AdminSectionCardSkeleton title>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: Math.min(fields, 2) }).map((_, i) => (
            <div key={i} className="space-y-2">
              <AdminShimmer className="h-3 w-16" />
              <AdminShimmer className="h-10 w-full rounded-lg" />
            </div>
          ))}
        </div>
        {fields > 2 && (
          <div className="space-y-2">
            <AdminShimmer className="h-3 w-24" />
            <AdminShimmer className="h-24 w-full rounded-lg" />
          </div>
        )}
        <AdminShimmer className="h-9 w-28 rounded-lg" />
      </div>
    </AdminSectionCardSkeleton>
  );
}

export function AdminListPanelSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 p-4 rounded-xl border border-border/60 animate-in fade-in-0 duration-500"
          style={{ animationDelay: `${i * 70}ms` }}
        >
          <AdminShimmer className="w-12 h-12 rounded-xl shrink-0" />
          <div className="flex-1 space-y-2">
            <AdminShimmer className="h-4 w-40" />
            <AdminShimmer className="h-3 w-28" />
          </div>
          <div className="space-y-2 text-right">
            <AdminShimmer className="h-4 w-16 ml-auto" />
            <AdminShimmer className="h-5 w-20 rounded-full ml-auto" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminCalendarSkeleton({
  columns = 7,
  rows = 5,
}: {
  columns?: number;
  rows?: number;
}) {
  const { t } = useAppLocale();

  return (
    <div
      className="overflow-x-auto"
      role="status"
      aria-busy="true"
      aria-label={t("admin.layout.skeletons.calendar")}
    >
      <div
        className="grid min-w-[560px] gap-px bg-border/60 rounded-lg overflow-hidden border border-border"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: columns * rows }).map((_, i) => (
          <div
            key={i}
            className="min-h-[120px] bg-card p-3 space-y-2 animate-in fade-in-0 duration-500"
            style={{ animationDelay: `${(i % columns) * 40 + Math.floor(i / columns) * 30}ms` }}
          >
            <AdminShimmer className="h-3 w-10" />
            <AdminShimmer className="h-6 w-full rounded-md" />
            <AdminShimmer className="h-6 w-[85%] rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminCardGridSkeleton({
  count = 4,
  columns = 2,
}: {
  count?: number;
  columns?: 1 | 2;
}) {
  const { t } = useAppLocale();

  return (
    <div
      className={cn(
        "grid gap-4",
        columns === 2 ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1",
      )}
      role="status"
      aria-busy="true"
      aria-label={t("admin.layout.skeletons.cards")}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-border bg-card overflow-hidden animate-in fade-in-0 duration-500"
          style={{ animationDelay: `${i * 90}ms` }}
        >
          <div className="h-[3px] skeleton-shimmer bg-primary/20" />
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <AdminShimmer className="h-5 w-40" />
              <AdminShimmer className="h-6 w-16 rounded-full" />
            </div>
            <AdminShimmer className="h-3 w-full" />
            <AdminShimmer className="h-3 w-[80%]" />
            <div className="flex gap-2 pt-1">
              <AdminShimmer className="h-8 w-24 rounded-lg" />
              <AdminShimmer className="h-8 w-20 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminMarinaCardSkeleton({ delayMs = 0 }: { delayMs?: number }) {
  return (
    <div
      className="rounded-2xl border border-border bg-card overflow-hidden animate-in fade-in-0 duration-500"
      style={{ animationDelay: `${delayMs}ms` }}
      aria-hidden
    >
      <div className="p-5 sm:p-6 space-y-5 border-b border-border/60">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2 flex-1">
            <AdminShimmer className="h-6 w-48" />
            <AdminShimmer className="h-4 w-64 max-w-full" />
          </div>
          <AdminShimmer className="h-9 w-24 rounded-lg shrink-0" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {Array.from({ length: 4 }).map((_, i) => (
            <AdminShimmer key={i} className="h-6 w-20 rounded-full" />
          ))}
        </div>
      </div>
      <div className="p-5 sm:p-6 space-y-6">
        {Array.from({ length: 2 }).map((_, section) => (
          <div key={section} className="space-y-3">
            <div className="flex items-center justify-between">
              <AdminShimmer className="h-4 w-32" />
              <AdminShimmer className="h-8 w-20 rounded-lg" />
            </div>
            <AdminGridSkeleton columns={4} rows={3} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminMarinaListSkeleton({ count = 2 }: { count?: number }) {
  const { t } = useAppLocale();

  return (
    <div
      className="space-y-6"
      role="status"
      aria-busy="true"
      aria-label={t("admin.layout.skeletons.marinas")}
    >
      {Array.from({ length: count }).map((_, i) => (
        <AdminMarinaCardSkeleton key={i} delayMs={i * 120} />
      ))}
    </div>
  );
}

export function AdminSlipStudioSkeleton() {
  const { t } = useAppLocale();

  return (
    <div
      className="space-y-3"
      role="status"
      aria-busy="true"
      aria-label={t("admin.layout.skeletons.slipStudio")}
    >
      {/* Mode + view + CTA toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex gap-0.5 rounded-lg border border-border bg-card p-0.5">
          <AdminShimmer className="h-8 w-24 rounded-md" />
          <AdminShimmer className="h-8 w-24 rounded-md" />
        </div>
        <div className="inline-flex gap-0.5 rounded-lg border border-border bg-card p-0.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <AdminShimmer key={i} className="h-8 w-16 rounded-md" />
          ))}
        </div>
        <AdminShimmer className="h-8 w-36 rounded-md" />
      </div>

      {/* Full-width map canvas (finder collapsed by default) */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 p-3">
          <AdminShimmer className="h-4 w-48" />
          <div className="flex flex-wrap gap-2">
            <AdminShimmer className="h-8 w-28 rounded-lg" />
            <AdminShimmer className="h-8 w-8 rounded-lg" />
            <AdminShimmer className="h-8 w-20 rounded-lg" />
            <AdminShimmer className="h-8 w-20 rounded-lg" />
          </div>
        </div>
        <div className="relative h-[min(82vh,900px)] min-h-[420px] bg-muted/30">
          <AdminShimmer className="absolute inset-0 rounded-none opacity-30" />
          {/* Soft map “berth” pulses — sparse, not a dense card grid */}
          <div className="absolute inset-0">
            {[
              { t: "18%", l: "22%", w: "9%", h: "7%" },
              { t: "18%", l: "34%", w: "9%", h: "7%" },
              { t: "18%", l: "46%", w: "9%", h: "7%" },
              { t: "32%", l: "22%", w: "9%", h: "7%" },
              { t: "32%", l: "34%", w: "9%", h: "7%" },
              { t: "48%", l: "58%", w: "11%", h: "8%" },
              { t: "62%", l: "58%", w: "11%", h: "8%" },
              { t: "55%", l: "28%", w: "14%", h: "5%" },
            ].map((box, i) => (
              <AdminShimmer
                key={i}
                className="absolute rounded-md opacity-70"
                style={{
                  top: box.t,
                  left: box.l,
                  width: box.w,
                  height: box.h,
                  animationDelay: `${i * 70}ms`,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminFieldsListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2 mt-4 border-t border-border pt-4" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="rounded-lg border border-border/60 px-3 py-2.5 space-y-2"
        >
          <div className="flex items-center justify-between">
            <AdminShimmer className="h-3.5 w-32" />
            <AdminShimmer className="h-5 w-14 rounded-full" />
          </div>
          <AdminShimmer className="h-2.5 w-24" />
        </div>
      ))}
    </div>
  );
}

export function AdminDashboardSkeleton() {
  const { t } = useAppLocale();

  return (
    <div
      className="space-y-6"
      role="status"
      aria-busy="true"
      aria-label={t("admin.layout.skeletons.dashboard")}
    >
      <div className="space-y-2">
        <AdminShimmer className="h-4 w-40" />
        <AdminShimmer className="h-8 w-64" />
        <AdminShimmer className="h-4 w-72 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        {Array.from({ length: 8 }).map((_, i) => (
          <AdminShimmer key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <AdminStatCardsSkeleton count={6} className="2xl:grid-cols-6" />
      <AdminSectionCardSkeleton title>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <AdminShimmer key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      </AdminSectionCardSkeleton>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <AdminSectionCardSkeleton title className="xl:col-span-2">
          <AdminShimmer className="h-[280px] w-full rounded-xl" />
        </AdminSectionCardSkeleton>
        <AdminSectionCardSkeleton title>
          <AdminListPanelSkeleton rows={4} />
        </AdminSectionCardSkeleton>
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <AdminSectionCardSkeleton title>
          <AdminListPanelSkeleton rows={5} />
        </AdminSectionCardSkeleton>
        <AdminSectionCardSkeleton title>
          <AdminListPanelSkeleton rows={5} />
        </AdminSectionCardSkeleton>
      </div>
    </div>
  );
}

export function AdminClientDetailSkeleton() {
  const { t } = useAppLocale();

  return (
    <div
      className="space-y-6"
      role="status"
      aria-busy="true"
      aria-label={t("admin.layout.skeletons.client")}
    >
      <AdminShimmer className="h-4 w-24" />
      <AdminPageHeaderSkeleton />
      <AdminFormCardSkeleton fields={4} />
      <AdminSectionCardSkeleton title>
        <div className="flex flex-wrap gap-2 mb-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <AdminShimmer key={i} className="h-9 w-24 rounded-lg" />
          ))}
        </div>
        <AdminGridSkeleton columns={6} rows={5} />
      </AdminSectionCardSkeleton>
    </div>
  );
}

export function AdminTablePageSkeleton({
  statCount = 0,
  toolbar = true,
  gridColumns = 5,
}: {
  statCount?: number;
  toolbar?: boolean;
  gridColumns?: number;
}) {
  return (
    <div className="space-y-6" role="status" aria-busy="true">
      <AdminPageHeaderSkeleton />
      {statCount > 0 && <AdminStatCardsSkeleton count={statCount} />}
      {toolbar && <AdminToolbarSkeleton />}
      <AdminSectionCardSkeleton>
        <AdminGridSkeleton columns={gridColumns} rows={6} />
      </AdminSectionCardSkeleton>
    </div>
  );
}

export function AdminSidebarSkeleton({
  collapsed = false,
  mobile = false,
}: {
  collapsed?: boolean;
  mobile?: boolean;
}) {
  const { t } = useAppLocale();
  const sections = [
    t("admin.layout.sidebarSections.overview"),
    t("admin.layout.sidebarSections.operations"),
    t("admin.layout.sidebarSections.administration"),
  ];

  return (
    <div
      className="flex h-full flex-col"
      role="status"
      aria-busy="true"
      aria-label={t("admin.layout.skeletons.sidebar")}
    >
      <div className="space-y-3 p-3 pt-4">
        <div
          className={cn(
            "rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3",
            collapsed && "flex justify-center",
          )}
        >
          <div
            className={cn(
              "flex items-center gap-3",
              collapsed && "flex-col",
            )}
          >
            <AdminShimmer
              className={cn(
                "rounded-xl shrink-0",
                collapsed ? "h-10 w-10" : "h-12 w-12",
              )}
            />
            {!collapsed && (
              <div className="flex-1 space-y-2">
                <AdminShimmer className="h-4 w-24" />
                <AdminShimmer className="h-3 w-20" />
              </div>
            )}
          </div>
        </div>

        {!collapsed && (
          <AdminShimmer className="h-14 w-full rounded-xl" />
        )}
      </div>

      <div className="flex-1 space-y-5 px-3 py-2">
        {sections.map((section) => (
          <div key={section}>
            {!collapsed && (
              <AdminShimmer className="mb-2 h-2.5 w-16 px-2" />
            )}
            <div className="space-y-1">
              {Array.from({
                length: section === sections[1] ? 5 : 2,
              }).map((_, i) => (
                  <AdminShimmer
                    key={`${section}-${i}`}
                    className={cn(
                      "h-10 rounded-xl",
                      collapsed ? "w-10 mx-auto" : "w-full",
                    )}
                  />
                ),
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="p-3">
        <div
          className={cn(
            "overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.02]",
            collapsed && !mobile && "mx-auto w-fit",
          )}
        >
          <div
            className={cn(
              "flex items-center gap-3 p-3",
              collapsed && !mobile && "flex-col gap-2 p-2",
            )}
          >
            <AdminShimmer className="h-10 w-10 shrink-0 rounded-full" />
            {(!collapsed || mobile) && (
              <>
                <div className="flex-1 space-y-2">
                  <AdminShimmer className="h-3.5 w-28" />
                  <AdminShimmer className="h-3 w-20" />
                </div>
                <AdminShimmer className="h-9 w-9 shrink-0 rounded-lg" />
              </>
            )}
            {collapsed && !mobile && (
              <AdminShimmer className="h-9 w-9 shrink-0 rounded-lg" />
            )}
          </div>
          {(!collapsed || mobile) && (
            <>
              <div className="border-t border-white/[0.06]" />
              <div className="px-3 py-2.5">
                <AdminShimmer className="h-4 w-20" />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
