/**
 * Gated Slip Studio “Chart Lab” experiment.
 * Enable with ?chartLab=1 or localStorage docknow.slipStudio.chartLab=1
 * Does not replace Konva until product decides.
 */

export const SLIP_STUDIO_CHART_LAB_KEY = "docknow.slipStudio.chartLab";

export type SlipStudioRendererId = "konva" | "chart-lab";

export function readChartLabEnabledFromSearch(
  search: string | null | undefined,
): boolean | null {
  if (!search) return null;
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  const raw = params.get("chartLab");
  if (raw == null) return null;
  if (raw === "0" || raw.toLowerCase() === "false") return false;
  return true;
}

export function readChartLabEnabledFromStorage(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SLIP_STUDIO_CHART_LAB_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeChartLabEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (enabled) {
      window.localStorage.setItem(SLIP_STUDIO_CHART_LAB_KEY, "1");
    } else {
      window.localStorage.removeItem(SLIP_STUDIO_CHART_LAB_KEY);
    }
  } catch {
    // ignore quota / private mode
  }
}

export function resolveSlipStudioRenderer(opts: {
  search?: string | null;
  storageEnabled?: boolean;
}): SlipStudioRendererId {
  const fromUrl = readChartLabEnabledFromSearch(opts.search);
  if (fromUrl === true) return "chart-lab";
  if (fromUrl === false) return "konva";
  if (opts.storageEnabled ?? readChartLabEnabledFromStorage()) {
    return "chart-lab";
  }
  return "konva";
}
