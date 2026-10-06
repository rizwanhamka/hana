import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const card = cva("rounded-lg border p-5 shadow-card", {
  variants: {
    variant: {
      default: "border-line bg-surface",
      interactive:
        "border-line bg-surface cursor-pointer transition-all duration-200 " +
        "[transition-timing-function:var(--ease-bounce)] hover:-translate-y-0.5 hover:shadow-lift",
      "tinted-primary": "border-primary-100 bg-primary-10 shadow-none",
      "tinted-secondary": "border-secondary-100 bg-secondary-10 shadow-none",
    },
  },
  defaultVariants: { variant: "default" },
});

export type CardProps = HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof card>;

export function Card({ className, variant, ...props }: CardProps) {
  return <div className={cn(card({ variant }), className)} {...props} />;
}

export function CardHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("mb-4 flex items-start justify-between gap-3", className)}
      {...props}
    />
  );
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn(className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("mt-4 border-t border-line pt-4", className)} {...props} />
  );
}
