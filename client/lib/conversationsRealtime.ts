import type { ConversationRealtimeEvent } from "@shared/conversations";
import { logger } from "@/lib/logger";

/**
 * One shared Ably Realtime connection per role (host inbox / guest inbox).
 * Tokens come from the server (scoped to a single channel); the token fetcher
 * is injected so data fetching stays in Redux thunks.
 * When Ably is not configured server-side, `subscribe` resolves to `false`
 * and callers fall back to polling.
 */

type TokenFetcher = () => Promise<{ enabled: boolean; channel?: string; tokenRequest?: Record<string, unknown> }>;
type Listener = (event: ConversationRealtimeEvent) => void;
type StatusListener = (connected: boolean) => void;

interface Connection {
  client: any;
  channel: any;
  listeners: Set<Listener>;
  statusListeners: Set<StatusListener>;
  connected: boolean;
}

const connections = new Map<string, Promise<Connection | null>>();
let keyRejected = false;

async function connect(role: string, fetchToken: TokenFetcher): Promise<Connection | null> {
  if (keyRejected) return null;
  const first = await fetchToken().catch(() => null);
  if (!first?.enabled || !first.channel || !first.tokenRequest) return null;
  // Device-side SDK (required on Ably MAU pricing); the server-signed token carries the client ID.
  const { createClient }: any = await import("@ably/pubsub-device");
  let initial: Record<string, unknown> | null = first.tokenRequest;
  const client = createClient({
    authCallback: (_params: unknown, callback: (err: unknown, token: unknown) => void) => {
      if (initial) {
        const token = initial;
        initial = null;
        callback(null, token);
        return;
      }
      fetchToken()
        .then((res) => (res?.enabled && res.tokenRequest ? callback(null, res.tokenRequest) : callback("disabled", null)))
        .catch((err) => callback(err, null));
    },
    echoMessages: false,
  });
  const conn: Connection = {
    client,
    channel: client.channels.get(first.channel),
    listeners: new Set(),
    statusListeners: new Set(),
    connected: false,
  };
  client.connection.on((change: { current: string; reason?: { code?: number; message?: string } }) => {
    const connected = change.current === "connected";
    if (connected !== conn.connected) {
      conn.connected = connected;
      conn.statusListeners.forEach((l) => l(connected));
    }
    if (change.current === "failed" && /invalid key|40101|40168/i.test(`${change.reason?.code} ${change.reason?.message}`)) {
      keyRejected = true;
      logger.warn("Ably key rejected; conversations fall back to polling");
    }
  });
  await conn.channel.subscribe("conversation", (msg: { data: ConversationRealtimeEvent }) => {
    conn.listeners.forEach((l) => {
      try {
        l(msg.data);
      } catch (error) {
        logger.error("Conversation realtime listener failed", error);
      }
    });
  });
  logger.info(`Conversations realtime ready (${role})`);
  return conn;
}

export async function subscribeConversations(
  role: "host" | "guest",
  identity: string | number,
  fetchToken: TokenFetcher,
  onEvent: Listener,
  onStatus: StatusListener,
): Promise<() => void> {
  const key = `${role}:${identity}`;
  if (!connections.has(key)) {
    connections.set(
      key,
      connect(role, fetchToken).catch((error) => {
        logger.warn("Conversations realtime unavailable", error);
        connections.delete(key);
        return null;
      }),
    );
  }
  const conn = await connections.get(key);
  if (!conn) {
    connections.delete(key);
    onStatus(false);
    return () => undefined;
  }
  conn.listeners.add(onEvent);
  conn.statusListeners.add(onStatus);
  onStatus(conn.connected);
  return () => {
    conn.listeners.delete(onEvent);
    conn.statusListeners.delete(onStatus);
  };
}

/** Close all connections (sign-out). */
export function closeConversationsRealtime(): void {
  connections.forEach(async (p) => {
    const conn = await p;
    try {
      conn?.client.close();
    } catch {
      /* ignore */
    }
  });
  connections.clear();
}
