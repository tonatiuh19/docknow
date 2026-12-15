import { memo } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Animated moonlit seascape (pure SVG + framer-motion, no images or video):
 * twinkling stars, moon glow and its shimmering reflection, an island lighthouse sweeping its beam,
 * a sailboat riding the swell, gulls, and four parallax wave layers.
 *
 * - variant="panel": tall scene (auth page left column).
 * - variant="header": short band anchored to the water (mobile header, modal header).
 * Motion respects prefers-reduced-motion through the page's <MotionConfig reducedMotion="user">.
 */

const W = 1200; // viewBox width; wave paths are 2 × W so a −W translate loops seamlessly
const H = 800;

/** Crest/trough wave from x=0 to 2W; `len` must divide W so the loop has no seam. */
function wavePath(baseY: number, amp: number, len: number): string {
  let d = `M0 ${baseY}`;
  for (let x = 0; x < W * 2; x += len) {
    d += ` Q ${x + len / 4} ${baseY - amp} ${x + len / 2} ${baseY} T ${x + len} ${baseY}`;
  }
  return `${d} V ${H} H 0 Z`;
}

const WAVES = [
  { d: wavePath(500, 10, 300), duration: 34, className: "text-ocean-800/70" },
  { d: wavePath(545, 14, 400), duration: 24, className: "text-ocean-900/80" },
  { d: wavePath(600, 18, 240), duration: 17, className: "text-navy-900/90" },
  { d: wavePath(665, 22, 300), duration: 11, className: "text-navy-950" },
];

// Deterministic "random" stars so server and client agree and nothing reshuffles on re-render.
const STARS = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 9301 + n * 49297) + 1) / 2) % 1;
  return { x: r(1) * W, y: r(2) * 380, size: 0.6 + r(3) * 1.6, delay: r(4) * 4, duration: 2 + r(5) * 3 };
});

const SPARKLES = Array.from({ length: 14 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 7919 + n * 104729) + 1) / 2) % 1;
  return { x: 80 + r(1) * (W - 160), y: 560 + r(2) * 200, delay: r(3) * 3 };
});

