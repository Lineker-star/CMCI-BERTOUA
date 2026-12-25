import type { CSSProperties, ReactNode } from "react";

/** Responsive photo: local images have a 640 px variant for mobile networks. */
export function Photo({ src, alt, className = "", sizes = "(min-width: 1024px) 50vw, 100vw", priority = false, style }: { src: string; alt: string; className?: string; sizes?: string; priority?: boolean; style?: CSSProperties }) {
  const local = src.startsWith("/images/") && src.endsWith(".webp");
  return (
    <img src={src} srcSet={local ? `${src.replace(".webp", "-sm.webp")} 640w, ${src} 1600w` : undefined} sizes={local ? sizes : undefined} style={style}
      alt={alt} className={`object-cover ${className}`} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" />
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line bg-paper px-6 py-14 text-center">{children}</p>;
}
/** Renders article text: blank lines, "## " headings, "- " lists and links. */
export function RichText({ text, className = "text-lg" }: { text: string; className?: string }) {
  const inline = (s: string) =>
    s.split(/(https?:\/\/[^\s)]+)/g).map((part, i) => (i % 2 ? <a key={i} href={part} className="link break-words" target="_blank" rel="noopener noreferrer">{part}</a> : part));
  return (
    <div className={`space-y-5 leading-relaxed ${className}`}>
      {text.replace(/\r/g, "").split(/\n{2,}/).map((b, i) => {
        if (b.startsWith("## ")) return <h2 key={i} className="pt-4 text-2xl font-bold">{b.slice(3)}</h2>;
        const lines = b.split("\n");
        if (lines.every((l) => l.startsWith("- "))) return <ul key={i} className="list-disc space-y-2 ps-6 marker:text-brick">{lines.map((l, k) => <li key={k}>{inline(l.slice(2))}</li>)}</ul>;
        return <p key={i} className="whitespace-pre-line">{inline(b)}</p>;
      })}
    </div>
  );
}
