import "dotenv/config";
import mysql from "mysql2/promise";

/** Disposable inbox: Resend accepts and drops mail to delivered+…@resend.dev (no real person is emailed). */
export const E2E_EMAIL_PREFIX = "delivered+e2e-";
export const E2E_EMAIL_DOMAIN = "@resend.dev";
export const e2eEmail = (tag: string) =>
  `${E2E_EMAIL_PREFIX}${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${E2E_EMAIL_DOMAIN}`;

let pool: mysql.Pool | null = null;
export function db(): mysql.Pool {
  pool ??= mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === "true" ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
    connectionLimit: 2,
  });
  return pool;
}

export async function closeDb() {
  await pool?.end();
  pool = null;
}

export async function rows<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [r] = await db().query(sql, params);
  return r as T[];
}
