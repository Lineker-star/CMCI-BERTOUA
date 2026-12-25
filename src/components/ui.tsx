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
