"use client";

import { ArrowRight, Info, LockKeyhole, Mail, ShieldCheck, UserRound } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api/errors";
import { signIn } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { safeNextPath } from "@/lib/session";

const DEMO_ACCOUNTS = [
  { email: "maya@kestrel.test", name: "Maya", role: "Agent", hint: "Works tickets with Copilot", icon: UserRound },
  { email: "tom@kestrel.test", name: "Tom", role: "Manager", hint: "Approves big refunds", icon: ShieldCheck },
] as const;

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const expired = params.get("expired") === "1";
  const next = safeNextPath(params.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setPending(true);
    try {
      await signIn(email, password);
      router.replace(next);
      router.refresh();
    } catch (err) {
      setPending(false);
      if (isApiError(err) && err.status === 422) {
        const emailError = err.fieldError("email");
        const passwordError = err.fieldError("password");
        if (emailError || passwordError) setFieldErrors({ email: emailError, password: passwordError });
        else setError(err.message);
      } else {
        setError(isApiError(err) ? err.message : "Sign-in failed. Please try again.");
      }
    }
  }

  function fillDemo(account: (typeof DEMO_ACCOUNTS)[number]) {
    setEmail(account.email);
    setPassword("password");
    setError(null);
    setFieldErrors({});
    document.getElementById("login-submit")?.focus();
  }

  return (
    <div className="mt-8">
      {expired && !error && (
        <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-accent-100 bg-accent-50 px-3 py-2.5 text-[13px] text-accent-800">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          Your session ended. Please sign in again.
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div>
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="you@company.com"
            icon={<Mail className="size-4" />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            invalid={!!fieldErrors.email}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
            required
          />
          <FieldError id="email-error">{fieldErrors.email}</FieldError>
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            icon={<LockKeyhole className="size-4" />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            invalid={!!fieldErrors.password}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
            required
          />
          <FieldError id="password-error">{fieldErrors.password}</FieldError>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">
            {error}
          </p>
        )}

        <Button id="login-submit" type="submit" variant="primary" className="h-10 w-full" loading={pending}>
          {pending ? "Signing in…" : "Sign in"}
          {!pending && <ArrowRight className="size-4" aria-hidden />}
        </Button>
      </form>

      <div className="mt-8">
        <div className="flex items-center gap-3 text-xs font-medium text-zinc-400">
          <span className="h-px flex-1 bg-zinc-200" />
          Try a demo account
          <span className="h-px flex-1 bg-zinc-200" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {DEMO_ACCOUNTS.map((account) => {
            const selected = email === account.email;
            return (
              <button
                key={account.email}
                type="button"
                onClick={() => fillDemo(account)}
                aria-pressed={selected}
                className={cn(
                  "group rounded-xl border px-3 py-3 text-left transition",
                  selected
                    ? "border-accent-300 bg-accent-50/60 ring-4 ring-accent-500/10"
                    : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50",
                )}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-md",
                      selected ? "bg-accent-600 text-white" : "bg-zinc-100 text-zinc-500 group-hover:text-zinc-700",
                    )}
                  >
                    <account.icon className="size-3.5" aria-hidden />
                  </span>
                  <span className="text-[13px] font-semibold text-zinc-900">{account.name}</span>
                  <span className="text-xs text-zinc-400">{account.role}</span>
                </span>
                <span className="mt-1.5 block text-xs text-zinc-500">{account.hint}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-center text-xs text-zinc-400">Fills in the email and the demo password.</p>
      </div>
    </div>
  );
}

export function LoginFormSkeleton() {
  return (
    <div className="mt-8 space-y-4" aria-hidden>
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}
