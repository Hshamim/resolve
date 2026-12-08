import type { InputHTMLAttributes, LabelHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const field =
  "w-full rounded-lg border bg-white text-sm text-zinc-900 shadow-xs transition placeholder:text-zinc-400 focus:outline-hidden focus-visible:outline-hidden focus:ring-4 disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-500";
const okBorder = "border-zinc-200 hover:border-zinc-300 focus:border-accent-500 focus:ring-accent-500/15";
const errorBorder = "border-rose-300 focus:border-rose-500 focus:ring-rose-500/15";

type InputProps = InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode; invalid?: boolean; trailing?: ReactNode };

export function Input({ icon, invalid, trailing, className, ...props }: InputProps) {
  return (
    <div className={cn("relative", className)}>
      {icon && (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-zinc-400" aria-hidden>
          {icon}
        </span>
      )}
      <input
        aria-invalid={invalid || undefined}
        className={cn(field, invalid ? errorBorder : okBorder, "h-9", icon ? "pl-9" : "pl-3", trailing ? "pr-12" : "pr-3")}
        {...props}
      />
      {trailing && <span className="absolute inset-y-0 right-2 flex items-center">{trailing}</span>}
    </div>
  );
}

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean };

export function Textarea({ invalid, className, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(field, invalid ? errorBorder : okBorder, "resize-none px-3 py-2 leading-relaxed", className)}
      {...props}
    />
  );
}

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-[13px] font-medium text-zinc-700", className)} {...props} />;
}

export function FieldError({ id, children }: { id?: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 text-xs text-rose-600">
      {children}
    </p>
  );
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded border border-zinc-200 bg-zinc-50 px-1 font-sans text-[10px] font-medium text-zinc-500",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
