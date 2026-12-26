"use client";
import { CalendarDays, HeartHandshake, House, MapPin, Mic, type LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { L, useI18n, useNav } from "./providers";

/** Quick access at thumb height, on phones held upright. A page taken out of every menu leaves the bar too. */
export function TabBar() {
  const { t } = useI18n(), path = usePathname().replace(/^\/[a-z]{2}(?=\/)/, "") || "/";
  const known = new Set(useNav().map((n) => n.href));
  const tabs = ([["/", t("Accueil"), House], ["/programmes/", t("Programmes"), CalendarDays], ["/sermons/", t("Sermons"), Mic], ["/centres/", t("Centres"), MapPin], ["/priere/", t("Prière"), HeartHandshake]] as [string, string, LucideIcon][]).filter(([h]) => h === "/" || known.has(h));
  if (tabs.length < 3) return null;
  return (
    <nav aria-label={t("Accès rapide")} className="tabbar fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 text-body backdrop-blur-md">
      <ul className="mx-auto grid h-16 max-w-lg auto-cols-fr grid-flow-col">
        {tabs.map(([h, label, Icon]) => (
          <li key={h} className="min-w-0">
            <L href={h} aria-current={(h === "/" ? path === "/" : path.startsWith(h)) ? "page" : undefined} className="group flex h-full flex-col items-center justify-center gap-0.5 text-[0.72rem] font-medium tracking-tight aria-[current=page]:font-bold aria-[current=page]:text-blue">
              <span className="grid h-7 w-12 place-items-center rounded-full transition-[background-color,transform] duration-300 group-active:scale-90 group-aria-[current=page]:bg-sky"><Icon className="size-5" aria-hidden /></span>
              <span className="max-w-full truncate px-0.5">{label}</span>
            </L>
          </li>
        ))}
      </ul>
    </nav>
  );
}
