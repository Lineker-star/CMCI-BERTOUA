"use client";
import type { ReactNode } from "react";
import { youtubeId } from "@/lib/utils";
import { L } from "./providers";
import { Photo } from "./ui";

const INLINE = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^)\s]+\)|https?:\/\/[^\s)]+)/g;
function inline(s: string): ReactNode[] {
  return s.split(INLINE).map((p, i) => {
    if (i % 2 === 0) return p;
    if (p.startsWith("**")) return <strong key={i} className="font-semibold text-ink">{p.slice(2, -2)}</strong>;
    if (p.startsWith("*")) return <em key={i}>{p.slice(1, -1)}</em>;
    const link = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    return <L key={i} href={link ? link[2] : p} className="link break-words">{link ? link[1] : p}</L>;
  });
}
/** Article text: headings, lists, quotes, photos, videos and buttons, written with simple marks. */
export function RichText({ text, className = "text-lg" }: { text: string; className?: string }) {
  return (
    <div className={`space-y-5 leading-relaxed ${className}`}>
      {text.replace(/\r/g, "").trim().split(/\n{2,}/).map((b, i) => {
        const lines = b.split("\n"), all = (r: RegExp) => lines.every((l) => r.test(l));
        if (/^#{2,3} /.test(b)) {
          const [first, ...rest] = lines, big = b.startsWith("## "), title = first.replace(/^#+ /, "");
          return <div key={i} className="space-y-3">{big ? <h2 className="pt-4 text-2xl font-bold sm:text-3xl">{inline(title)}</h2> : <h3 className="pt-2 text-xl font-semibold">{inline(title)}</h3>}{rest.length > 0 && <p className="whitespace-pre-line">{inline(rest.join("\n"))}</p>}</div>;
        }
        if (/^-{3,}$/.test(b)) return <hr key={i} className="my-8 border-line" />;
        if (all(/^- /)) return <ul key={i} className="list-disc space-y-2 ps-6 marker:text-brick">{lines.map((l, k) => <li key={k}>{inline(l.slice(2))}</li>)}</ul>;
        if (all(/^\d+[.)] /)) return <ol key={i} className="list-decimal space-y-2 ps-6 marker:font-semibold marker:text-brick">{lines.map((l, k) => <li key={k}>{inline(l.replace(/^\d+[.)] /, ""))}</li>)}</ol>;
        if (all(/^> ?/)) return <blockquote key={i} className="rounded-2xl bg-sky px-6 py-5 font-display text-xl font-medium leading-snug text-ink"><p className="whitespace-pre-line">{inline(lines.map((l) => l.replace(/^> ?/, "")).join("\n"))}</p></blockquote>;
        const image = b.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
        if (image && /^(\/|https?:)/i.test(image[2])) return <figure key={i}><Photo src={image[2]} alt={image[1]} className="w-full rounded-2xl" />{image[1] && <figcaption className="mt-2 text-sm">{image[1]}</figcaption>}</figure>;
        const video = b.match(/^@\[video\]\(([^)\s]+)\)$/), id = video && youtubeId(video[1]);
        if (id) return <iframe key={i} src={`https://www.youtube-nocookie.com/embed/${id}`} title="YouTube" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" className="aspect-video w-full rounded-2xl bg-night" />;
        const button = b.match(/^\[\[([^\]]+)\]\]\(([^)\s]+)\)$/);
        if (button) return <p key={i}><L href={button[2]} className="btn-brick btn-lg">{button[1]}</L></p>;
        return <p key={i} className="whitespace-pre-line">{inline(b)}</p>;
      })}
    </div>
  );
}
