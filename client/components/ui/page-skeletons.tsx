import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Shimmer } from "@/components/ui/shimmer";

function SkelBlock({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return <Shimmer className={className} style={style} />;
}

/** Generic centered page shell with optional header band. */
export function PageShellSkeleton({
  children,
  className,
  withHero = false,
}: {
  children: ReactNode;
  className?: string;
  withHero?: boolean;
}) {
  return (
    <div
      className={cn("min-h-screen", className)}
      role="status"
      aria-busy="true"
    >
      {withHero && (
        <div className="bg-muted/30 pt-28 pb-16 px-4">
          <div className="max-w-4xl mx-auto text-center space-y-3">
            <SkelBlock className="h-10 w-64 mx-auto" />
            <SkelBlock className="h-5 w-80 max-w-full mx-auto" />
          </div>
        </div>
      )}
      {children}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function MarinaCardSkeleton({ delayMs = 0 }: { delayMs?: number }) {
  return (
    <div
      className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm animate-in fade-in-0 duration-500 h-full flex flex-col"
      style={{ animationDelay: `${delayMs}ms` }}
      aria-hidden
    >
      <SkelBlock className="h-48 w-full rounded-none" />
      <div className="p-5 space-y-3 flex-1">
        <SkelBlock className="h-5 w-3/4 max-w-[220px]" />
        <SkelBlock className="h-3.5 w-1/2 max-w-[160px]" />
        <div className="flex gap-2 pt-1">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkelBlock key={i} className="h-6 w-6 rounded-md" />
          ))}
        </div>
        <div className="flex items-center justify-between pt-2 mt-auto">
          <SkelBlock className="h-6 w-20 rounded-full" />
          <SkelBlock className="h-4 w-16" />
        </div>
      </div>
    </div>
  );
}

export function MarinaCardsGridSkeleton({
  count = 6,
  columns = "md:grid-cols-2 xl:grid-cols-3",
}: {
  count?: number;
  columns?: string;
}) {
  return (
    <div
      className={cn("grid gap-6", columns)}
      role="status"
      aria-busy="true"
      aria-label="Loading marinas"
    >
      {Array.from({ length: count }).map((_, i) => (
        <MarinaCardSkeleton key={i} delayMs={i * 70} />
      ))}
    </div>
  );
}

