import { cn } from "@/lib/utils";
import { useAppLocale } from "@/i18n/useAppLocale";

interface AdminErrorMessageProps {
  error: string | null | undefined;
  className?: string;
}

export default function AdminErrorMessage({
  error,
  className,
}: AdminErrorMessageProps) {
  const { translateError } = useAppLocale();
  const message = translateError(error);
  if (!message) return null;

  return (
    <p className={cn("text-sm text-destructive", className)} role="alert">
      {message}
    </p>
  );
}
