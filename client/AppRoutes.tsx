import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { restoreScroll, takeReturnScroll } from "@/lib/authReturn";
import Index from "./pages/Index";

const ScrollToTop = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    // Coming back from the sign-in page: same spot as before, not the top.
    const y = takeReturnScroll(`${pathname}${search}`);
    if (y != null) restoreScroll(y);
    else window.scrollTo({ top: 0, behavior: "instant" });
    // Path changes only (filters / tabs in the query must not jump to the top).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  return null;
};
import Discover from "./pages/Discover";
import MarinaDetail from "./pages/MarinaDetail";
import Reservations from "./pages/Reservations";
import ReservationConversation from "./pages/ReservationConversation";
import ReservationArrival from "./pages/ReservationArrival";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import AuthGuard from "./components/AuthGuard";
import HostLogin from "./pages/HostLogin";
import HostAuthGuard from "./components/admin/HostAuthGuard";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminBookings from "@/pages/admin/Bookings";
import AdminPayments from "./pages/admin/Payments";
import AdminMarinas from "./pages/admin/Marinas";
import AdminSlips from "./pages/admin/Slips";
import MarinaPricingPage from "./pages/admin/marina/MarinaPricingPage";
import MarinaDocksPage from "./pages/admin/marina/MarinaDocksPage";
import MarinaUtilitiesPage from "./pages/admin/marina/MarinaUtilitiesPage";
import MarinaTowersPage from "./pages/admin/marina/MarinaTowersPage";
import MarinaServicesPage from "./pages/admin/marina/MarinaServicesPage";
import MarinaFacilitiesPage from "./pages/admin/marina/MarinaFacilitiesPage";
import MarinaNauticClubPage from "./pages/admin/marina/MarinaNauticClubPage";
import GuestDocumentReviewPage from "./pages/admin/documents/GuestDocumentReviewPage";
import DocumentsLibraryPage from "./pages/admin/documents/DocumentsLibraryPage";
import AdminHosts from "./pages/admin/Hosts";
import AdminPreCheckout from "./pages/admin/PreCheckout";
import BecomeHost from "./pages/BecomeHost";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import ForMarinas from "./pages/ForMarinas";
import Pricing from "./pages/Pricing";
import DeleteAccount from "./pages/DeleteAccount";
import Help from "./pages/Help";
import ApiDevelopers from "./pages/ApiDevelopers";
import AdminSupportTickets from "./pages/admin/SupportTickets";
import AdminSupportPhoneLines from "./pages/admin/SupportPhoneLines";
import Support from "./pages/Support";
import { SupportLauncher } from "@/components/support/SupportLauncher";
import AdminTasks from "./pages/admin/Tasks";
import AdminReminderFlows from "./pages/admin/ReminderFlows";
import AdminClients from "./pages/admin/Clients";
import AdminClientDetail from "./pages/admin/ClientDetail";
import AdminVessels from "./pages/admin/Vessels";
import AdminVesselDetail from "./pages/admin/VesselDetail";
import AdminBerthRequests from "./pages/admin/BerthRequests";
import AdminInvoicing from "./pages/admin/Invoicing";
import AdminInvoicePrint from "./pages/admin/InvoicePrint";
import AdminBerthPlanner from "./pages/admin/BerthPlanner";
import AdminStaff from "./pages/admin/Staff";
import AdminContracts from "./pages/admin/Contracts";
import AdminContractDetail from "./pages/admin/ContractDetail";
import AdminInventory from "./pages/admin/Inventory";
import AdminRestaurant from "./pages/admin/Restaurant";
import AdminPos from "./pages/admin/Pos";
import AdminHotel from "./pages/admin/Hotel";
import AdminConversations from "./pages/admin/Conversations";
import AdminMarinaClaims from "./pages/admin/MarinaClaims";
import Messages from "./pages/Messages";
import PortalBranding from "./pages/admin/PortalBranding";
import AdminReports from "./pages/admin/Reports";
import AdminMarketing from "./pages/admin/Marketing";
import McpConsent from "./pages/admin/McpConsent";
import SignInPage from "./pages/SignInPage";
import SsoCallback from "./pages/SsoCallback";

