import { Suspense, type ReactNode } from "react";
import { AppShell, AppShellFallback } from "@/components/shell/app-shell";
import { ToastProvider } from "@/components/ui/toast";
import { isApiError } from "@/lib/api/errors";
import { getMe, getRefunds, getTickets } from "@/lib/api/server";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <Suspense fallback={<AppShellFallback />}>
        <AuthenticatedShell>{children}</AuthenticatedShell>
      </Suspense>
    </ToastProvider>
  );
}

// Sidebar counts are nice-to-have: an API error there must not take the page down.
function optional<T>(promise: Promise<T>): Promise<T | null> {
  return promise.catch((error: unknown) => {
    if (isApiError(error)) return null;
    throw error; // redirects and notFound() keep working
  });
}

async function AuthenticatedShell({ children }: { children: ReactNode }) {
  const me = await getMe();
  const [tickets, pending] = await Promise.all([
    optional(getTickets("open")),
    optional(getRefunds("pending_approval")),
  ]);

  const approvals = pending
    ? me.role === "manager"
      ? pending.data.length
      : pending.data.filter((refund) => refund.requested_by.id === me.id).length
    : null;

  return (
    <AppShell user={me} counts={tickets?.meta.counts ?? null} approvals={approvals}>
      {children}
    </AppShell>
  );
}
