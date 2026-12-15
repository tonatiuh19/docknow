import React, { useEffect, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  MessagesSquare,
  LayoutDashboard,
  Calendar,
  DollarSign,
  Building2,
  Ship,
  ClipboardCheck,
  CheckSquare,
  Workflow,
  LifeBuoy,
  LogOut,
  User,
  Users,
  Palette,
  Check,
  ChevronsUpDown,
  ChevronDown,
  Sparkles,
  FileText,
  Megaphone,
  Anchor,
  Waves,
  TowerControl,
  Wrench,
  Warehouse,
  Sailboat,
  FolderOpen,
  type LucideIcon,
  FileSignature,
  Inbox,
  Puzzle,
  Receipt,
  ShipWheel,
  UsersRound,
  BedDouble,
  Boxes,
  ShoppingCart,
  UtensilsCrossed,
  ShieldCheck,
  PhoneCall,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { toPublicCdnUrl } from "@/lib/cdnUpload";
import DockNowLogo from "@/components/DockNowLogo";
import HostNotificationBell from "@/components/admin/HostNotificationBell";
import { AdminSidebarSkeleton } from "@/components/admin/AdminSkeletons";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logoutHost } from "@/store/slices/hostAuthSlice";
import { fetchHostNotifications } from "@/store/slices/hostNotificationsSlice";
import {
  fetchHostPortalMarinas,
  selectCanManageAnyPortalBranding,
  selectSelectedPortalMarina,
  setSelectedPortalMarinaId,
} from "@/store/slices/hostPortalSlice";
import {
  portalAccentGradient,
  resolvePortalBranding,
} from "@shared/hostPortalBranding";
import { useAppLocale } from "@/i18n/useAppLocale";
import type { AppLocale } from "@/i18n/localeStorage";

interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
}

interface NestedNavSection {
  id: string;
  name: string;
  icon: LucideIcon;
  children: NavItem[];
}

interface NavGroup {
  label: string;
  items?: NavItem[];
  nested?: NestedNavSection[];
}

interface AdminSidebarProps {
  isCollapsed: boolean;
  mobile?: boolean;
  onNavigate?: () => void;
}

function SidebarBrandHeader({
  isCollapsed,
  marinaName,
  logoUrl,
  hasCustomLogo,
}: {
  isCollapsed: boolean;
  marinaName: string;
  logoUrl: string | null;
  hasCustomLogo: boolean;
}) {
  const { t } = useAppLocale();

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3",
        isCollapsed && "flex justify-center p-2",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-3",
          isCollapsed && "flex-col gap-2",
        )}
      >
        <div
          className={cn(
            "flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-background/10 ring-1 ring-white/10",
            isCollapsed ? "h-10 w-10" : "h-12 w-12",
          )}
        >
          {hasCustomLogo && logoUrl ? (
            <img
              src={toPublicCdnUrl(logoUrl)}
              alt={`${marinaName} logo`}
              className="h-full w-full object-contain p-1.5"
            />
          ) : (
            <DockNowLogo className={isCollapsed ? "h-8 w-8" : "h-10 w-10"} />
          )}
        </div>

        {!isCollapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {hasCustomLogo ? marinaName : "DockNow"}
            </p>
            <p className="truncate text-[11px] text-white/50">
              {hasCustomLogo ? t("common.hostPortal") : t("common.hostDashboard")}
            </p>
          </div>
        )}
      </div>

      {hasCustomLogo && !isCollapsed && (
        <div className="mt-3 flex items-center justify-center gap-1.5 border-t border-white/[0.06] pt-2.5">
          <DockNowLogo className="h-3.5 w-3.5 opacity-70" />
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/40">
            {t("common.poweredBy")}
          </span>
        </div>
      )}

      {hasCustomLogo && isCollapsed && (
        <div className="mt-2 flex justify-center" title={t("common.poweredBy")}>
          <DockNowLogo className="h-3 w-3 opacity-50" />
        </div>
      )}
    </div>
  );
}

