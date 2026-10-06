import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const fieldBase =
  "w-full rounded-md border border-line bg-surface px-4 b2 text-ink placeholder:text-ink-muted " +
  "outline-none transition-colors duration-200 " +
  "focus:border-primary-500 focus:ring-[3px] focus:ring-primary-200 " +
  "disabled:opacity-50 disabled:pointer-events-none " +
  "aria-invalid:border-danger aria-invalid:focus:ring-danger-soft";

type FieldMeta = {
  label?: string;
  hint?: string;
  error?: string;
};

function FieldWrapper({
  id,
  label,
  hint,
  error,
  children,
}: FieldMeta & { id?: string; children: React.ReactNode }) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="mb-1.5 block b3 font-medium text-ink">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 b4 text-danger" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 b4 text-ink-muted">{hint}</p>
      )}
    </div>
  );
}

export type InputProps = InputHTMLAttributes<HTMLInputElement> & FieldMeta;

export function Input({ label, hint, error, id, className, ...props }: InputProps) {
  return (
    <FieldWrapper id={id} label={label} hint={hint} error={error}>
      <input
        id={id}
        className={cn("h-11", fieldBase, className)}
        aria-invalid={!!error}
        {...props}
      />
    </FieldWrapper>
  );
}

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> &
  FieldMeta;

export function Textarea({
  label,
  hint,
  error,
  id,
  className,
  ...props
}: TextareaProps) {
  return (
    <FieldWrapper id={id} label={label} hint={hint} error={error}>
      <textarea
        id={id}
        className={cn("min-h-24 py-3", fieldBase, className)}
        aria-invalid={!!error}
        {...props}
      />
    </FieldWrapper>
  );
}
