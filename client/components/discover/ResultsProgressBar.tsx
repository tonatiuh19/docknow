import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Thin indeterminate bar for "results are updating" (filters changed, new search in flight).
 * Place it inside a `relative overflow-hidden` container; it hugs the bottom edge.
 */
export default function ResultsProgressBar({ active, className }: { active: boolean; className?: string }) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="bar"
          role="progressbar"
          aria-hidden
          initial={{ opacity: 0, scaleY: 0 }}
          animate={{ opacity: 1, scaleY: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.4 } }}
          className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-bottom overflow-hidden bg-primary/10", className)}
        >
          <motion.div
            className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent"
            animate={{ x: ["-100%", "260%"] }}
            transition={{ duration: 1.15, repeat: Infinity, ease: [0.45, 0, 0.55, 1] }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
