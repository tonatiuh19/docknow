import { useEffect, useState, type RefObject } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, Loader2 } from "lucide-react";
import { useGuestLocale } from "@/i18n/useGuestLocale";

interface ShowResultsBarProps {
  /** The results section to bring into view. */
  targetRef: RefObject<HTMLElement>;
  /** Bumped by the page every time filters are applied (0 = nothing changed yet). */
  filterVersion: number;
  count: number;
  loading: boolean;
}

/**
 * Mobile only: on small screens the filters sit above the results, so applying one shows no visible
 * change. After a filter change, while the results are off-screen, a floating
 * "Show N results" pill appears; tapping it scrolls to them.
 */
export default function ShowResultsBar({ targetRef, filterVersion, count, loading }: ShowResultsBarProps) {
  const { t } = useGuestLocale();
  const [targetVisible, setTargetVisible] = useState(true);
  const [dismissedAt, setDismissedAt] = useState(0);

  useEffect(() => {
    const el = targetRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setTargetVisible(entry.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [targetRef]);

  // Once the results have been seen, hide until the next filter change.
  useEffect(() => {
    if (targetVisible && filterVersion > 0) setDismissedAt(filterVersion);
  }, [targetVisible, filterVersion]);

  const show = filterVersion > dismissedAt && !targetVisible;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 lg:hidden"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
        >
          <button
            type="button"
            onClick={() => {
              targetRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              setDismissedAt(filterVersion);
            }}
            className="flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 active:scale-95 transition-transform"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowDown className="h-4 w-4" />}
            {loading ? t("site.discover.filters.searching") : t("site.discover.toolbar.showResults", { count })}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
