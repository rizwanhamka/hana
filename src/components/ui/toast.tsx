import type { HTMLAttributes } from "react";
import {
  CheckCircleIcon,
  CloseIcon,
  DangerCircleIcon,
  DangerTriangleIcon,
  InfoCircleIcon,
} from "@solar-icons/react/linear";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Button } from "./button";

const toast = cva(
  "flex w-full max-w-sm items-start gap-3 rounded-lg border border-line bg-surface p-4 shadow-lift border-l-4",
  {
    variants: {
      variant: {
        success: "border-l-success",
        info: "border-l-info",
        warning: "border-l-warning",
        danger: "border-l-danger",
      },
    },
    defaultVariants: { variant: "info" },
  }
);

const icons = {
  success: CheckCircleIcon,
  info: InfoCircleIcon,
  warning: DangerTriangleIcon,
  danger: DangerCircleIcon,
} as const;

const iconColor = {
  success: "text-success",
  info: "text-info",
  warning: "text-warning",
  danger: "text-danger",
} as const;

export type ToastProps = HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof toast> & {
    title: string;
    description?: string;
    onClose?: () => void;
  };

export function Toast({
  className,
  variant = "info",
  title,
  description,
  onClose,
  ...props
}: ToastProps) {
  const Icon = icons[variant ?? "info"];
  return (
    <div role="status" className={cn(toast({ variant }), className)} {...props}>
      <Icon
        aria-hidden
        className={cn("mt-0.5 size-5 shrink-0", iconColor[variant ?? "info"])}
      />
      <div className="min-w-0 flex-1">
        <p className="h5 text-ink">{title}</p>
        {description && <p className="b3 mt-0.5 text-ink-muted">{description}</p>}
      </div>
      {onClose && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="h-8 w-8"
        >
          <CloseIcon className="size-4" aria-hidden />
        </Button>
      )}
    </div>
  );
}
