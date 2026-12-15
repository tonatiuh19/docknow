import { useCallback, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface MarinaCardImageProps {
  src: string;
  alt: string;
  className?: string;
  /** Shown if the image fails to load (broken CDN link), instead of an empty box. */
  fallback: ReactNode;
}

/** Cover photo that shimmers until decoded, then fades in (no blank frames or pop-in while scrolling). */
export default function MarinaCardImage({ src, alt, className, fallback }: MarinaCardImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  // Cached images can finish before React attaches onLoad.
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, []);

  if (failed) return <>{fallback}</>;
  return (
    <>
      {!loaded && <div aria-hidden className="absolute inset-0 skeleton-shimmer" />}
      <img
        ref={ref}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={cn(
          "h-full w-full object-cover transition-[opacity,transform,filter] duration-700 ease-out",
          loaded ? "scale-100 opacity-100 blur-0" : "scale-[1.03] opacity-0 blur-sm",
          className,
        )}
      />
    </>
  );
}
