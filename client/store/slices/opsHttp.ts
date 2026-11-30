import axios, { type AxiosRequestConfig } from "axios";
import type { RootState } from "@/store";
import { toApiErrorMessage } from "@/lib/utils";

/** Both branches declare both keys so it narrows without strictNullChecks. */
export type OpsResult<T> =
  | { ok: true; data: T; error?: undefined }
  | { ok: false; data?: undefined; error: string };

/**
 * Small axios wrapper for host operations slices (vessels, requests,
 * invoicing, planner, staff, contracts): bearer auth + consistent errors.
 */
export async function opsRequest<T>(
  getState: () => unknown,
  config: AxiosRequestConfig,
  fallbackError: string,
): Promise<OpsResult<T>> {
  try {
    const { sessionToken } = (getState() as RootState).hostAuth;
    const { data } = await axios.request<T>({
      ...config,
      headers: { ...(config.headers || {}), Authorization: `Bearer ${sessionToken}` },
    });
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: toApiErrorMessage(error, fallbackError) };
  }
}