function Gull({ y, duration, delay, scale }: { y: number; duration: number; delay: number; scale: number }) {
  return (
    <motion.g
      initial={{ x: -80 }}
      animate={{ x: W + 80 }}
      transition={{ duration, delay, repeat: Infinity, ease: "linear" }}
    >
      <g transform={`translate(0 ${y}) scale(${scale})`}>
        <motion.path
          d="M -12 0 Q -6 -6 0 0 Q 6 -6 12 0"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          className="text-white/60"
          animate={{ d: ["M -12 0 Q -6 -6 0 0 Q 6 -6 12 0", "M -12 -3 Q -6 2 0 0 Q 6 2 12 -3", "M -12 0 Q -6 -6 0 0 Q 6 -6 12 0"] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
        />
      </g>
    </motion.g>
  );
}

function OceanSceneInner({ variant = "panel", className }: { variant?: "panel" | "header"; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-b from-navy-950 via-navy-900 to-ocean-900",
        className,
      )}
    >
      {/* Moon glow (soft light on the whole sky) */}
      <div className="absolute right-[14%] top-[10%] h-72 w-72 rounded-full bg-ocean-300/20 blur-[90px]" />

      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio={variant === "header" ? "xMidYMax slice" : "xMidYMid slice"}
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id="ocean-moon" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="70%" stopColor="white" stopOpacity="0.92" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ocean-beam" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="white" stopOpacity="0.55" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ocean-reflection" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="white" stopOpacity="0.5" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Stars */}
        {STARS.map((s, i) => (
          <motion.circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={s.size}
            fill="white"
            initial={{ opacity: 0.15 }}
            animate={{ opacity: [0.15, 0.9, 0.15] }}
            transition={{ duration: s.duration, delay: s.delay, repeat: Infinity, ease: "easeInOut" }}
          />
        ))}

        {/* Moon */}
        <circle cx={880} cy={170} r={46} fill="url(#ocean-moon)" />
        <circle cx={866} cy={160} r={7} fill="white" opacity={0.25} />
        <circle cx={894} cy={186} r={4} fill="white" opacity={0.2} />

        {/* Island + lighthouse on the horizon */}
        <path
          d="M120 505 C 170 470, 230 455, 290 470 C 330 480, 360 492, 400 505 Z"
          fill="currentColor"
          className="text-navy-950/90"
        />
        <g className="text-navy-950">
          <path d="M246 470 L 252 418 L 262 418 L 268 470 Z" fill="currentColor" />
          <rect x={249} y={430} width={16} height={4} className="fill-white/20" />
          <rect x={250} y={446} width={14} height={4} className="fill-white/20" />
          <rect x={250} y={408} width={14} height={10} rx={2} fill="currentColor" />
          <path d="M248 408 L 257 398 L 266 408 Z" fill="currentColor" />
        </g>
        <motion.circle
          cx={257}
          cy={413}
          r={4}
          className="fill-ocean-100"
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
        {/* Sweeping beam (rotates around the lamp) */}
        <motion.g
          style={{ originX: "257px", originY: "413px" }}
          animate={{ rotate: [-18, 22, -18], opacity: [0.35, 0.7, 0.35] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        >
          <path d="M257 413 L 760 360 L 760 448 Z" fill="url(#ocean-beam)" />
        </motion.g>

        {/* Moon reflection: shimmering dashes on the water under the moon */}
        {Array.from({ length: 9 }).map((_, i) => (
          <motion.rect
            key={i}
            x={880 - (40 - i * 2.5)}
            y={512 + i * 18}
            width={80 - i * 5}
            height={2.5}
            rx={1.25}
            fill="url(#ocean-reflection)"
            animate={{ opacity: [0.2, 0.75, 0.2], scaleX: [0.85, 1.1, 0.85] }}
            style={{ originX: "880px" }}
            transition={{ duration: 2.4 + (i % 3) * 0.6, delay: i * 0.25, repeat: Infinity, ease: "easeInOut" }}
          />
        ))}

        {/* Gulls */}
        <Gull y={250} duration={38} delay={0} scale={1.2} />
        <Gull y={300} duration={46} delay={9} scale={0.9} />
        <Gull y={220} duration={52} delay={22} scale={0.7} />

        {/* Waves (back to front) with the sailboat riding between layers 2 and 3 */}
        {WAVES.map((w, i) => (
          <g key={i}>
            <motion.g
              animate={{ x: [0, -W] }}
              transition={{ duration: w.duration, repeat: Infinity, ease: "linear" }}
            >
              <path d={w.d} fill="currentColor" className={w.className} />
            </motion.g>
            {i === 1 && (
              <motion.g
                initial={{ x: 0 }}
                animate={{ x: [0, 40, 0] }}
                transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
              >
                <motion.g
                  style={{ originX: "640px", originY: "560px" }}
                  animate={{ y: [0, -7, 0], rotate: [-2.5, 2.5, -2.5] }}
                  transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
                >
                  {/* mast */}
                  <rect x={638} y={452} width={3} height={104} rx={1.5} className="fill-white/85" />
                  {/* mainsail + jib */}
                  <path d="M643 458 C 680 495, 694 525, 700 548 L 643 548 Z" className="fill-white/90" />
                  <path d="M636 470 C 612 500, 600 525, 594 548 L 636 548 Z" className="fill-ocean-100/80" />
                  {/* pennant */}
                  <motion.path
                    d="M641 452 L 656 456 L 641 460 Z"
                    className="fill-ocean-300"
                    animate={{ scaleX: [1, 0.7, 1] }}
                    style={{ originX: "641px" }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                  />
                  {/* hull */}
                  <path d="M584 552 L 712 552 C 704 572, 690 580, 668 582 L 616 582 C 600 580, 590 570, 584 552 Z" className="fill-white" />
                  <path d="M592 562 L 706 562" stroke="currentColor" strokeWidth={3} className="text-ocean-500" />
                </motion.g>
              </motion.g>
            )}
          </g>
        ))}

        {/* Foam sparkles on the front swell */}
        {SPARKLES.map((s, i) => (
          <motion.circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={1.6}
            fill="white"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.8, 0] }}
            transition={{ duration: 2.2, delay: s.delay, repeat: Infinity, ease: "easeInOut" }}
          />
        ))}
      </svg>

      {/* Depth vignette so text on top stays readable */}
      <div className="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-transparent to-navy-950/30" />
    </div>
  );
}

const OceanScene = memo(OceanSceneInner);
export default OceanScene;
