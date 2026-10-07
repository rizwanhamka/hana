import type { ButtonHTMLAttributes } from "react";
import { LoaderIcon } from "@solar-icons/react/linear";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const button = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold select-none " +
    "transition-all duration-200 [transition-timing-function:var(--ease-bounce)] " +
    "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-200 " +
    "disabled:opacity-50 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        primary:
          "bg-primary-500 text-white hover:bg-primary-400 hover:-translate-y-px " +
          "shadow-[0_4px_0_var(--color-primary-600)] active:translate-y-[2px] active:shadow-[0_2px_0_var(--color-primary-600)]",
        secondary:
          "bg-secondary-500 text-white hover:bg-secondary-400 hover:-translate-y-px " +
          "shadow-[0_4px_0_var(--color-secondary-600)] active:translate-y-[2px] active:shadow-[0_2px_0_var(--color-secondary-600)]",
        soft: "bg-primary-100 text-primary-700 hover:bg-primary-200",
        outline: "border border-line bg-surface text-ink hover:bg-primary-10",
        ghost: "text-ink-muted hover:bg-surface-alt hover:text-ink",
        danger: "bg-danger text-white hover:brightness-95",
      },
      size: {
        sm: "h-8 px-3 b3",
        md: "h-10 px-5 b3",
        lg: "h-12 px-6 b2",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof button> & { loading?: boolean };

export function Button({
  className,
  variant,
  size,
  loading,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(button({ variant, size }), className)}
      aria-busy={loading}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <LoaderIcon className="size-4 animate-spin shrink-0" aria-hidden />}
      {children}
    </button>
  );
}
