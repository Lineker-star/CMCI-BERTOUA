import type { ReactNode } from "react";

/** Responsive photo: local images have a 640 px variant for mobile networks. */
export function Photo({ src, alt, className = "", sizes = "(min-width: 1024px) 50vw, 100vw", priority = false }: { src: string; alt: string; className?: string; sizes?: string; priority?: boolean }) {
  const local = src.startsWith("/images/") && src.endsWith(".webp");
  return (
    <img src={src} srcSet={local ? `${src.replace(".webp", "-sm.webp")} 640w, ${src} 1600w` : undefined} sizes={local ? sizes : undefined}
      alt={alt} className={`object-cover ${className}`} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" />
  );
}

export function PageHero({ title, children, image, position = "center" }: { title: string; children?: ReactNode; image: string; position?: string }) {
  return (
    <section className="relative isolate overflow-hidden bg-night text-white">
      <div className="absolute inset-0 -z-10" style={{ ["--pos" as string]: position }}>
        <Photo src={image} alt="" priority sizes="100vw" className="h-full w-full object-[var(--pos)]" />
        <div className="absolute inset-0 bg-gradient-to-r from-night/95 via-night/65 to-night/10" />
      </div>
      <div className="wrap flex min-h-[340px] flex-col justify-end pb-12 pt-24 sm:min-h-[400px] sm:pb-16">
        <h1 className="h1 rise max-w-3xl text-white">{title}</h1>
        {children && <div className="rise mt-5 max-w-2xl text-lg leading-relaxed text-white/90 [animation-delay:120ms]">{children}</div>}
      </div>
    </section>
  );
}

export function Heading({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div className="max-w-2xl">
        <h2 className="h2">{title}</h2>
        {children && <p className="mt-3 text-lg leading-relaxed">{children}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line bg-paper px-6 py-14 text-center">{children}</p>;
}

/** Renders article text: blank lines, "## " headings, "- " lists and links. */
export function RichText({ text }: { text: string }) {
  const inline = (s: string) =>
    s.split(/(https?:\/\/[^\s)]+)/g).map((part, i) => (i % 2 ? <a key={i} href={part} className="link break-words" target="_blank" rel="noopener noreferrer">{part}</a> : part));
  return (
    <div className="space-y-5 text-lg leading-relaxed">
      {text.replace(/\r/g, "").split(/\n{2,}/).map((b, i) => {
        if (b.startsWith("## ")) return <h2 key={i} className="pt-4 text-2xl font-bold">{b.slice(3)}</h2>;
        const lines = b.split("\n");
        if (lines.every((l) => l.startsWith("- "))) return <ul key={i} className="list-disc space-y-2 pl-6 marker:text-brick">{lines.map((l) => <li key={l}>{inline(l.slice(2))}</li>)}</ul>;
        return <p key={i} className="whitespace-pre-line">{inline(b)}</p>;
      })}
    </div>
  );
}
