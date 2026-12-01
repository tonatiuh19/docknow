import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, Instagram, Twitter, Globe } from "lucide-react";
import { FaTiktok } from "react-icons/fa6";
import DockNowLogo from "@/components/DockNowLogo";
import { useGuestLocale } from "@/i18n/useGuestLocale";

const Footer = () => {
  const { t, appLocale, setGuestLocale } = useGuestLocale();
  const platformLinks = [
    { href: "/", label: t("site.shell.footer.home") },
    { href: "/discover", label: t("site.shell.nav.discoverPorts") },
    { href: "/pricing", label: t("site.shell.nav.pricing") },
    { href: "/for-marinas", label: t("site.shell.footer.forMarinasPorts") },
    { href: "/become-a-member", label: t("site.shell.nav.listYourVenue") },
    { href: "/developers", label: t("site.shell.footer.partnerApi") },
  ];

  const accountLinks = [
    { href: "/reservations", label: t("site.shell.nav.myReservations") },
    { href: "/profile", label: t("site.shell.nav.profileSettings") },
  ];

  const legalLinks = [
    { href: "/help", label: t("site.shell.nav.helpCenter") },
    { href: "/terms", label: t("site.shell.footer.termsOfService") },
    { href: "/privacy", label: t("site.shell.footer.privacyPolicy") },
    { href: "/host/login", label: t("site.shell.footer.hostPortal") },
  ];

  const socialLinks = [
    {
      href: "https://www.instagram.com/docknowllc?igsh=MThzNWluZWI4bmd3aQ%3D%3D",
      icon: Instagram,
      label: "Instagram",
      isReactIcon: false,
    },
    {
      href: "https://www.tiktok.com/@docknowllc?_r=1&_t=ZS-94OTW15LmU8",
      icon: FaTiktok,
      label: "TikTok",
      isReactIcon: true,
    },
    {
      href: "https://x.com/docknowllc?s=11",
      icon: Twitter,
      label: "X",
      isReactIcon: false,
    },
  ];

  return (
    <footer className="bg-navy-950 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8">
          {/* Brand Section */}
          <div className="lg:col-span-2">
            <Link to="/" className="flex items-center space-x-2 mb-6">
              <div className="w-20 h-10 rounded-lg flex items-center justify-center overflow-hidden">
                <DockNowLogo className="h-10 w-20" />
              </div>
            </Link>
            <p className="text-navy-300 mb-6 max-w-sm">
              {t("site.shell.footer.tagline")}
            </p>
            <div className="space-y-3">
              <div className="flex items-center space-x-3 text-navy-300">
                <Mail className="w-4 h-4" />
                <span>support@docknow.com</span>
              </div>
              <div className="flex items-center space-x-3 text-navy-300">
                <Phone className="w-4 h-4" />
                <a
                  href="tel:+18007820464"
                  className="hover:text-white transition-colors"
                >
                  (800) 782-0464
                </a>
              </div>
              <div className="flex items-start space-x-3 text-navy-300">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                <span>
                  2717 West Coast Hwy. Suite C<br />
                  Newport Beach, CA 92663
                </span>
              </div>
            </div>
          </div>

          {/* Platform Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">{t("site.shell.footer.platform")}</h3>
            <ul className="space-y-3">
              {platformLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-navy-300 hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">{t("site.shell.footer.account")}</h3>
            <ul className="space-y-3">
              {accountLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-navy-300 hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal & Host Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">{t("site.shell.footer.legalHost")}</h3>
            <ul className="space-y-3">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-navy-300 hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Language & Newsletter */}
          <div>
            <h3 className="text-lg font-semibold mb-4">{t("site.shell.footer.stayConnected")}</h3>

            {/* Language Selector */}
            <div className="mb-6">
              {/* Toggles EN ⇄ ES (same as the navigation switcher). */}
              <button
                type="button"
                onClick={() => void setGuestLocale(appLocale === "es" ? "en" : "es")}
                aria-label={appLocale === "es" ? t("common.english") : t("common.spanish")}
                className="flex items-center space-x-2 bg-navy-900 hover:bg-navy-800 px-4 py-2 rounded-lg transition-colors duration-200"
              >
                <Globe className="w-4 h-4" />
                <span>{appLocale === "es" ? t("common.spanish") : t("common.english")}</span>
              </button>
            </div>

            {/* Social Links */}
            <div className="flex space-x-4">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 bg-navy-900 hover:bg-navy-800 rounded-lg flex items-center justify-center transition-colors duration-200"
                  aria-label={social.label}
                >
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-navy-800 mt-12 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="text-navy-400 text-sm">
              {t("site.shell.footer.copyright", { year: new Date().getFullYear() })}
            </div>
            <div className="flex items-center space-x-6 text-sm">
              <Link
                to="/developers"
                className="text-navy-400 hover:text-white transition-colors duration-200"
              >
                API
              </Link>
              <Link
                to="/privacy"
                className="text-navy-400 hover:text-white transition-colors duration-200"
              >
                {t("site.shell.footer.privacy")}
              </Link>
              <Link
                to="/terms"
                className="text-navy-400 hover:text-white transition-colors duration-200"
              >
                {t("site.shell.footer.terms")}
              </Link>
              <Link
                to="/account/delete"
                className="text-navy-900 hover:text-navy-600 transition-colors duration-300 text-xs"
                title={t("site.shell.footer.deleteAccount")}
              >
                {t("site.shell.footer.deleteAccount")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
