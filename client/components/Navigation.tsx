import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Menu,
  X,
  Anchor,
  Search,
  Calendar,
  User,
  LogOut,
  LifeBuoy,
  Tag,
  Building2,
  PlusCircle,
  MessagesSquare,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { logout } from "@/store/slices/authSlice";
import SignInModal from "@/components/SignInModal";
import DockNowLogo from "@/components/DockNowLogo";
import NotificationBell from "@/components/NotificationBell";
import GuestMessagesButton from "@/components/conversations/GuestMessagesButton";
import { fetchUserNotifications } from "@/store/slices/notificationsSlice";
import { isClerkEnabled } from "@/lib/clerk";
import GuestSignOutItem from "@/components/GuestSignOutItem";
import GuestSignOutButton from "@/components/GuestSignOutButton";
import { markGuestIntentionalLogout } from "@/utils/guestSessionLogout";
import { useGuestLocale } from "@/i18n/useGuestLocale";
import type { AppLocale } from "@/i18n/localeStorage";
import { cn } from "@/lib/utils";

function GuestLanguageSwitcher({
  className,
  compact,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { t, appLocale, setGuestLocale } = useGuestLocale();
  const locales: AppLocale[] = ["en", "es"];

  if (compact) {
    return (
      <div className={cn("flex gap-0.5 rounded-lg border border-white/10 p-0.5", className)}>
        {locales.map((locale) => (
          <button
            key={locale}
            type="button"
            onClick={() => void setGuestLocale(locale)}
            title={locale === "en" ? t("common.english") : t("common.spanish")}
            className={cn(
              "rounded-md px-2 py-1 text-[10px] font-bold uppercase transition-colors",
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
    <div className={cn("px-2 py-1", className)}>
      <p className="mb-1.5 px-1 text-[10px] font-medium uppercase tracking-wider text-white/40">
        {t("common.language")}
      </p>
      <div className="flex gap-1 rounded-xl border border-white/[0.08] bg-white/[0.02] p-1">
        {locales.map((locale) => (
          <button
            key={locale}
            type="button"
            onClick={() => void setGuestLocale(locale)}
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

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showSignInModal, setShowSignInModal] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const { t } = useGuestLocale();
  const showGuestLanguageSwitcher =
    !location.pathname.startsWith("/admin") &&
    !location.pathname.startsWith("/host");

  const handleSignOut = () => {
    markGuestIntentionalLogout();
    dispatch(logout());
    setShowSignInModal(false);
    setIsOpen(false);
    navigate("/discover", { replace: true });
  };

  const getUserInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchUserNotifications());
    }
  }, [dispatch, isAuthenticated]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navItems = [
    { href: "/discover", label: t("site.shell.nav.discoverPorts"), icon: Search },
    { href: "/pricing", label: t("site.shell.nav.pricing"), icon: Tag },
    { href: "/for-marinas", label: t("site.shell.nav.forMarinas"), icon: Building2 },
    { href: "/become-a-member", label: t("site.shell.nav.listYourVenue"), icon: PlusCircle },
    ...(isAuthenticated && user
      ? [
          { href: "/reservations", label: t("site.shell.nav.myReservations"), icon: Calendar },
          { href: "/messages", label: t("site.shell.nav.messages"), icon: MessagesSquare },
        ]
      : []),
  ];

  const isActive = (path: string) => location.pathname === path;

  // Pages with dark hero images where transparent navbar works; all others need dark navbar immediately
  const hasDarkHero =
    location.pathname === "/" || location.pathname.startsWith("/discover");

  const isDark = hasDarkHero ? scrolled : true;

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isDark
          ? "bg-navy-950/80 backdrop-blur-lg border-b border-white/10 py-2"
          : "bg-transparent py-4"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 group">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="w-20 h-10 rounded-xl flex items-center justify-center overflow-hidden"
            >
              <DockNowLogo className="h-10 w-20" />
            </motion.div>
          </Link>

          {/* Desktop Navigation - center */}
          <div className="hidden md:flex items-center justify-center space-x-1">
            {navItems.filter((item) => item.href !== "/messages").map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className={`relative flex items-center space-x-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive(item.href)
                    ? "text-white"
                    : "text-navy-100 hover:text-white hover:bg-white/5"
                }`}
              >
                {isActive(item.href) && (
                  <motion.div
                    layoutId="nav-pill-center"
                    className="absolute inset-0 bg-white/10 rounded-xl"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <item.icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            ))}
          </div>

          {/* Right Side Actions */}
          <div className="hidden md:flex items-center space-x-3">
            {showGuestLanguageSwitcher ? (
              <GuestLanguageSwitcher compact />
            ) : null}
            {isAuthenticated && user ? (
              <>
                <GuestMessagesButton />
                <NotificationBell isDark />
                <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="flex items-center space-x-2 text-navy-100 hover:text-white hover:bg-white/5 rounded-xl px-3"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-gradient-ocean text-white text-sm font-semibold">
                        {getUserInitials(user.full_name)}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56 bg-navy-950/95 backdrop-blur-xl border-white/10 text-white"
                >
                  <div className="px-2 py-1.5 text-sm">
                    <p className="font-medium">{user.full_name}</p>
                    <p className="text-xs text-navy-200">{user.email}</p>
                  </div>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem asChild className="cursor-pointer">
                    <Link
                      to="/reservations"
                      className="flex items-center text-navy-100 hover:text-white hover:bg-white/5"
                    >
                      <Calendar className="w-4 h-4 mr-2" />
                      {t("site.shell.nav.myReservations")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer">
                    <Link
                      to="/profile"
                      className="flex items-center text-navy-100 hover:text-white hover:bg-white/5"
                    >
                      <User className="w-4 h-4 mr-2" />
                      {t("site.shell.nav.profileSettings")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer">
                    <Link
                      to="/help"
                      className="flex items-center text-navy-100 hover:text-white hover:bg-white/5"
                    >
                      <LifeBuoy className="w-4 h-4 mr-2" />
                      {t("site.shell.nav.helpCenter")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/10" />
                  {isClerkEnabled ? (
                    <GuestSignOutItem />
                  ) : (
                    <DropdownMenuItem
                      onClick={handleSignOut}
                      className="cursor-pointer text-red-400 hover:text-red-300 hover:bg-white/5"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      {t("site.shell.nav.signOut")}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              </>
            ) : (
              <Button
                onClick={() => setShowSignInModal(true)}
                className="bg-gradient-ocean hover:shadow-glow text-white border-none rounded-xl px-6 transition-all duration-300 hover:scale-105 active:scale-95"
              >
                {t("site.shell.nav.signIn")}
              </Button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 text-white hover:bg-white/5 rounded-xl"
              aria-label={isOpen ? t("site.shell.nav.closeMenu") : t("site.shell.nav.openMenu")}
            >
              {isOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="md:hidden mt-2 rounded-2xl overflow-hidden border border-white/10 bg-navy-950/95 backdrop-blur-xl shadow-2xl"
            >
              <div className="px-2 pt-2 pb-3 space-y-1">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    to={item.href}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-base font-medium transition-all duration-200 ${
                      isActive(item.href)
                        ? "bg-white/10 text-white"
                        : "text-navy-100 hover:text-white hover:bg-white/5"
                    }`}
                    onClick={() => setIsOpen(false)}
                  >
                    <item.icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </Link>
                ))}

                {showGuestLanguageSwitcher ? (
                  <div className="px-2 pt-2">
                    <GuestLanguageSwitcher />
                  </div>
                ) : null}

                <div className="flex flex-col space-y-2 pt-4 mt-2 border-t border-white/5">
                  {isAuthenticated && user ? (
                    <>
                      <div className="px-4 py-2 border-b border-white/5">
                        <p className="text-sm font-semibold text-white">
                          {user.full_name}
                        </p>
                        <p className="text-xs text-navy-200">{user.email}</p>
                      </div>
                      {isClerkEnabled ? (
                        <GuestSignOutButton
                          className="justify-start text-red-400 hover:text-red-300 hover:bg-white/5 rounded-xl w-full"
                          onDone={() => setIsOpen(false)}
                        />
                      ) : (
                        <Button
                          variant="ghost"
                          onClick={() => {
                            handleSignOut();
                            setIsOpen(false);
                          }}
                          className="justify-start text-red-400 hover:text-red-300 hover:bg-white/5 rounded-xl"
                        >
                          <LogOut className="w-4 h-4 mr-3" />
                          {t("site.shell.nav.signOut")}
                        </Button>
                      )}
                    </>
                  ) : (
                    <>
                      <Link
                        to="/help"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center space-x-3 px-4 py-3 rounded-xl text-base font-medium text-navy-100 hover:text-white hover:bg-white/5"
                      >
                        <LifeBuoy className="w-5 h-5" />
                        <span>{t("site.shell.nav.helpCenter")}</span>
                      </Link>
                      <Button
                        onClick={() => {
                          setShowSignInModal(true);
                          setIsOpen(false);
                        }}
                        className="bg-gradient-ocean text-white border-none rounded-xl py-6 mt-2"
                      >
                        {t("site.shell.nav.signIn")}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Sign In Modal */}
      <SignInModal
        isOpen={showSignInModal}
        onClose={() => setShowSignInModal(false)}
        onSuccess={() => setShowSignInModal(false)}
        returnTo={`${location.pathname}${location.search}`}
      />
    </nav>
  );
};

export default Navigation;
