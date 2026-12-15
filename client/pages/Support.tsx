import { motion } from "framer-motion";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BookOpen, CalendarCheck, LifeBuoy, MessageSquare, ShieldCheck, Sparkles } from "lucide-react";
import Layout from "@/components/Layout";
import MetaHelmet from "@/components/MetaHelmet";
import { useAppSelector } from "@/store/hooks";
import { SupportChatPanel } from "@/components/support/SupportChatPanel";

/** Full-page support chat (/support). Same conversation as the floating bubble. */
export default function Support() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const { personaName, enabled } = useAppSelector((s) => s.supportChat);
  const fromAdmin = params.get("from") === "admin";

  const points = [
    { icon: CalendarCheck, key: "bookings" },
    { icon: MessageSquare, key: "marinas" },
    { icon: LifeBuoy, key: "team" },
    { icon: ShieldCheck, key: "safe" },
  ] as const;

  return (
    <Layout>
      <MetaHelmet title={t("supportChat.page.metaTitle")} description={t("supportChat.page.metaDescription")} />
      <div className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-ocean-950 pb-10 pt-24 sm:pb-14 sm:pt-28">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-ocean-500/15 via-transparent to-transparent" />
        <div className="relative mx-auto max-w-6xl px-4">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-ocean-200"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {t("supportChat.page.eyebrow")}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mt-3 text-3xl font-bold text-white sm:text-4xl"
          >
            {t("supportChat.page.heading")}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-2 max-w-2xl text-sm text-white/70 sm:text-base"
          >
            {t("supportChat.page.sub", { persona: personaName })}
          </motion.p>
        </div>
      </div>

      <div className="mx-auto -mt-6 grid max-w-6xl gap-6 px-4 pb-16 lg:grid-cols-[1fr_300px]">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, type: "spring", stiffness: 260, damping: 28 }}
          className="h-[calc(100dvh-9rem)] min-h-[480px] overflow-hidden rounded-3xl border border-border bg-card shadow-xl shadow-primary/10 sm:h-[72vh]"
        >
          {enabled === false ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
              <LifeBuoy className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">{t("supportChat.errors.support_ai_disabled")}</p>
              <Link to="/help" className="text-sm font-medium text-primary hover:underline">
                {t("supportChat.page.faq")}
              </Link>
            </div>
          ) : (
            <SupportChatPanel variant="page" />
          )}
        </motion.div>

        <aside className="space-y-3">
          {points.map(({ icon: Icon, key }, i) => (
            <motion.div
              key={key}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.18 + i * 0.06 }}
              className="flex gap-3 rounded-2xl border border-border bg-card p-4"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold">{t(`supportChat.page.points.${key}.title`)}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {t(`supportChat.page.points.${key}.body`, { persona: personaName })}
                </p>
              </div>
            </motion.div>
          ))}
          <Link
            to={fromAdmin ? "/admin/dashboard" : "/help"}
            className="flex items-center gap-2 rounded-2xl border border-dashed border-border p-4 text-sm font-medium text-primary transition-colors hover:bg-primary/5"
          >
            <BookOpen className="h-4 w-4" />
            {fromAdmin ? t("supportChat.page.backToAdmin") : t("supportChat.page.faq")}
          </Link>
        </aside>
      </div>
    </Layout>
  );
}
