import { Compass } from "lucide-react";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-zinc-50 px-6">
      <LogoMark className="mb-2 size-9" />
      <EmptyState
        icon={<Compass className="size-5" />}
        title="Page not found"
        description="The page you're looking for doesn't exist or has moved."
        action={
          <Link href="/tickets" className={buttonClasses({ size: "sm", variant: "primary" })}>
            Back to the inbox
          </Link>
        }
      />
    </div>
  );
}
