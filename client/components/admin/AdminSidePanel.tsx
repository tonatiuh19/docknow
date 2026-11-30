import { type ReactNode } from "react";
import * as SheetPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetPortal } from "@/components/ui/sheet";
import { useAppLocale } from "@/i18n/useAppLocale";

type PanelWidth = "default" | "wide";

const widthClasses: Record<PanelWidth, string> = {
  default: "sm:max-w-xl",
  wide: "sm:max-w-2xl lg:max-w-[720px]",
};

interface AdminSidePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  badges?: ReactNode;
  footer?: ReactNode;
  width?: PanelWidth;
  children: ReactNode;
}

export default function AdminSidePanel({
  open,
  onOpenChange,
  title,
  description,
  badges,
  footer,
  width = "default",
  children,
}: AdminSidePanelProps) {
  const { t } = useAppLocale();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetPortal>
        <SheetPrimitive.Overlay className="fixed inset-0 z-[80] bg-black/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <SheetPrimitive.Content
          className={cn(
            "fixed inset-y-0 right-0 z-[90] flex w-full flex-col border-l border-border bg-background shadow-2xl outline-none",
            "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:duration-500",
            "data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right",
            widthClasses[width],
          )}
        >
          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border bg-card px-5 py-4 sm:px-6">
            <div className="min-w-0 flex-1 pr-8">
              <SheetPrimitive.Title className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {title}
              </SheetPrimitive.Title>
              {description && (
                <SheetPrimitive.Description className="mt-1 text-sm text-muted-foreground">
                  {description}
                </SheetPrimitive.Description>
              )}
              {badges && (
                <div className="mt-3 flex flex-wrap gap-2">{badges}</div>
              )}
            </div>
            <SheetPrimitive.Close className="absolute right-4 top-4 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <X className="h-4 w-4" />
              <span className="sr-only">{t("common.close")}</span>
            </SheetPrimitive.Close>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain bg-muted/20">
            <div className="space-y-4 p-5 sm:p-6">{children}</div>
          </div>

          {footer && (
            <div className="shrink-0 border-t border-border bg-card px-5 py-4 sm:px-6">
              {footer}
            </div>
          )}
        </SheetPrimitive.Content>
      </SheetPortal>
    </Sheet>
  );
}

interface AdminPanelSectionProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function AdminPanelSection({
  title,
  description,
  icon,
  action,
  children,
  className,
}: AdminPanelSectionProps) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5",
        className,
      )}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {icon && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            {description && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {description}
              </p>
            )}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function AdminInfoRow({
  label,
  value,
  subValue,
}: {
  label: string;
  value: ReactNode;
  subValue?: ReactNode;
}) {
  return (
    <div className="py-2.5 first:pt-0 last:pb-0">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-semibold text-foreground">{value}</p>
      {subValue && (
        <p className="mt-0.5 text-xs text-muted-foreground">{subValue}</p>
      )}
    </div>
  );
}

export function AdminEmptyState({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/30 px-4 py-8 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        {icon}
      </div>
      <p className="mt-3 text-sm font-medium text-foreground">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}
