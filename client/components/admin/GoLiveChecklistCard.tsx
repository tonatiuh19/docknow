import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, Circle, PartyPopper, RefreshCw, Rocket, Ship } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAppLocale } from "@/i18n/useAppLocale";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchGoLiveChecklist } from "@/store/slices/marinaClaimsSlice";

/**
 * For claimed directory listings: what's left before the marina takes DockNow bookings.
 * Loading the checklist also flips the marina live server-side once every required item is done.
 */
export default function GoLiveChecklistCard({ marinaId }: { marinaId: number | null | undefined }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const checklist = useAppSelector((s) => (marinaId ? s.marinaClaims.goLive[marinaId] : undefined));
  const wasDirectory = useRef<boolean | null>(null);

  useEffect(() => {
    if (marinaId) void dispatch(fetchGoLiveChecklist({ marinaId }));
  }, [dispatch, marinaId]);

  // Celebrate the moment it turns bookable during this session.
  useEffect(() => {
    if (!checklist) return;
    if (wasDirectory.current === true && !checklist.isDirectoryOnly) toast.success(t("claims.goLive.live", { marina: checklist.marinaName }));
    wasDirectory.current = checklist.isDirectoryOnly;
  }, [checklist, t]);

  if (!marinaId || !checklist || !checklist.isDirectoryOnly) {
    return wasDirectory.current === true && checklist && !checklist.isDirectoryOnly ? (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 rounded-2xl bg-primary p-4 text-primary-foreground shadow-lg">
        <PartyPopper className="h-6 w-6 shrink-0" />
        <p className="font-semibold">{t("claims.goLive.live", { marina: checklist.marinaName })}</p>
      </motion.div>
    ) : null;
  }

  const required = checklist.items.filter((i) => i.required);
  const doneCount = required.filter((i) => i.done).length;
  const pct = Math.round((doneCount / Math.max(required.length, 1)) * 100);

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden rounded-2xl border border-primary/30 bg-card shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-3 bg-gradient-to-r from-primary/15 to-accent/10 p-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Rocket className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">{t("claims.goLive.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("claims.goLive.subtitle")}</p>
        </div>
        <span className="text-sm font-bold text-primary">{pct}%</span>
      </div>
      <div className="h-1.5 bg-muted">
        <motion.div className="h-full bg-primary" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} />
      </div>
      <ul className="divide-y divide-border">
        {checklist.items.map((item) => (
          <li key={item.key} className="flex items-center gap-3 px-4 py-3 text-sm">
            {item.done ? <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" /> : <Circle className="h-5 w-5 shrink-0 text-muted-foreground" />}
            <span className={cn("flex-1", item.done && "text-muted-foreground line-through")}>{t(`claims.goLive.items.${item.key}`)}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2 p-4 pt-2">
        <Button asChild size="sm">
          <Link to="/admin/slips">
            <Ship className="mr-1.5 h-4 w-4" /> {t("claims.goLive.addSlips")}
          </Link>
        </Button>
        <Button size="sm" variant="outline" onClick={() => void dispatch(fetchGoLiveChecklist({ marinaId }))}>
          <RefreshCw className="mr-1.5 h-4 w-4" /> {t("claims.goLive.refresh")}
        </Button>
      </div>
    </motion.section>
  );
}
