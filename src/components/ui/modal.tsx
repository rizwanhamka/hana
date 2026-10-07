"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { CloseIcon } from "@solar-icons/react/linear";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { CardHeader } from "./card";

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function Modal({ open, onClose, title, children, footer }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    panelRef.current
      ?.querySelector<HTMLElement>("button")
      ?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "w-full max-w-md rounded-xl border border-line bg-surface p-5 shadow-lift"
        )}
      >
        <CardHeader className="mb-3">
          <p className="h4 text-ink">{title}</p>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="h-8 w-8"
          >
            <CloseIcon className="size-4" aria-hidden />
          </Button>
        </CardHeader>
        <div className="b2 text-ink">{children}</div>
        {footer && (
          <div className="mt-4 flex justify-end gap-2 border-t border-line pt-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
