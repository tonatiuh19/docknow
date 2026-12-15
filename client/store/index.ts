import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";

// Import slices here
import discoveryReducer from "./slices/discoverySlice";
import marinaDetailReducer from "./slices/marinaDetailSlice";
import authReducer from "./slices/authSlice";
import bookingReducer from "./slices/bookingSlice";
import reservationsReducer from "./slices/reservationsSlice";
import profileReducer from "./slices/profileSlice";
import hostAuthReducer from "./slices/hostAuthSlice";
import adminDashboardReducer from "./slices/adminDashboardSlice";
import adminBookingsReducer from "./slices/adminBookingsSlice";
import adminPaymentsReducer from "./slices/adminPaymentsSlice";
import adminHostsReducer from "./slices/adminHostsSlice";
import adminMarinasReducer from "./slices/adminMarinasSlice";
import hostOnboardingReducer from "./slices/hostOnboardingSlice";
import contentReducer from "./slices/contentSlice";
import faqReducer from "./slices/faqSlice";
import supportReducer from "./slices/supportSlice";
import supportChatReducer from "./slices/supportChatSlice";
import adminSupportReducer from "./slices/adminSupportSlice";
import supportPhoneLinesReducer from "./slices/supportPhoneLinesSlice";
import adminPreCheckoutReducer from "./slices/adminPreCheckoutSlice";
import fmmConciergeReducer from "./slices/fmmConciergeSlice";
import adminClientsReducer from "./slices/adminClientsSlice";
import hostClientImportReducer from "./slices/hostClientImportSlice";
import notificationsReducer from "./slices/notificationsSlice";
import hostNotificationsReducer from "./slices/hostNotificationsSlice";
import hostPortalReducer from "./slices/hostPortalSlice";
import marinaConditionsReducer from "./slices/marinaConditionsSlice";
import adminMarketingReducer from "./slices/adminMarketingSlice";
import adminReportsReducer from "./slices/adminReportsSlice";
import hostMcpReducer from "./slices/hostMcpSlice";
import hostAiReducer from "./slices/hostAiSlice";
import hostTasksReducer from "./slices/hostTasksSlice";
import adminSlipsReducer from "./slices/adminSlipsSlice";
import vesselsReducer from "./slices/vesselsSlice";
import berthRequestsReducer from "./slices/berthRequestsSlice";
import invoicingReducer from "./slices/invoicingSlice";
import berthPlannerReducer from "./slices/berthPlannerSlice";
import staffReducer from "./slices/staffSlice";
import contractsReducer from "./slices/contractsSlice";
import hospitalityReducer from "./slices/hospitalitySlice";
import conversationsReducer from "./slices/conversationsSlice";
import marinaClaimsReducer from "./slices/marinaClaimsSlice";
import marinaOnboardingInviteReducer from "./slices/marinaOnboardingInviteSlice";

export const store = configureStore({
  reducer: {
    // Add slices here
    discovery: discoveryReducer,
    marinaDetail: marinaDetailReducer,
    auth: authReducer,
    booking: bookingReducer,
    reservations: reservationsReducer,
    profile: profileReducer,
    hostAuth: hostAuthReducer,
    adminDashboard: adminDashboardReducer,
    adminBookings: adminBookingsReducer,
    adminPayments: adminPaymentsReducer,
    adminHosts: adminHostsReducer,
    adminMarinas: adminMarinasReducer,
    hostOnboarding: hostOnboardingReducer,
    content: contentReducer,
    faq: faqReducer,
    support: supportReducer,
    supportChat: supportChatReducer,
    adminSupport: adminSupportReducer,
    supportPhoneLines: supportPhoneLinesReducer,
    adminPreCheckout: adminPreCheckoutReducer,
    fmmConcierge: fmmConciergeReducer,
    adminClients: adminClientsReducer,
    hostClientImport: hostClientImportReducer,
    notifications: notificationsReducer,
    hostNotifications: hostNotificationsReducer,
    hostPortal: hostPortalReducer,
    marinaConditions: marinaConditionsReducer,
    adminReports: adminReportsReducer,
    adminMarketing: adminMarketingReducer,
    hostMcp: hostMcpReducer,
    hostAi: hostAiReducer,
    hostTasks: hostTasksReducer,
    adminSlips: adminSlipsReducer,
    vessels: vesselsReducer,
    berthRequests: berthRequestsReducer,
    invoicing: invoicingReducer,
    berthPlanner: berthPlannerReducer,
    staff: staffReducer,
    contracts: contractsReducer,
    hospitality: hospitalityReducer,
    conversations: conversationsReducer,
    marinaClaims: marinaClaimsReducer,
    marinaOnboardingInvite: marinaOnboardingInviteReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ["persist/PERSIST"],
      },
    }),
});

// Optional, but required for refetchOnFocus/refetchOnReconnect behaviors
setupListeners(store.dispatch);

// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
