import { Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Index from "./pages/Index";

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
};
import Discover from "./pages/Discover";
import MarinaDetail from "./pages/MarinaDetail";
import Reservations from "./pages/Reservations";
import ReservationConversation from "./pages/ReservationConversation";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import AuthGuard from "./components/AuthGuard";
import HostLogin from "./pages/HostLogin";
import HostAuthGuard from "./components/admin/HostAuthGuard";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminBookings from "@/pages/admin/Bookings";
import AdminPayments from "./pages/admin/Payments";
import AdminMarinas from "./pages/admin/Marinas";
import AdminHosts from "./pages/admin/Hosts";
import AdminPreCheckout from "./pages/admin/PreCheckout";
import BecomeHost from "./pages/BecomeHost";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import ForMarinas from "./pages/ForMarinas";
import Pricing from "./pages/Pricing";
import DeleteAccount from "./pages/DeleteAccount";
import Help from "./pages/Help";
import AdminSupportTickets from "./pages/admin/SupportTickets";

const AppRoutes = () => (
  <>
    <ScrollToTop />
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
        path="/reservations/:reservationId/conversation"
        element={
          <AuthGuard>
            <ReservationConversation />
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
        path="/admin/bookings"
        element={
          <HostAuthGuard>
            <AdminBookings />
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
        path="/admin/support"
        element={
          <HostAuthGuard>
            <AdminSupportTickets />
          </HostAuthGuard>
        }
      />

      {/* Catch-all route - must be last */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  </>
);

export default AppRoutes;
