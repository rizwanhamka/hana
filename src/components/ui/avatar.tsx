import type { HTMLAttributes } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export type AvatarProps = HTMLAttributes<HTMLSpanElement> & {
  name?: string;
  src?: string;
};

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export function Avatar({ className, name, src, ...props }: AvatarProps) {
  return (
    <span
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-100 b3 font-semibold text-primary-700",
        className
      )}
      role="img"
      aria-label={name ?? "Avatar"}
      {...props}
    >
      {src ? (
        <Image
          src={src}
          alt={name ?? "Avatar"}
          width={40}
          height={40}
          unoptimized
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden>{name ? initials(name) : "🌸"}</span>
      )}
    </span>
  );
}
