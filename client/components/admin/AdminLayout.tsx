import React, { ReactNode, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { HostAskChatPanel } from "@/components/admin/HostAskChatPanel";
import { useAppLocale } from "@/i18n/useAppLocale";

interface AdminLayoutProps {
  children: ReactNode;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const { t } = useAppLocale();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const expandLabel = t("admin.layout.expandSidebar");
  const collapseLabel = t("admin.layout.collapseSidebar");

  return (
    <div className="min-h-screen bg-secondary/40">
      {/* Desktop sidebar */}
      <motion.aside
        animate={{ width: isCollapsed ? 80 : 288 }}
        transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
        className="group/sidebar fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-white/[0.06] bg-[#0b0f1a] shadow-2xl lg:flex"
      >
        <AdminSidebar isCollapsed={isCollapsed} />

        <button
          type="button"
          onClick={() => setIsCollapsed((value) => !value)}
          aria-label={isCollapsed ? expandLabel : collapseLabel}
          title={isCollapsed ? expandLabel : collapseLabel}
          className={cn(
            "absolute top-1/2 z-50 hidden -translate-y-1/2 lg:flex",
            "h-16 w-5 flex-col items-center justify-center gap-0.5",
            "-right-px translate-x-1/2",
            "rounded-full border border-white/[0.1] bg-[#121826]",
            "text-white/45 shadow-[0_8px_24px_rgba(0,0,0,0.35)]",
            "backdrop-blur-sm transition-all duration-200 ease-out",
            "opacity-80 hover:w-[1.375rem] hover:border-white/20 hover:bg-[#1a2235] hover:text-white/90 hover:opacity-100",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:opacity-100",
            "active:scale-[0.97]",
            "group-hover/sidebar:opacity-100",
          )}
        >
          {isCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.25} />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.25} />
          )}
        </button>
      </motion.aside>

      {/* Mobile sidebar drawer */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="fixed inset-y-0 left-0 z-50 flex w-[min(100vw-3rem,18rem)] flex-col border-r border-white/[0.06] bg-[#0b0f1a] shadow-2xl lg:hidden"
            >
              <div className="flex items-center justify-end p-3">
                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(false)}
                  className="rounded-lg p-2 text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
                  aria-label={t("admin.layout.closeMenu")}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex min-h-0 flex-1 flex-col">
                <AdminSidebar
                  isCollapsed={false}
                  mobile
                  onNavigate={() => setIsSidebarOpen(false)}
                />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div
        className={`transition-[padding] duration-300 ease-in-out ${
          isCollapsed ? "lg:pl-20" : "lg:pl-72"
        }`}
      >
        <main className="p-4 sm:p-6 lg:p-8">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            className="mb-4 inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted lg:hidden"
            aria-label={t("admin.layout.openMenu")}
          >
            <Menu className="h-4 w-4" />
            {t("admin.layout.menu")}
          </button>
          {children}
        </main>
      </div>

      <HostAskChatPanel />
    </div>
  );
};

export default AdminLayout;
