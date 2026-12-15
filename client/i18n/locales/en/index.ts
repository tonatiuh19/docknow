import common from "./common";
import pricing from "./pricing";
import status from "./status";
import validation from "./validation";
import nav from "./admin/nav";
import dashboard from "./admin/dashboard";
import bookings from "./admin/bookings";
import auth from "./admin/auth";
import documents from "./admin/documents";
import conditions from "./admin/conditions";
import layout from "./admin/layout";
import notifications from "./admin/notifications";
import clients from "./admin/clients";
import marinas from "./admin/marinas";
import slips from "./admin/slips";
import hosts from "./admin/hosts";
import payments from "./admin/payments";
import support from "./admin/support";
import preCheckout from "./admin/preCheckout";
import portal from "./admin/portal";
import reports from "./admin/reports";
import marketing from "./admin/marketing";
import mcp from "./admin/mcp";
import tasks from "./admin/tasks";
import reminderFlows from "./admin/reminderFlows";
import ops from "./admin/ops";
import hospitality from "./admin/hospitality";
import conversationsAdmin from "./admin/conversations";
import weather from "./weather";
import errors from "./errors";
import reservations from "./guest/reservations";
import arrival from "./guest/arrival";
import conversations from "./conversations";
import supportChat from "./supportChat";
import claims from "./claims";
import site_shell from "./site/shell";
import site_auth from "./site/auth";
import site_home from "./site/home";
import site_forMarinas from "./site/forMarinas";
import site_pricingPage from "./site/pricingPage";
import site_discover from "./site/discover";
import site_marina from "./site/marina";
import site_calendar from "./site/calendar";
import site_booking from "./site/booking";
import site_payment from "./site/payment";
import site_becomeHost from "./site/becomeHost";
import site_help from "./site/help";
import site_account from "./site/account";
import site_fmm from "./site/fmm";
import site_developers from "./site/developers";
import { mergeDeep } from "../../mergeDeep";

export default mergeDeep(
  { common },
  { pricing },
  { status },
  { validation },
  { weather },
  { errors },
  { conversations },
  { supportChat },
  { claims },
  {
    site: {
      shell: site_shell,
      auth: site_auth,
      home: site_home,
      forMarinas: site_forMarinas,
      pricingPage: site_pricingPage,
      discover: site_discover,
      marina: site_marina,
      calendar: site_calendar,
      booking: site_booking,
      payment: site_payment,
      becomeHost: site_becomeHost,
      help: site_help,
      account: site_account,
      fmm: site_fmm,
      developers: site_developers,
    },
  },
  {
    guest: mergeDeep({ reservations }, { arrival }),
  },
  {
    admin: mergeDeep(
      nav,
      { dashboard },
      { bookings },
      { auth },
      { documents },
      { conditions },
      { layout },
      { notifications },
      { clients },
      { marinas },
      { slips },
      { hosts },
      { payments },
      { support },
      { preCheckout },
      { portal },
      reports,
      marketing,
      mcp,
      tasks,
      reminderFlows,
      ops,
      hospitality,
      conversationsAdmin,
    ),
  },
);
