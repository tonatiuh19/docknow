import { type LucideIcon } from "lucide-react";
import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface AdminSectionCardProps {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  toolbar?: ReactNode;
  children: ReactNode;
  className?: string;
}

export default function AdminSectionCard({
  title,
  description,
  icon: Icon,
  toolbar,
  children,
  className,
}: AdminSectionCardProps) {
  return (
    <div
      className={cn(
        "bg-card rounded-2xl border border-border px-4 py-4 sm:px-6",
        className,
      )}
    >
      {(title || toolbar) && (
        <div
          className={cn(
            "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
            title || toolbar ? "mb-4" : "",
          )}
        >
          {title && (
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                {Icon && <Icon className="h-4 w-4 text-primary" />}
                {title}
              </h2>
              {description && (
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {description}
                </p>
              )}
            </div>
          )}
          {toolbar && <div className="flex flex-wrap gap-3">{toolbar}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