function MarinaPicker({ isCollapsed }: { isCollapsed: boolean }) {
  const { t } = useAppLocale();
  const dispatch = useAppDispatch();
  const marinas = useAppSelector((state) => state.hostPortal.marinas);
  const selectedMarina = useAppSelector(selectSelectedPortalMarina);
  const [open, setOpen] = React.useState(false);

  if (marinas.length <= 1) {
    if (!selectedMarina || isCollapsed) return null;
    return (
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-white/40">
          {t("common.activeMarina")}
        </p>
        <p className="truncate text-sm font-medium text-white/90">
          {selectedMarina.name}
        </p>
      </div>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.07]",
            isCollapsed && "justify-center px-2",
          )}
          title={isCollapsed ? selectedMarina?.name : undefined}
        >
          <Sparkles className="h-4 w-4 shrink-0 text-white/50" />
          {!isCollapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-medium uppercase tracking-wider text-white/40">
                  {t("common.activeMarina")}
                </p>
                <p className="truncate text-sm font-medium text-white">
                  {selectedMarina?.name ?? t("common.selectMarina")}
                </p>
              </div>
              <ChevronsUpDown className="h-4 w-4 shrink-0 text-white/40" />
            </>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder={t("common.searchMarinas")} />
          <CommandList>
            <CommandEmpty>{t("common.noMarinaFound")}</CommandEmpty>
            <CommandGroup>
              {marinas.map((marina) => (
                <CommandItem
                  key={marina.id}
                  value={`${marina.id} ${marina.name} ${marina.city ?? ""}`}
                  onSelect={() => {
                    dispatch(setSelectedPortalMarinaId(marina.id));
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      selectedMarina?.id === marina.id
                        ? "opacity-100"
                        : "opacity-0",
                    )}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{marina.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[marina.city, marina.state].filter(Boolean).join(", ")}
                    </p>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

const NAV_SCROLL_KEY = "docknow.admin.sidebarScroll";

function SidebarNav({
  groups,
  isCollapsed,
  accentColor,
  isActive,
  onNavigate,
}: {
  groups: NavGroup[];
  isCollapsed: boolean;
  accentColor: string;
  isActive: (path: string) => boolean;
  onNavigate?: () => void;
}) {
  const [openSections, setOpenSections] = React.useState<Record<string, boolean>>(
    {},
  );

  const location = useLocation();

  React.useEffect(() => {
    const next: Record<string, boolean> = {};
    for (const group of groups) {
      for (const section of group.nested || []) {
        if (
          section.children.some(
            (child) =>
              location.pathname === child.href ||
              location.pathname.startsWith(`${child.href}/`),
          )
        ) {
          next[section.id] = true;
        }
      }
    }
    if (Object.keys(next).length > 0) {
      setOpenSections((prev) => ({ ...prev, ...next }));
    }
  }, [groups, location.pathname]);

  // The sidebar remounts on every admin page: restore the previous scroll
  // offset, then make sure the active item is visible (never hidden below
  // the fold or under the language switcher).
  const navRef = React.useRef<HTMLElement | null>(null);
  React.useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    try {
      const saved = Number(sessionStorage.getItem(NAV_SCROLL_KEY));
      if (Number.isFinite(saved)) nav.scrollTop = saved;
    } catch {
      /* ignore */
    }
    const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
    if (!active) return;
    const navBox = nav.getBoundingClientRect();
    const box = active.getBoundingClientRect();
    if (box.top < navBox.top || box.bottom > navBox.bottom) {
      active.scrollIntoView({ block: "center" });
    }
  }, [location.pathname, openSections]);

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderLink = (item: NavItem, opts?: { nested?: boolean }) => {
    const active = isActive(item.href);
    return (
      <Link
        key={item.href}
        to={item.href}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
        title={isCollapsed ? item.name : undefined}
        className={cn(
          "group relative flex items-center gap-3 rounded-xl text-sm font-medium transition-all",
          opts?.nested ? "px-3 py-2" : "px-3 py-2.5",
          active
            ? "text-white shadow-lg"
            : "text-white/55 hover:bg-white/[0.06] hover:text-white",
          isCollapsed && "justify-center px-2",
        )}
        style={
          active
            ? {
                background: portalAccentGradient(accentColor),
                boxShadow: `0 8px 24px ${accentColor}40`,
              }
            : undefined
        }
      >
        <item.icon
          className={cn(
            "shrink-0",
            opts?.nested ? "h-4 w-4" : "h-[18px] w-[18px]",
            active ? "text-white" : "text-white/50 group-hover:text-white/80",
          )}
        />
        {!isCollapsed && <span className="truncate">{item.name}</span>}
        {isCollapsed && (
          <div className="pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-lg border border-white/10 bg-[#121826] px-3 py-1.5 text-xs text-white opacity-0 shadow-xl transition-opacity group-hover:opacity-100">
            {item.name}
          </div>
        )}
      </Link>
    );
  };

  return (
    <nav
      ref={navRef}
      onScroll={(e) => {
        try {
          sessionStorage.setItem(NAV_SCROLL_KEY, String(e.currentTarget.scrollTop));
        } catch {
          /* ignore */
        }
      }}
      className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-2 scrollbar-hide"
    >
      {groups.map((group) => (
        <div key={group.label}>
          {!isCollapsed && (
            <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">
              {group.label}
            </p>
          )}
          <div className="space-y-1">
            {(group.items || []).map((item) => renderLink(item))}

            {(group.nested || []).map((section) => {
              const childActive = section.children.some((c) => isActive(c.href));
              const open = openSections[section.id] ?? childActive;

              if (isCollapsed) {
                return (
                  <div key={section.id} className="space-y-1">
                    {section.children.map((child) => renderLink(child))}
                  </div>
                );
              }

              return (
                <div key={section.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      childActive
                        ? "text-white"
                        : "text-white/55 hover:bg-white/[0.06] hover:text-white",
                    )}
                  >
                    <section.icon
                      className={cn(
                        "h-[18px] w-[18px] shrink-0",
                        childActive ? "text-white" : "text-white/50",
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate text-left">
                      {section.name}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-white/40 transition-transform",
                        open && "rotate-180",
                      )}
                    />
                  </button>
                  {open && (
                    <div className="ml-3 space-y-0.5 border-l border-white/10 pl-2">
                      {section.children.map((child) =>
                        renderLink(child, { nested: true }),
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function getHostInitials(fullName?: string | null): string {
  if (!fullName?.trim()) return "H";
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
}

function LanguageSwitcher({
  isCollapsed,
  mobile,
}: {
  isCollapsed: boolean;
  mobile?: boolean;
}) {
  const { t, appLocale, setAppLocale } = useAppLocale();
  const locales: AppLocale[] = ["en", "es"];

  const handleLocaleChange = async (locale: AppLocale) => {
    if (locale === appLocale) return;
    try {
      await setAppLocale(locale);
    } catch {
      toast.error(t("errors.localeSaveFailed"));
    }
  };

  if (isCollapsed && !mobile) {
    return (
      <div className="flex shrink-0 flex-col gap-1 px-3 pb-2">
        {locales.map((locale) => (
          <button
            key={locale}
            type="button"
            onClick={() => void handleLocaleChange(locale)}
            title={locale === "en" ? t("common.english") : t("common.spanish")}
            className={cn(
              "rounded-lg px-2 py-1.5 text-[10px] font-bold uppercase transition-colors",
              appLocale === locale
                ? "bg-white/10 text-white"
                : "text-white/40 hover:bg-white/[0.06] hover:text-white/70",
            )}
          >
            {locale}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="shrink-0 px-3 pb-2 pt-1">
      <p className="mb-1.5 px-1 text-[10px] font-medium uppercase tracking-wider text-white/40">
        {t("common.language")}
      </p>
      <div className="flex gap-1 rounded-xl border border-white/[0.08] bg-white/[0.02] p-1">
        {locales.map((locale) => (
          <button
            key={locale}
            type="button"
            onClick={() => void handleLocaleChange(locale)}
            className={cn(
              "flex-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors",
              appLocale === locale
                ? "bg-white/10 text-white"
                : "text-white/50 hover:text-white/80",
            )}
          >
            {locale === "en" ? t("common.english") : t("common.spanish")}
          </button>
        ))}
      </div>
    </div>
  );
}

function SidebarUserFooter({
  isCollapsed,
  mobile,
  onLogout,
}: {
  isCollapsed: boolean;
  mobile?: boolean;
  onLogout: () => void;
}) {
  const { t } = useAppLocale();
  const { host } = useAppSelector((state) => state.hostAuth);
  const selectedMarina = useAppSelector(selectSelectedPortalMarina);
  const initials = getHostInitials(host?.full_name);

  const roleKey = selectedMarina?.host_role;
  const roleLabel =
    roleKey === "primary" ||
    roleKey === "manager" ||
    roleKey === "staff"
      ? t(`admin.roles.${roleKey}`)
      : t("admin.roles.host");

  const userCard = (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.02]",
        isCollapsed && !mobile && "mx-auto w-fit",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-3 p-3",
          isCollapsed && !mobile && "flex-col gap-2 p-2",
        )}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-sm font-semibold tracking-wide text-white">
          {initials}
        </div>

        {(!isCollapsed || mobile) && (
          <>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {host?.full_name ?? t("admin.roles.host")}
              </p>
              <p className="truncate text-xs text-white/45">{roleLabel}</p>
            </div>
            <HostNotificationBell variant="sidebar" />
          </>
        )}

        {isCollapsed && !mobile && (
          <HostNotificationBell variant="sidebar" compact />
        )}
      </div>

      {(!isCollapsed || mobile) && (
        <>
          <div className="border-t border-white/[0.06]" />
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 px-3 py-2.5 text-sm font-medium text-white/50 transition-colors hover:bg-white/[0.04] hover:text-white"
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            {t("common.signOut")}
          </button>
        </>
      )}
    </div>
  );

  if (isCollapsed && !mobile) {
    return (
      <div className="shrink-0 p-3">
        {userCard}
        <button
          type="button"
          onClick={onLogout}
          title={t("common.signOut")}
          className="mt-2 flex w-full items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.02] p-2.5 text-white/50 transition-colors hover:bg-white/[0.04] hover:text-white"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>
    );
  }

  return (
    <div className={cn("shrink-0 p-3", mobile && "border-t border-white/[0.06]")}>
      {userCard}
    </div>
  );
}

export default function AdminSidebar({
  isCollapsed,
  mobile = false,
  onNavigate,
}: AdminSidebarProps) {
  const { t } = useAppLocale();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { host } = useAppSelector((state) => state.hostAuth);
  const { loading } = useAppSelector((state) => state.hostPortal);
  const selectedMarina = useAppSelector(selectSelectedPortalMarina);
  const canManageBranding = useAppSelector(selectCanManageAnyPortalBranding);

  useEffect(() => {
    if (host) {
      dispatch(fetchHostPortalMarinas());
      dispatch(fetchHostNotifications());
    }
  }, [dispatch, host]);

  const branding = useMemo(
    () => resolvePortalBranding(selectedMarina ?? {}),
    [selectedMarina],
  );

  const navGroups = useMemo<NavGroup[]>(
    () => [
      {
        label: t("admin.nav.insights"),
        items: [
          {
            name: t("admin.nav.dashboard"),
            href: "/admin/dashboard",
            icon: LayoutDashboard,
          },
          {
            name: t("admin.nav.reports"),
            href: "/admin/reports",
            icon: FileText,
          },
        ],
      },
      {
        label: t("admin.nav.growth"),
        items: [
          {
            name: t("admin.nav.marketing"),
            href: "/admin/marketing",
            icon: Megaphone,
          },
        ],
      },
      {
        label: t("admin.nav.operations"),
        items: [
          {
            name: t("admin.nav.calendarBookings"),
            href: "/admin/bookings",
            icon: Calendar,
          },
          {
            name: t("admin.nav.requests"),
            href: "/admin/requests",
            icon: Inbox,
          },
          {
            name: t("admin.nav.conversations"),
            href: "/admin/conversations",
            icon: MessagesSquare,
          },
          { name: t("admin.nav.clients"), href: "/admin/clients", icon: Users },
          {
            name: t("admin.nav.vessels"),
            href: "/admin/vessels",
            icon: ShipWheel,
          },
          {
            name: t("admin.nav.contracts"),
            href: "/admin/contracts",
            icon: FileSignature,
          },
          {
            name: t("admin.nav.invoicing"),
            href: "/admin/invoicing",
            icon: Receipt,
          },
          {
            name: t("admin.nav.payments"),
            href: "/admin/payments",
            icon: DollarSign,
          },
          {
            name: t("admin.nav.preCheckout"),
            href: "/admin/pre-checkout",
            icon: ClipboardCheck,
          },
          {
            name: t("admin.nav.tasks"),
            href: "/admin/tasks",
            icon: CheckSquare,
          },
          {
            name: t("admin.nav.staff"),
            href: "/admin/staff",
            icon: UsersRound,
          },
          {
            name: t("admin.nav.reminderFlows"),
            href: "/admin/reminder-flows",
            icon: Workflow,
          },
          {
            name: t("admin.nav.supportTickets"),
            href: "/admin/support",
            icon: LifeBuoy,
          },
          // DockNow staff only: verify owners claiming directory listings.
          ...(host?.is_platform_admin
            ? [
                { name: t("admin.nav.marinaClaims"), href: "/admin/marina-claims", icon: ShieldCheck },
                { name: t("admin.nav.phoneLines"), href: "/admin/support/phone-lines", icon: PhoneCall },
              ]
            : []),
        ],
      },
      {
        label: t("admin.nav.hospitality"),
        items: [
          {
            name: t("admin.nav.pos"),
            href: "/admin/pos",
            icon: ShoppingCart,
          },
          {
            name: t("admin.nav.restaurant"),
            href: "/admin/restaurant",
            icon: UtensilsCrossed,
          },
          {
            name: t("admin.nav.hotel"),
            href: "/admin/hotel",
            icon: BedDouble,
          },
          {
            name: t("admin.nav.inventory"),
            href: "/admin/inventory",
            icon: Boxes,
          },
        ],
      },
      {
        label: t("admin.nav.myMarinaSection"),
        nested: [
          {
            id: "marina",
            name: t("admin.nav.marinaGroup"),
            icon: Building2,
            children: [
              {
                name: t("admin.nav.myMarina.pricing"),
                href: "/admin/marina/pricing",
                icon: DollarSign,
              },
              {
                name: t("admin.nav.berths"),
                href: "/admin/slips",
                icon: Ship,
              },
              {
                name: t("admin.nav.berthPlanner"),
                href: "/admin/berth-planner",
                icon: Puzzle,
              },
              {
                name: t("admin.nav.myMarina.docks"),
                href: "/admin/marina/docks",
                icon: Anchor,
              },
              {
                name: t("admin.nav.myMarina.utilities"),
                href: "/admin/marina/utilities",
                icon: Waves,
              },
              {
                name: t("admin.nav.myMarina.towers"),
                href: "/admin/marina/towers",
                icon: TowerControl,
              },
              {
                name: t("admin.nav.myMarina.services"),
                href: "/admin/marina/services",
                icon: Wrench,
              },
              {
                name: t("admin.nav.myMarina.facilities"),
                href: "/admin/marina/facilities",
                icon: Warehouse,
              },
              {
                name: t("admin.nav.myMarina.nauticClub"),
                href: "/admin/marina/nautic-club",
                icon: Sailboat,
              },
            ],
          },
          {
            id: "documents",
            name: t("admin.nav.documentsGroup"),
            icon: FileText,
            children: [
              {
                name: t("admin.nav.documents.guestReview"),
                href: "/admin/documents/guest-review",
                icon: ClipboardCheck,
              },
              {
                name: t("admin.nav.documents.library"),
                href: "/admin/documents/library",
                icon: FolderOpen,
              },
            ],
          },
        ],
      },
      {
        label: t("admin.nav.administration"),
        items: [
          {
            name: t("admin.nav.marinaManagement"),
            href: "/admin/marinas",
            icon: Building2,
          },
          {
            name: t("admin.nav.hostManagement"),
            href: "/admin/hosts",
            icon: User,
          },
          ...(canManageBranding
            ? [
                {
                  name: t("admin.nav.portalBranding"),
                  href: "/admin/portal-branding",
                  icon: Palette,
                },
              ]
            : []),
        ],
      },
    ],
    [t, canManageBranding, host?.is_platform_admin],
  );

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const handleLogout = async () => {
    await dispatch(logoutHost());
    navigate("/host/login");
  };

  if (loading && !selectedMarina) {
    return <AdminSidebarSkeleton collapsed={isCollapsed} mobile={mobile} />;
  }

  const marinaName = selectedMarina?.name ?? "DockNow";

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-3 p-3 pt-4">
        <SidebarBrandHeader
          isCollapsed={isCollapsed && !mobile}
          marinaName={marinaName}
          logoUrl={branding.logoUrl}
          hasCustomLogo={branding.hasCustomLogo}
        />

        <MarinaPicker isCollapsed={isCollapsed && !mobile} />
      </div>

      <SidebarNav
        groups={navGroups}
        isCollapsed={isCollapsed && !mobile}
        accentColor={branding.accentColor}
        isActive={isActive}
        onNavigate={onNavigate}
      />

      <LanguageSwitcher isCollapsed={isCollapsed && !mobile} mobile={mobile} />

      <SidebarUserFooter
        isCollapsed={isCollapsed && !mobile}
        mobile={mobile}
        onLogout={handleLogout}
      />
    </div>
  );
}
