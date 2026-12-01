import "./global.css";
import "./i18n";

import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { HelmetProvider } from "react-helmet-async";
import { store } from "@/store";
import AppRoutes from "./AppRoutes";
import { isClerkEnabled } from "@/lib/clerk";
import GuestLocaleSync from "@/components/GuestLocaleSync";
import ClerkRouterProvider from "@/components/auth/ClerkRouterProvider";

const queryClient = new QueryClient();

const AppShell = () => (
  <BrowserRouter>
    <GuestLocaleSync />
    {isClerkEnabled ? (
      <ClerkRouterProvider>
        <AppRoutes />
      </ClerkRouterProvider>
    ) : (
      <AppRoutes />
    )}
  </BrowserRouter>
);

const App = () => (
  <Provider store={store}>
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AppShell />
        </TooltipProvider>
      </QueryClientProvider>
    </HelmetProvider>
  </Provider>
);

createRoot(document.getElementById("root")!).render(<App />);
