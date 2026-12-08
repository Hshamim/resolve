import { Lock, StickyNote } from "lucide-react";
import { ChannelIcon, ViaCopilotBadge } from "@/components/domain/badges";
import { Avatar } from "@/components/ui/avatar";
import { Time } from "@/components/ui/time";
import { cn } from "@/lib/cn";
import type { TicketChannel, TicketMessage } from "@/lib/types";

export function Thread({
  messages,
  channel,
  createdAt,
  customerName,
}: {
  messages: TicketMessage[];
  channel: TicketChannel;
  createdAt: string;
  customerName: string;
}) {
  return (
    <ol className="mx-auto max-w-3xl space-y-5" aria-label="Conversation">
      <li className="flex items-center gap-3 text-[11px] text-zinc-400">
        <span className="h-px flex-1 bg-zinc-200" />
        <span className="inline-flex items-center gap-1.5">
          <ChannelIcon channel={channel} className="size-3" />
          {customerName} opened this ticket by {channel} · <Time iso={createdAt} format="datetime" />
        </span>
        <span className="h-px flex-1 bg-zinc-200" />
      </li>
      {messages.map((message) => (
        <li key={message.id} className="animate-fade-in">
          {message.author_type === "note" ? (
            <InternalNote message={message} />
          ) : (
            <MessageBubble message={message} />
          )}
        </li>
      ))}
    </ol>
  );
}

function MessageBubble({ message }: { message: TicketMessage }) {
  const fromAgent = message.author_type === "agent";
  return (
    <article className={cn("flex gap-3", fromAgent && "flex-row-reverse")} aria-label={`${fromAgent ? "Reply" : "Message"} from ${message.author_name}`}>
      <Avatar name={message.author_name} size="md" className="mt-5" />
      <div className={cn("min-w-0 max-w-[85%] sm:max-w-[78%]", fromAgent && "flex flex-col items-end")}>
        <div className={cn("mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs", fromAgent && "flex-row-reverse")}>
          <span className="font-semibold text-zinc-900">{message.author_name}</span>
          <span className="text-zinc-400">{fromAgent ? "replied" : "wrote"}</span>
          <Time iso={message.created_at} className="text-zinc-400" />
          {message.via_copilot && <ViaCopilotBadge />}
        </div>
        <div
          className={cn(
            "rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed whitespace-pre-wrap break-words",
            fromAgent
              ? "rounded-tr-md bg-accent-600 text-white shadow-xs shadow-accent-900/10"
              : "rounded-tl-md border border-zinc-200/80 bg-white text-zinc-800 shadow-xs",
          )}
        >
          {message.body}
        </div>
      </div>
    </article>
  );
}

function InternalNote({ message }: { message: TicketMessage }) {
  return (
    <article className="mx-auto max-w-[92%] rounded-xl border border-amber-200 bg-amber-50 px-4 py-3" aria-label={`Internal note from ${message.author_name}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
          <StickyNote className="size-3.5" aria-hidden />
          Internal note
        </span>
        <span className="text-amber-700/80">
          {message.author_name} · <Time iso={message.created_at} />
        </span>
        {message.via_copilot && <ViaCopilotBadge />}
        <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-amber-700/70">
          <Lock className="size-3" aria-hidden />
          Team only
        </span>
      </div>
      <p className="mt-1.5 text-[13px] leading-relaxed whitespace-pre-wrap text-amber-950/90">{message.body}</p>
    </article>
  );
}
