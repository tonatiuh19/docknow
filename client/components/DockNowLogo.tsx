import { cn } from "@/lib/utils";

export const DOCKNOW_LOGO_SRC = "/images/logo.png";

type DockNowLogoProps = {
  className?: string;
  /** White wordmark → dark, for light backgrounds */
  invert?: boolean;
  alt?: string;
};

export default function DockNowLogo({
  className,
  invert = false,
  alt = "DockNow",
}: DockNowLogoProps) {
  return (
    <img
      src={DOCKNOW_LOGO_SRC}
      alt={alt}
      className={cn("object-contain", invert && "invert", className)}
    />
  );
}