export function DiscoverMapSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card overflow-hidden",
        className,
      )}
      role="status"
      aria-busy="true"
      aria-label="Loading map"
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-border/60">
        <div className="flex items-center gap-3">
          <SkelBlock className="h-10 w-10 rounded-xl" />
          <SkelBlock className="h-5 w-40" />
        </div>
        <SkelBlock className="h-4 w-24" />
      </div>
      <div className="relative h-[500px] sm:h-[750px] bg-muted/20">
        <SkelBlock className="absolute inset-0 rounded-none opacity-30" />
        {Array.from({ length: 8 }).map((_, i) => (
          <SkelBlock
            key={i}
            className="absolute h-8 w-8 rounded-full"
            style={{
              top: `${15 + (i % 4) * 20}%`,
              left: `${10 + (i % 3) * 28}%`,
              animationDelay: `${i * 120}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function MarinaDetailSkeleton() {
  return (
    <PageShellSkeleton>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
        <div className="grid lg:grid-cols-5 gap-4 h-[280px] sm:h-[420px]">
          <SkelBlock className="lg:col-span-3 rounded-2xl h-full" />
          <div className="hidden lg:grid grid-rows-2 gap-4 lg:col-span-2">
            <SkelBlock className="rounded-2xl" />
            <SkelBlock className="rounded-2xl" />
          </div>
        </div>
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="space-y-3">
              <SkelBlock className="h-8 w-2/3 max-w-md" />
              <SkelBlock className="h-4 w-48" />
            </div>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <SkelBlock key={i} className="h-8 w-24 rounded-full" />
              ))}
            </div>
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkelBlock key={i} className="h-4 w-full max-w-xl" />
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6 space-y-4 h-fit">
            <SkelBlock className="h-6 w-32" />
            <SkelBlock className="h-10 w-full rounded-xl" />
            <SkelBlock className="h-10 w-full rounded-xl" />
            <SkelBlock className="h-12 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </PageShellSkeleton>
  );
}

export function TripListItemSkeleton({ delayMs = 0 }: { delayMs?: number }) {
  return (
    <div
      className="rounded-xl border border-border bg-card p-4 flex gap-3 animate-in fade-in-0 duration-500"
      style={{ animationDelay: `${delayMs}ms` }}
      aria-hidden
    >
      <SkelBlock className="h-14 w-14 rounded-xl shrink-0" />
      <div className="flex-1 space-y-2 min-w-0">
        <SkelBlock className="h-4 w-3/4 max-w-[180px]" />
        <SkelBlock className="h-3 w-1/2 max-w-[120px]" />
        <SkelBlock className="h-5 w-20 rounded-full" />
      </div>
    </div>
  );
}

export function ReservationsPageSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8"
      role="status"
      aria-busy="true"
      aria-label="Loading reservations"
    >
      <div className="lg:col-span-4 space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <TripListItemSkeleton key={i} delayMs={i * 60} />
        ))}
      </div>
      <div className="hidden lg:block lg:col-span-8 space-y-4">
        <SkelBlock className="h-[320px] xl:h-[380px] w-full rounded-2xl" />
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <SkelBlock className="h-6 w-48" />
          <SkelBlock className="h-4 w-full max-w-lg" />
          <div className="flex gap-2">
            <SkelBlock className="h-9 w-28 rounded-lg" />
            <SkelBlock className="h-9 w-32 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <PageShellSkeleton withHero>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="rounded-2xl border border-border bg-card p-6 space-y-6">
          <div className="flex items-center gap-4">
            <SkelBlock className="h-20 w-20 rounded-full shrink-0" />
            <div className="space-y-2 flex-1">
              <SkelBlock className="h-6 w-40" />
              <SkelBlock className="h-4 w-56" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <SkelBlock className="h-3 w-20" />
                <SkelBlock className="h-10 w-full rounded-lg" />
              </div>
            ))}
          </div>
          <SkelBlock className="h-11 w-36 rounded-lg" />
        </div>
      </div>
    </PageShellSkeleton>
  );
}

export function FaqItemSkeleton({ delayMs = 0 }: { delayMs?: number }) {
  return (
    <div
      className="rounded-xl border border-border/60 bg-card/40 p-4 space-y-2 animate-in fade-in-0 duration-500"
      style={{ animationDelay: `${delayMs}ms` }}
      aria-hidden
    >
      <SkelBlock className="h-4 w-[85%] max-w-lg" />
      <SkelBlock className="h-3 w-full max-w-2xl opacity-70" />
    </div>
  );
}

export function HelpFaqSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="space-y-3" role="status" aria-busy="true" aria-label="Loading FAQ">
      {Array.from({ length: count }).map((_, i) => (
        <FaqItemSkeleton key={i} delayMs={i * 55} />
      ))}
    </div>
  );
}

export function HelpCategoriesSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="flex flex-wrap gap-2" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <SkelBlock key={i} className="h-9 w-24 rounded-full" />
      ))}
    </div>
  );
}

export function DestinationCardSkeleton({ delayMs = 0 }: { delayMs?: number }) {
  return (
    <div style={{ animationDelay: `${delayMs}ms` }} aria-hidden>
      <SkelBlock className="h-[280px] sm:h-[400px] rounded-[2rem] mb-4" />
      <SkelBlock className="h-4 w-28 mx-2 rounded-full" />
    </div>
  );
}

export function DestinationGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-8"
      role="status"
      aria-busy="true"
    >
      {Array.from({ length: count }).map((_, i) => (
        <DestinationCardSkeleton key={i} delayMs={i * 80} />
      ))}
    </div>
  );
}

export function HomeMapSkeleton() {
  return (
    <div
      className="absolute inset-0 bg-muted/20"
      role="status"
      aria-busy="true"
      aria-label="Loading map"
    >
      <SkelBlock className="absolute inset-0 rounded-none opacity-40" />
      {Array.from({ length: 6 }).map((_, i) => (
        <SkelBlock
          key={i}
          className="absolute h-3 w-3 rounded-full"
          style={{
            top: `${20 + (i % 3) * 25}%`,
            left: `${15 + (i % 4) * 20}%`,
          }}
        />
      ))}
    </div>
  );
}

export function ReservationContextSkeleton() {
  return (
    <div
      className="rounded-2xl border border-border bg-card p-6 space-y-5"
      role="status"
      aria-busy="true"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2 flex-1">
          <SkelBlock className="h-6 w-48" />
          <SkelBlock className="h-4 w-32" />
        </div>
        <SkelBlock className="h-6 w-20 rounded-full" />
      </div>
      <SkelBlock className="h-24 w-full rounded-xl" />
      <div className="grid sm:grid-cols-2 gap-3">
        <SkelBlock className="h-20 rounded-xl" />
        <SkelBlock className="h-20 rounded-xl" />
      </div>
    </div>
  );
}

export function ArrivalDocsSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-busy="true">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-border bg-card p-4 space-y-3 animate-in fade-in-0 duration-500"
          style={{ animationDelay: `${i * 70}ms` }}
        >
          <div className="flex items-center justify-between">
            <SkelBlock className="h-4 w-40" />
            <SkelBlock className="h-6 w-16 rounded-full" />
          </div>
          <SkelBlock className="h-10 w-full rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export function FmmWizardSkeleton() {
  return (
    <div
      className="space-y-5 rounded-2xl border border-border bg-card p-5"
      role="status"
      aria-busy="true"
      aria-label="Loading FMM concierge"
    >
      <div className="space-y-2">
        <SkelBlock className="h-5 w-44" />
        <SkelBlock className="h-3 w-full max-w-lg" />
      </div>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkelBlock key={i} className="h-8 w-24 rounded-full" />
        ))}
      </div>
      <div className="space-y-4 pt-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="grid sm:grid-cols-2 gap-3">
            <SkelBlock className="h-10 rounded-lg" />
            <SkelBlock className="h-10 rounded-lg" />
          </div>
        ))}
      </div>
      <SkelBlock className="h-10 w-36 rounded-lg" />
    </div>
  );
}

export function PreCheckoutStepsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      role="status"
      aria-busy="true"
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
              <SkelBlock className="h-5 w-36" />
              <SkelBlock className="h-6 w-14 rounded-full" />
            </div>
            <SkelBlock className="h-3 w-full" />
            <SkelBlock className="h-8 w-28 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PreCheckoutFieldsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2 mt-4 border-t border-border pt-4" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="rounded-lg border border-border/60 px-3 py-2.5 space-y-2"
        >
          <div className="flex items-center justify-between">
            <SkelBlock className="h-3.5 w-32" />
            <SkelBlock className="h-5 w-14 rounded-full" />
          </div>
          <SkelBlock className="h-2.5 w-24" />
        </div>
      ))}
    </div>
  );
}

export function NotificationInboxSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="py-1" role="status" aria-busy="true" aria-label="Loading notifications">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="px-3 py-2.5 border-b border-border/60 last:border-0 space-y-1.5"
        >
          <SkelBlock className="h-3.5 w-[75%]" />
          <SkelBlock className="h-3 w-full opacity-70" />
          <SkelBlock className="h-2.5 w-20" />
        </div>
      ))}
    </div>
  );
}

export function AuthVerifySkeleton() {
  return (
    <div
      className="min-h-screen flex items-center justify-center bg-background px-4"
      role="status"
      aria-busy="true"
    >
      <div className="w-full max-w-sm text-center space-y-5">
        <SkelBlock className="h-16 w-16 rounded-full mx-auto" />
        <SkelBlock className="h-6 w-48 mx-auto" />
        <SkelBlock className="h-4 w-64 max-w-full mx-auto" />
        <div className="space-y-2 pt-2">
          <SkelBlock className="h-10 w-full rounded-xl" />
          <SkelBlock className="h-10 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function ConversationSkeleton() {
  return (
    <div className="space-y-4 py-6" role="status" aria-busy="true">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "flex gap-3 animate-in fade-in-0 duration-500",
            i % 2 === 1 ? "flex-row-reverse" : "",
          )}
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <SkelBlock className="h-8 w-8 rounded-full shrink-0" />
          <SkelBlock
            className={cn(
              "h-16 rounded-2xl",
              i % 2 === 1 ? "w-[55%]" : "w-[65%]",
            )}
          />
        </div>
      ))}
    </div>
  );
}

export function DocumentReviewSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 p-3 rounded-xl border border-border"
        >
          <SkelBlock className="h-12 w-12 rounded-lg shrink-0" />
          <div className="flex-1 space-y-2">
            <SkelBlock className="h-4 w-40" />
            <SkelBlock className="h-3 w-24" />
          </div>
          <div className="flex gap-2">
            <SkelBlock className="h-8 w-8 rounded-lg" />
            <SkelBlock className="h-8 w-8 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function BulkImportTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2" role="status" aria-busy="true">
      <div className="flex gap-4 pb-2 border-b border-border/60">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkelBlock key={i} className="h-3 w-16" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, row) => (
        <div key={row} className="flex gap-4 py-2">
          {Array.from({ length: 5 }).map((_, col) => (
            <SkelBlock
              key={col}
              className={cn("h-4", col === 0 ? "w-32" : "w-20")}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function InlineSpinnerSkeleton({ lines = 1 }: { lines?: number }) {
  return (
    <div className="space-y-2 py-2" aria-hidden>
      {Array.from({ length: lines }).map((_, i) => (
        <SkelBlock key={i} className="h-4 w-full max-w-xs" />
      ))}
    </div>
  );
}
