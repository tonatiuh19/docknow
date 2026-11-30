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
import claims from "./claims";
import { mergeDeep } from "../../mergeDeep";

export default mergeDeep(
  { common },
  { pricing },
  { status },
  { validation },
  { weather },
  { errors },
  { conversations },
  { claims },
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
