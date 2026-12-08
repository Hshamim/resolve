import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { LoginForm, LoginFormSkeleton } from "@/components/auth/login-form";
import { ProductPreview } from "@/components/auth/product-preview";
import { getSessionToken } from "@/lib/api/server";
import { callApi } from "@/lib/api/upstream";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="grid min-h-full bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>

      <div className="flex min-h-full flex-col px-6 py-7 sm:px-10">
        <Logo />
        <main className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[380px]">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Sign in to Resolve</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-zinc-500">
              AI support copilot that looks things up, drafts replies and asks before it spends money.
            </p>
            <Suspense fallback={<LoginFormSkeleton />}>
              <LoginForm />
            </Suspense>
          </div>
        </main>
        <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
          <span>Demo workspace: Kestrel Outdoor Co.</span>
          <span>Built by Shamim Hosen</span>
        </footer>
      </div>

      <ProductPreview />
    </div>
  );
}

/** A visitor who is still signed in goes straight to the inbox. */
async function RedirectIfSignedIn() {
  const token = await getSessionToken();
  if (!token) return null;
  const me = await callApi({ path: "me", token, timeoutMs: 5_000 });
  if (me.status === 200) redirect("/tickets");
  return null;
}
