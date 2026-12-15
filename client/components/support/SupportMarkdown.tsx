import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/**
 * Tiny, safe Markdown renderer for assistant replies: paragraphs, **bold**, *italic*,
 * `code`, bullet/numbered lists and [links](…). Builds React nodes (never innerHTML).
 * Internal links ("/reservations") route in-app; external https links open in a new tab.
 */

type Block =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] };

export function parseSupportMarkdown(src: string): Block[] {
  const blocks: Block[] = [];
  const lines = String(src || "").replace(/\r\n/g, "\n").split("\n");
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.join("\n") });
    para = [];
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const ul = line.match(/^\s*[-*•]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ul || ol) {
      flush();
      const kind = ul ? "ul" : "ol";
      const text = (ul || ol)![1];
      const last = blocks[blocks.length - 1];
      if (last && last.type === kind) last.items.push(text);
      else blocks.push({ type: kind, items: [text] } as Block);
      continue;
    }
    if (!line.trim()) {
      flush();
      continue;
    }
    para.push(line.replace(/^#{1,6}\s+/, ""));
  }
  flush();
  return blocks;
}

const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\)|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;

export function safeSupportHref(href: string): { internal: boolean; href: string } | null {
  const h = href.trim();
  if (/^\/(?!\/)[^\s]*$/.test(h)) return { internal: true, href: h };
  if (/^https:\/\/[^\s]+$/i.test(h)) return { internal: false, href: h };
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(h)) return { internal: false, href: h };
  return null;
}

function renderInline(text: string, onNavigate?: () => void): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const m of text.matchAll(INLINE)) {
    const token = m[0];
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    if (token.startsWith("**")) {
      out.push(<strong key={key++} className="font-semibold">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("[")) {
      const lm = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      const safe = lm ? safeSupportHref(lm[2]) : null;
      if (lm && safe) {
        const cls = "font-medium text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary";
        out.push(
          safe.internal ? (
            <Link key={key++} to={safe.href} className={cls} onClick={onNavigate}>
              {lm[1]}
            </Link>
          ) : (
            <a key={key++} href={safe.href} target="_blank" rel="noopener noreferrer" className={cls}>
              {lm[1]}
            </a>
          ),
        );
      } else {
        out.push(lm ? lm[1] : token);
      }
    } else if (token.startsWith("`")) {
      out.push(
        <code key={key++} className="rounded bg-muted px-1 py-0.5 text-[0.85em]">
          {token.slice(1, -1)}
        </code>,
      );
    } else {
      out.push(<em key={key++}>{token.slice(1, -1)}</em>);
    }
    last = at + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out.map((n, i) =>
    typeof n === "string" ? (
      <Fragment key={`t${i}`}>
        {n.split("\n").map((part, j, arr) => (
          <Fragment key={j}>
            {part}
            {j < arr.length - 1 ? <br /> : null}
          </Fragment>
        ))}
      </Fragment>
    ) : (
      n
    ),
  );
}

export function SupportMarkdown({
  text,
  className,
  onNavigate,
}: {
  text: string;
  className?: string;
  /** Called when an in-app link is followed (e.g. to close the floating panel on mobile). */
  onNavigate?: () => void;
}) {
  const blocks = parseSupportMarkdown(text);
  return (
    <div className={cn("space-y-2 break-words", className)}>
      {blocks.map((b, i) =>
        b.type === "p" ? (
          <p key={i}>{renderInline(b.text, onNavigate)}</p>
        ) : b.type === "ul" ? (
          <ul key={i} className="ml-4 list-disc space-y-1 marker:text-primary/60">
            {b.items.map((it, j) => (
              <li key={j}>{renderInline(it, onNavigate)}</li>
            ))}
          </ul>
        ) : (
          <ol key={i} className="ml-4 list-decimal space-y-1 marker:text-primary/60">
            {b.items.map((it, j) => (
              <li key={j}>{renderInline(it, onNavigate)}</li>
            ))}
          </ol>
        ),
      )}
    </div>
  );
}

export default SupportMarkdown;
