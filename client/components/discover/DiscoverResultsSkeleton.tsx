import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import { Anchor } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shimmer block whose sweep is offset per card, so the light travels across the grid like a wave. */
function Block({ className, delay = 0, style }: { className?: string; delay?: number; style?: CSSProperties }) {
  return <div aria-hidden className={cn("rounded-md skeleton-shimmer", className)} style={{ animationDelay: `${delay}ms`, ...style }} />;
}

// Slightly different widths per card read as content, not a stamped pattern.
const TITLE_W = ["w-3/4", "w-2/3", "w-4/5", "w-3/5"];
const PLACE_W = ["w-1/2", "w-2/5", "w-3/5", "w-1/3"];

/**
 * Same box model as the real Discover marina card (h-48 image, p-6 body, rating row with border-y,
 * amenity tiles + price), so swapping skeleton → card doesn't move anything.
 */
export function MarinaResultCardSkeleton({ index = 0 }: { index?: number }) {
  const wave = (index % 6) * 110;
  return (
    <motion.div
      aria-hidden
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.05, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex h-full flex-col overflow-hidden rounded-lg bg-card shadow-lg ring-1 ring-navy-100/50"
    >
      <div className="relative h-48 overflow-hidden">
        <Block className="absolute inset-0 rounded-none" delay={wave} />
        <Block className="absolute left-3 top-3 h-6 w-20 rounded-full opacity-70" delay={wave + 60} />
        {/* A gently bobbing anchor and a rolling swell: loading, but on-brand. */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center text-muted-foreground/25"
          animate={{ y: [0, -5, 0], rotate: [0, -4, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut", delay: (index % 4) * 0.3 }}
        >
          <Anchor className="h-10 w-10" />
        </motion.div>
        <motion.svg
          viewBox="0 0 400 40"
          preserveAspectRatio="none"
          className="absolute -bottom-px left-0 h-6 w-[200%] text-background/60"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
        >
          <path
            fill="currentColor"
            d="M0 20 Q 25 8 50 20 T 100 20 T 150 20 T 200 20 T 250 20 T 300 20 T 350 20 T 400 20 V40 H0 Z"
          />
        </motion.svg>
      </div>
      <div className="flex-1 space-y-4 p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 space-y-2">
            <Block className={cn("h-6", TITLE_W[index % TITLE_W.length])} delay={wave + 120} />
            <Block className={cn("h-4", PLACE_W[index % PLACE_W.length])} delay={wave + 160} />
          </div>
          <Block className="h-6 w-20 rounded-full" delay={wave + 140} />
        </div>
        <div className="flex items-center gap-4 border-y border-navy-50 py-2">
          <Block className="h-5 w-14" delay={wave + 200} />
          <Block className="h-4 w-12" delay={wave + 220} />
        </div>
        <div className="flex items-center justify-between pt-2">
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => (
              <Block key={i} className="h-8 w-8 rounded-lg" delay={wave + 240 + i * 40} />
            ))}
          </div>
          <Block className="h-8 w-24" delay={wave + 300} />
        </div>
      </div>
    </motion.div>
  );
}

/** First load / new search with nothing to show yet. Rendered inside the results grid. */
export function DiscoverResultsSkeleton({ count = 6, label }: { count?: number; label: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className="contents">
      {Array.from({ length: count }).map((_, i) => (
        <MarinaResultCardSkeleton key={i} index={i} />
      ))}
    </div>
  );
}

/** Sidebar option sections while /api/marinas/filters loads, so the panel doesn't jump when they arrive. */
/** One sidebar section as it will render: a labelled dropdown, or a checkbox list (+ "Show all"). */
export type FilterSkeletonSection = { kind: "select" } | { kind: "checks"; rows: number; more?: boolean };

const CHECK_W = ["w-28", "w-20", "w-32", "w-24", "w-36", "w-16"];

/**
 * Filter options placeholder with the same box model as the loaded sidebar (same sections, rows,
 * spacing). On phones the results sit below the filters, so a shorter placeholder made the whole
 * results area jump ~1000px when the options arrived.
 */
export function FilterOptionsSkeleton({ sections }: { sections: FilterSkeletonSection[] }) {
  return (
    <div aria-hidden className="space-y-7">
      {sections.map((section, s) =>
        section.kind === "select" ? (
          <div key={s} className="space-y-3">
            <div className="flex items-center gap-2">
              <Block className="h-4 w-4 rounded" delay={s * 90} />
              <Block className="h-4 w-28" delay={s * 90} />
            </div>
            <Block className="h-11 w-full rounded-xl" delay={s * 90 + 40} />
          </div>
        ) : (
          <div key={s} className="space-y-3">
            <div className="flex h-5 items-center gap-2">
              <Block className="h-4 w-4 rounded" delay={s * 90} />
              <Block className="h-4 w-32" delay={s * 90} />
            </div>
            <div className="grid gap-2.5">
              {Array.from({ length: section.rows }).map((_, r) => (
                <div key={r} className="flex h-4 items-center gap-2.5">
                  <Block className="h-4 w-4 rounded" delay={s * 90 + r * 40} />
                  <Block className={cn("h-3.5", CHECK_W[r % CHECK_W.length])} delay={s * 90 + r * 40} />
                </div>
              ))}
            </div>
            {section.more && <Block className="h-4 w-24" delay={s * 90 + section.rows * 40} />}
          </div>
        ),
      )}
    </div>
  );
}
