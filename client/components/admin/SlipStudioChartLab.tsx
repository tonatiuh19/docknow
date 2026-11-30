import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  compareSlipNumbers,
  parseMuelleGroup,
} from "@shared/slipLayout";
import type { SlipStudioOpsItem } from "@shared/slipStudio";
import { cn } from "@/lib/utils";

type ChartSlip = {
  id: number;
  slip_number: string;
};

type Props = {
  marinaName: string;
  slips: ChartSlip[];
  opsBySlipId: Map<number, SlipStudioOpsItem>;
  selectedSlipId: number | null;
  isLiveMode: boolean;
  onSelectSlip: (slipId: number) => void;
  className?: string;
};

type Berth = {
  slip: ChartSlip;
  x: number;
  y: number;
  w: number;
  h: number;
  rotate?: number;
};

const OCC_FILL: Record<string, string> = {
  available: "#38bdf8",
  booked: "#0ea5e9",
  blocked: "#94a3b8",
  inactive: "#64748b",
};

/**
 * Experimental harbor-chart renderer (SVG). Comb-style docks + land/water
 * polygons — closer to illustrated marina maps. Gated; not the default editor.
 */
export function SlipStudioChartLab({
  marinaName,
  slips,
  opsBySlipId,
  selectedSlipId,
  isLiveMode,
  onSelectSlip,
  className,
}: Props) {
  const { t } = useTranslation();

  const scene = useMemo(() => {
    const ordered = [...slips].sort((a, b) =>
      compareSlipNumbers(a.slip_number, b.slip_number),
    );
    const byGroup = new Map<number, ChartSlip[]>();
    for (const slip of ordered) {
      const g = parseMuelleGroup(slip.slip_number);
      const list = byGroup.get(g) || [];
      list.push(slip);
      byGroup.set(g, list);
    }
    const m1 = byGroup.get(1) || [];
    const m2 = byGroup.get(2) || [];
    const m3 = byGroup.get(3) || [];
    const other = byGroup.get(0) || [];

    const m3Ne = m3.slice(0, Math.ceil(m3.length * 0.6));
    const m3Se = m3.slice(m3Ne.length);

    const vbW = 1100;
    const vbH = 920;
    const berths: Berth[] = [];

    const pushComb = (
      groupSlips: ChartSlip[],
      spineX: number,
      spineY: number,
      spineH: number,
      opts: { bothSides: boolean; fingerW: number; pitch: number },
    ) => {
      const count = groupSlips.length;
      if (count === 0) return;
      const pitch = opts.pitch;
      groupSlips.forEach((slip, index) => {
        if (opts.bothSides) {
          const left = index % 2 === 0;
          const row = Math.floor(index / 2);
          const y = spineY + 18 + row * pitch;
          berths.push({
            slip,
            x: left ? spineX - opts.fingerW - 4 : spineX + 18,
            y,
            w: opts.fingerW,
            h: 14,
          });
        } else {
          berths.push({
            slip,
            x: spineX + 18,
            y: spineY + 18 + index * pitch,
            w: opts.fingerW,
            h: 14,
          });
        }
      });
      return {
        x: spineX,
        y: spineY,
        h: Math.max(spineH, (opts.bothSides ? Math.ceil(count / 2) : count) * pitch + 36),
      };
    };

    const westSpine = pushComb(m2, 210, 170, 420, {
      bothSides: true,
      fingerW: 70,
      pitch: 22,
    });
    const centerSpine = pushComb(m1, 430, 170, 520, {
      bothSides: false,
      fingerW: 120,
      pitch: 20,
    });
    const eastSpine = pushComb(m3Ne, 720, 170, 280, {
      bothSides: true,
      fingerW: 68,
      pitch: 22,
    });

    // SE diagonal comb
    m3Se.forEach((slip, index) => {
      const t = index * 28;
      const angle = (-42 * Math.PI) / 180;
      const cx = 680 + Math.cos(angle) * (40 + t);
      const cy = 520 + Math.sin(angle) * (40 + t);
      const side = index % 2 === 0 ? 1 : -1;
      berths.push({
        slip,
        x: cx + side * 28 - 34,
        y: cy - 7,
        w: 68,
        h: 14,
        rotate: -42,
      });
    });

    other.forEach((slip, i) => {
      berths.push({
        slip,
        x: 480 + (i % 4) * 80,
        y: 820 + Math.floor(i / 4) * 24,
        w: 70,
        h: 14,
      });
    });

    return {
      vbW,
      vbH,
      berths,
      westH: westSpine?.h ?? 300,
      centerH: centerSpine?.h ?? 400,
      eastH: eastSpine?.h ?? 220,
    };
  }, [slips]);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-border bg-[#e0f2fe]",
        className,
      )}
    >
      <div className="absolute left-3 top-3 z-10 max-w-sm rounded-lg border border-primary/20 bg-background/95 px-3 py-2 text-xs shadow-sm">
        <p className="font-semibold text-foreground">
          {t("admin.slips.chartLab.bannerTitle")}
        </p>
        <p className="mt-0.5 text-muted-foreground">
          {t("admin.slips.chartLab.bannerBody", { marina: marinaName })}
        </p>
      </div>

      <svg
        viewBox={`0 0 ${scene.vbW} ${scene.vbH}`}
        className="h-[min(72vh,720px)] w-full"
        role="img"
        aria-label={t("admin.slips.chartLab.ariaLabel", { marina: marinaName })}
      >
        {/* Water */}
        <rect x="0" y="0" width={scene.vbW} height={scene.vbH} fill="#7dd3fc" />
        <rect
          x="40"
          y="120"
          width="980"
          height="740"
          rx="8"
          fill="#38bdf8"
          opacity="0.55"
        />

        {/* Land / resort */}
        <path
          d="M40 40 H980 L980 130 H140 V320 H40 Z"
          fill="#e7e5e4"
          stroke="#a8a29e"
          strokeWidth="2"
        />
        <text x="56" y="72" fontSize="16" fontWeight="700" fill="#44403c">
          {t("admin.slips.chartLab.labels.resort")}
        </text>
        {/* Pool */}
        <ellipse
          cx="95"
          cy="200"
          rx="36"
          ry="42"
          fill="#67e8f9"
          stroke="#0891b2"
          strokeWidth="2"
        />
        <text x="72" y="255" fontSize="11" fontWeight="600" fill="#0e7490">
          {t("admin.slips.chartLab.labels.pool")}
        </text>

        {/* Breakwater */}
        <rect
          x="1020"
          y="50"
          width="40"
          height="820"
          fill="#a8a29e"
          stroke="#78716c"
        />
        <rect
          x="40"
          y="860"
          width="1020"
          height="28"
          fill="#a8a29e"
          stroke="#78716c"
        />
        <text
          x="1030"
          y="80"
          fontSize="11"
          fontWeight="700"
          fill="#44403c"
          transform="rotate(90 1030 80)"
        >
          {t("admin.slips.chartLab.labels.breakwater")}
        </text>

        {/* Promenade */}
        <rect x="140" y="122" width="840" height="14" fill="#d6d3d1" />
        <text x="150" y="118" fontSize="11" fontWeight="600" fill="#57534e">
          {t("admin.slips.chartLab.labels.promenade")}
        </text>

        {/* Pier spines (comb docks) */}
        <g stroke="#1e293b" strokeWidth="10" strokeLinecap="round">
          <line
            x1="222"
            y1="170"
            x2="222"
            y2={170 + scene.westH}
            stroke="#0f766e"
          />
          <line
            x1="442"
            y1="170"
            x2="442"
            y2={170 + scene.centerH}
            stroke="#1d4ed8"
          />
          <line
            x1="732"
            y1="170"
            x2="732"
            y2={170 + scene.eastH}
            stroke="#0369a1"
          />
          <line
            x1="700"
            y1="520"
            x2="560"
            y2="720"
            stroke="#0369a1"
            strokeWidth="8"
          />
        </g>

        {/* Dock letter labels (chart style) */}
        <text x="200" y="160" fontSize="22" fontWeight="800" fill="#0f766e">
          2
        </text>
        <text x="420" y="160" fontSize="22" fontWeight="800" fill="#1d4ed8">
          1
        </text>
        <text x="710" y="160" fontSize="22" fontWeight="800" fill="#0369a1">
          3
        </text>
        <text x="188" y="155" fontSize="11" fill="#334155">
          Muelle 2
        </text>
        <text x="408" y="155" fontSize="11" fill="#334155">
          Muelle 1
        </text>
        <text x="698" y="155" fontSize="11" fill="#334155">
          Muelle 3
        </text>

        {/* Fuel */}
        <rect
          x="200"
          y={170 + scene.westH + 8}
          width="44"
          height="28"
          rx="3"
          fill="#fb923c"
          stroke="#c2410c"
        />
        <text
          x="204"
          y={170 + scene.westH + 26}
          fontSize="9"
          fontWeight="700"
          fill="#7c2d12"
        >
          Fuel
        </text>

        {/* Berths as comb fingers */}
        {scene.berths.map((b) => {
          const ops = opsBySlipId.get(b.slip.id);
          const occ = ops?.occupancy || "available";
          const fill = isLiveMode
            ? OCC_FILL[occ] || OCC_FILL.available
            : "#ffffff";
          const stroke =
            selectedSlipId === b.slip.id
              ? "#0f172a"
              : ops?.alertSeverity === "danger"
                ? "#dc2626"
                : ops?.alertSeverity === "warning"
                  ? "#0284c7"
                  : "#334155";
          const transform = b.rotate
            ? `rotate(${b.rotate} ${b.x + b.w / 2} ${b.y + b.h / 2})`
            : undefined;
          return (
            <g
              key={b.slip.id}
              transform={transform}
              className="cursor-pointer"
              onClick={() => onSelectSlip(b.slip.id)}
            >
              {/* finger line into water */}
              <line
                x1={b.x}
                y1={b.y + b.h / 2}
                x2={b.x + b.w}
                y2={b.y + b.h / 2}
                stroke="#475569"
                strokeWidth="3"
                opacity="0.5"
              />
              <rect
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx="2"
                fill={fill}
                stroke={stroke}
                strokeWidth={selectedSlipId === b.slip.id ? 2.5 : 1.25}
              />
              <title>{b.slip.slip_number}</title>
            </g>
          );
        })}

        {/* Legend */}
        <g transform="translate(56, 780)">
          <rect
            width="200"
            height="70"
            rx="6"
            fill="#fff"
            fillOpacity="0.9"
            stroke="#cbd5e1"
          />
          <text x="12" y="20" fontSize="11" fontWeight="700" fill="#0f172a">
            {t("admin.slips.chartLab.labels.legend")}
          </text>
          <rect x="12" y="32" width="16" height="10" fill="#38bdf8" stroke="#334155" />
          <text x="34" y="41" fontSize="10" fill="#334155">
            {t("admin.slips.chartLab.labels.available")}
          </text>
          <rect x="12" y="48" width="16" height="10" fill="#0ea5e9" stroke="#334155" />
          <text x="34" y="57" fontSize="10" fill="#334155">
            {t("admin.slips.chartLab.labels.booked")}
          </text>
        </g>
      </svg>
    </div>
  );
}
