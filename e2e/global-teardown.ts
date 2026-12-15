import { closeDb, db, E2E_EMAIL_DOMAIN, E2E_EMAIL_PREFIX } from "./db";

/** Removes every account / code the suite created (only the disposable e2e addresses). */
export default async function globalTeardown() {
  const like = `${E2E_EMAIL_PREFIX}%${E2E_EMAIL_DOMAIN}`;
  try {
    const [codes] = await db().query("DELETE FROM guest_signup_codes WHERE email LIKE ?", [like]);
    // user_sessions rows go with the user (ON DELETE CASCADE).
    const [users] = await db().query("DELETE FROM users WHERE email LIKE ?", [like]);
    console.log(
      `[e2e teardown] removed ${(users as { affectedRows: number }).affectedRows} users, ${(codes as { affectedRows: number }).affectedRows} signup codes`,
    );
  } finally {
    await closeDb();
  }
}
