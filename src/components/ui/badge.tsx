import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badge = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 b4 whitespace-nowrap",
  {
    variants: {
      variant: {
        primary: "bg-primary-100 text-primary-700",
        secondary: "bg-secondary-100 text-secondary-700",
        success: "bg-success-soft text-ink",
        info: "bg-info-soft text-ink",
        warning: "bg-warning-soft text-ink",
        danger: "bg-danger-soft text-ink",
        neutral: "bg-surface-alt text-ink-muted",
      },
    },
    defaultVariants: { variant: "neutral" },
  }
);

const dotColor: Record<string, string> = {
  success: "bg-success",
  info: "bg-info",
  warning: "bg-warning",
  danger: "bg-danger",
};

export type BadgeProps = HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof badge>;

export function Badge({ className, variant, children, ...props }: BadgeProps) {
  const dot = variant && dotColor[variant];
  return (
    <span className={cn(badge({ variant }), className)} {...props}>
      {dot && (
        <span aria-hidden className={cn("size-1.5 rounded-full", dot)} />
      )}
      {children}
    </span>
  );
}
