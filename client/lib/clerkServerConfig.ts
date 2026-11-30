import axios from "axios";

const apiBaseURL =
  typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL
    ? import.meta.env.VITE_API_URL
    : "";

let cached: boolean | null = null;
let inflight: Promise<boolean> | null = null;

/** True when the API has CLERK_SECRET_KEY and can complete Google SSO. */
export async function fetchServerClerkConfigured(): Promise<boolean> {
  if (cached !== null) return cached;
  if (!inflight) {
    inflight = axios
      .get(`${apiBaseURL}/api/config/auth`)
      .then((res) => {
        cached = Boolean(res.data?.clerkConfigured);
        return cached as boolean;
      })
      .catch(() => {
        cached = false;
        return false;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function resetServerClerkConfiguredCache(): void {
  cached = null;
}
