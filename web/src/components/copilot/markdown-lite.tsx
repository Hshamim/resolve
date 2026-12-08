import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/cn";

// Renders the contract's "markdown-light": paragraphs, "- " bullet lists and **bold**.
// Builds React nodes (never HTML strings), so model output can't inject markup.

function inline(text: string, keyPrefix: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-${index}`} className="font-semibold text-zinc-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={`${keyPrefix}-${index}`}>{part}</Fragment>;
  });
}

type Block = { type: "p"; lines: string[] } | { type: "ul"; items: string[] };

function parse(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const last = blocks[blocks.length - 1];
    if (!line.trim()) {
      blocks.push({ type: "p", lines: [] });
    } else if (bullet) {
      if (last?.type === "ul") last.items.push(bullet[1]);
      else blocks.push({ type: "ul", items: [bullet[1]] });
    } else if (last?.type === "p") {
      last.lines.push(line);
    } else {
      blocks.push({ type: "p", lines: [line] });
    }
  }
  return blocks.filter((b) => (b.type === "p" ? b.lines.length > 0 : b.items.length > 0));
}

export function MarkdownLite({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("space-y-2.5 text-[13px] leading-relaxed text-zinc-700", className)}>
      {parse(text).map((block, index) =>
        block.type === "ul" ? (
          <ul key={index} className="space-y-1 pl-1">
            {block.items.map((item, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-[0.6em] size-1 shrink-0 rounded-full bg-zinc-400" aria-hidden />
                <span>{inline(item, `${index}-${i}`)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={index}>
            {block.lines.map((line, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {inline(line, `${index}-${i}`)}
              </Fragment>
            ))}
          </p>
        ),
      )}
    </div>
  );
}
