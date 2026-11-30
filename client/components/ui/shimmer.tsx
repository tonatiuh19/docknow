import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** Animated shimmer block — base primitive for all skeleton UIs. */
export function Shimmer({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cn("rounded-md skeleton-shimmer", className)}
      aria-hidden
      style={style}
    />
  );
}