const AppRoutes = () => (
  <>
    <ScrollToTop />
    <SupportLauncher />
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Index />} />
      <Route path="/discover" element={<Discover />} />
      <Route path="/discover/:slug" element={<MarinaDetail />} />
      <Route path="/become-a-member" element={<BecomeHost />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/for-marinas" element={<ForMarinas />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/help" element={<Help />} />
      <Route path="/support" element={<Support />} />
      <Route path="/developers" element={<ApiDevelopers />} />
      <Route path="/sign-in" element={<SignInPage />} />
      <Route path="/sign-up" element={<SignInPage intent="signup" />} />
      <Route path="/sso-callback" element={<SsoCallback />} />

      {/* User Protected Routes */}
      <Route
        path="/reservations"
        element={
          <AuthGuard>
            <Reservations />
          </AuthGuard>
        }
      />
      <Route
        path="/messages"
        element={
          <AuthGuard>
            <Messages />
          </AuthGuard>
        }
      />
      <Route
        path="/messages/:conversationId"
        element={
          <AuthGuard>
            <Messages />
          </AuthGuard>
        }
      />
      <Route
        path="/reservations/:reservationId/conversation"
        element={
          <AuthGuard>
            <ReservationConversation />
          </AuthGuard>
        }
      />
      <Route
        path="/reservations/:reservationId/arrival"
        element={
          <AuthGuard>
            <ReservationArrival />
          </AuthGuard>
        }
      />
      <Route
        path="/profile"
        element={
          <AuthGuard>
            <Profile />
          </AuthGuard>
        }
      />
      <Route path="/account/delete" element={<DeleteAccount />} />

      {/* Host/Admin Routes */}
      <Route path="/host/login" element={<HostLogin />} />
      <Route
        path="/admin/dashboard"
        element={
          <HostAuthGuard>
            <AdminDashboard />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <HostAuthGuard>
            <AdminReports />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/ask"
        element={
          <HostAuthGuard>
            <Navigate to="/admin/dashboard" replace />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/mcp-consent"
        element={
          <HostAuthGuard>
            <McpConsent />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/marketing"
        element={
          <HostAuthGuard>
            <AdminMarketing />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/bookings"
        element={
          <HostAuthGuard>
            <AdminBookings />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/vessels/:boatId"
        element={
          <HostAuthGuard>
            <AdminVesselDetail />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/vessels"
        element={
          <HostAuthGuard>
            <AdminVessels />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/requests"
        element={
          <HostAuthGuard>
            <AdminBerthRequests />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/invoicing/:publicId/print"
        element={
          <HostAuthGuard>
            <AdminInvoicePrint />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/invoicing"
        element={
          <HostAuthGuard>
            <AdminInvoicing />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/berth-planner"
        element={
          <HostAuthGuard>
            <AdminBerthPlanner />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/staff"
        element={
          <HostAuthGuard>
            <AdminStaff />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/contracts/:publicId"
        element={
          <HostAuthGuard>
            <AdminContractDetail />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/contracts"
        element={
          <HostAuthGuard>
            <AdminContracts />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/inventory"
        element={
          <HostAuthGuard>
            <AdminInventory />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/restaurant"
        element={
          <HostAuthGuard>
            <AdminRestaurant />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/pos"
        element={
          <HostAuthGuard>
            <AdminPos />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/marina-claims"
        element={
          <HostAuthGuard>
            <AdminMarinaClaims />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/conversations"
        element={
          <HostAuthGuard>
            <AdminConversations />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/conversations/:conversationId"
        element={
          <HostAuthGuard>
            <AdminConversations />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/hotel"
        element={
          <HostAuthGuard>
            <AdminHotel />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/clients/:userId"
        element={
          <HostAuthGuard>
            <AdminClientDetail />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/clients"
        element={
          <HostAuthGuard>
            <AdminClients />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/payments"
        element={
          <HostAuthGuard>
            <AdminPayments />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/marinas"
        element={
          <HostAuthGuard>
            <AdminMarinas />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/marina/pricing"
        element={
          <HostAuthGuard>
            <MarinaPricingPage />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/marina/docks"
        element={
          <HostAuthGuard>
            <MarinaDocksPage />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/marina/utilities"
        element={
          <HostAuthGuard>
            <MarinaUtilitiesPage />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/marina/towers"
        element={
          <HostAuthGuard>
            <MarinaTowersPage />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/marina/services"
        element={
          <HostAuthGuard>
            <MarinaServicesPage />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/marina/facilities"
        element={
          <HostAuthGuard>
            <MarinaFacilitiesPage />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/marina/nautic-club"
        element={
          <HostAuthGuard>
            <MarinaNauticClubPage />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/documents/guest-review"
        element={
          <HostAuthGuard>
            <GuestDocumentReviewPage />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/documents/library"
        element={
          <HostAuthGuard>
            <DocumentsLibraryPage />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/slips"
        element={
          <HostAuthGuard>
            <AdminSlips />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/hosts"
        element={
          <HostAuthGuard>
            <AdminHosts />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/pre-checkout"
        element={
          <HostAuthGuard>
            <AdminPreCheckout />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/tasks"
        element={
          <HostAuthGuard>
            <AdminTasks />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/reminder-flows"
        element={
          <HostAuthGuard>
            <AdminReminderFlows />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/support"
        element={
          <HostAuthGuard>
            <AdminSupportTickets />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/support/phone-lines"
        element={
          <HostAuthGuard>
            <AdminSupportPhoneLines />
          </HostAuthGuard>
        }
      />
      <Route
        path="/admin/portal-branding"
        element={
          <HostAuthGuard>
            <PortalBranding />
          </HostAuthGuard>
        }
      />

      {/* Catch-all route - must be last */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  </>
);

export default AppRoutes;
