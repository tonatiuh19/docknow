/**
 * Shared fakes for the support-assistant handler tests: a scripted Anthropic client that records
 * every request, plus Twilio request signing. Not part of the API bundle.
 */
import crypto from "crypto";

export type Scripted = { content: any[]; stop_reason: string };

export const say = (text: string): Scripted => ({ content: [{ type: "text", text }], stop_reason: "end_turn" });

export const callTool = (name: string, input: Record<string, unknown>, text = ""): Scripted => ({
  content: [...(text ? [{ type: "text", text }] : []), { type: "tool_use", id: `tu_${name}`, name, input }],
  stop_reason: "tool_use",
});

/** Streams `text`, then waits until the request's AbortSignal fires (caller interrupted). */
export const hang = (text = "Let me think about that"): Scripted => ({ content: [{ type: "text", text }], stop_reason: "hang" });

export function createFakeAnthropic() {
  const script: Scripted[] = [];
  const calls: any[] = [];
  const client = {
    beta: {
      messages: {
        stream(params: any, options?: { signal?: AbortSignal }) {
          calls.push(JSON.parse(JSON.stringify(params)));
          const next = script.shift() ?? say("ok");
          let onText: ((d: string) => void) | null = null;
          return {
            on(event: string, cb: (d: string) => void) {
              if (event === "text") onText = cb;
              return this;
            },
            async finalMessage() {
              for (const b of next.content) {
                if (b.type === "text") for (const chunk of b.text.match(/.{1,6}/gs) || []) onText?.(chunk);
              }
              if (next.stop_reason === "hang") {
                await new Promise<void>((resolve) => {
                  if (options?.signal?.aborted) return resolve();
                  options?.signal?.addEventListener("abort", () => resolve(), { once: true });
                });
                throw Object.assign(new Error("Request was aborted."), { name: "APIUserAbortError" });
              }
              return {
                id: "msg_test",
                type: "message",
                role: "assistant",
                model: params.model,
                content: next.content,
                stop_reason: next.stop_reason,
                usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 3 },
              };
            },
          };
        },
      },
    },
  };
  return {
    client,
    script,
    calls,
    reset() {
      script.length = 0;
      calls.length = 0;
    },
  };
}

/** Same algorithm Twilio uses for X-Twilio-Signature. */
export function twilioSign(token: string, url: string, params: Record<string, string>): string {
  const data = Object.keys(params)
    .sort()
    .reduce((acc, k) => acc + k + params[k], url);
  return crypto.createHmac("sha1", token).update(data, "utf8").digest("base64");
}
