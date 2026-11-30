import { ReactNode, useEffect } from "react";
import i18n from "@/i18n";
import { resolveGuestAppLocale } from "@/i18n/localeStorage";
import Navigation from "./Navigation";
import Footer from "./Footer";

interface LayoutProps {
  children: ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  useEffect(() => {
    const guestLocale = resolveGuestAppLocale();
    if (i18n.language !== guestLocale) {
      void i18n.changeLanguage(guestLocale);
    }
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>{children}</main>
      <Footer />
    </div>
  );
};

export default Layout;
