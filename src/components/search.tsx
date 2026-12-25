"use client";
import { useEffect, useState } from "react";
import { matches } from "@/lib/utils";
import { SearchBox } from "./filters";
import { useI18n } from "./providers";
import { Empty } from "./ui";

export type Hit = { kind: string; title: string; text: string; href: string };
export function SiteSearch({ index }: { index: Hit[] }) {
  const [q, setQ] = useState(""), { t, to } = useI18n();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the query string is unknown at build time
  useEffect(() => setQ(new URLSearchParams(location.search).get("q") ?? ""), []);
  const hits = q.trim().length > 1 ? index.filter((h) => matches(q, h.kind, h.title, h.text)) : [];
  return (
    <div className="mx-auto max-w-3xl">
      <SearchBox value={q} onChange={(v) => { setQ(v); history.replaceState(null, "", v ? `?q=${encodeURIComponent(v)}` : location.pathname); }} placeholder={t("Que cherchez-vous ?")} />
      <p role="status" className="my-6">{q.trim().length > 1 ? t("Résultats : {n}", { n: hits.length }) : t("Pages, sermons, articles, centres, programmes et départements.")}</p>
      {q.trim().length > 1 && !hits.length && <Empty>{t("Rien trouvé pour « {q} ». Essayez un mot plus court.", { q })}</Empty>}
      <ul className="divide-y divide-line">
        {hits.slice(0, 40).map((h) => (
          <li key={h.kind + h.href + h.title}><a href={to(h.href)} className="group block py-4 transition-[padding] hover:ps-3"><span className="text-sm text-brick">{h.kind}</span><span className="block font-display text-lg font-semibold text-ink group-hover:text-blue">{h.title}</span><span className="line-clamp-2">{h.text}</span></a></li>
        ))}
      </ul>
    </div>
  );
}
