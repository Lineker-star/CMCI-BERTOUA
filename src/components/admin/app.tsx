"use client";
import { Building2, CalendarDays, Church, FileText, FolderOpen, HandCoins, HeartHandshake, History as HistoryIcon, Images, Languages, LayoutDashboard, ListTree, LogOut, Mail, MailPlus, MapPin, Megaphone, Menu, Mic, Newspaper, Settings2, ShieldCheck, Sparkles, UserPlus, Users as UsersIcon, X, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { LANGS, LANG_CODES, isLang, m, pick, type Lang } from "@/lib/i18n";
import { HOME } from "@/lib/pages";
import { supabase } from "@/lib/supabase";
import type { Page, Setting } from "@/lib/types";
import { AuthForm, Offline } from "../account";
import { AuthProvider, I18nProvider, useAuth, useI18n } from "../providers";
import { Empty } from "../ui";
import { INBOXES, RESOURCES } from "./config";
import { Dashboard } from "./dashboard";
import { useRows } from "./db";
import { PageLinks } from "./fields";
import { History } from "./history";
import { InboxView, Users } from "./inbox";
import { Bundled, Library } from "./media";
import { Menus } from "./menus";
import { PageEdit, PagesList } from "./pages";
import { ResourceEdit, ResourceList } from "./resources";
import { SettingsEditor } from "./settings";
import { SharePost } from "./publish";
import { CodeStep, Security, useAccess, type Access } from "./security";
import { Head } from "./shell";
import { Texts } from "./texts";

const DICTS: Record<Lang, () => Promise<Record<string, string>>> = {
  fr: async () => ({}),
  en: async () => ({ ...(await import("@/i18n/en/site.json")).default, ...(await import("@/i18n/en/admin.json")).default }),
  es: async () => ({ ...(await import("@/i18n/es/site.json")).default, ...(await import("@/i18n/es/admin.json")).default }),
  ar: async () => ({ ...(await import("@/i18n/ar/site.json")).default, ...(await import("@/i18n/ar/admin.json")).default }),
  zh: async () => ({ ...(await import("@/i18n/zh/site.json")).default, ...(await import("@/i18n/zh/admin.json")).default }),
  ko: async () => ({ ...(await import("@/i18n/ko/site.json")).default, ...(await import("@/i18n/ko/admin.json")).default }),
};
const saved = () => { try { return localStorage.getItem("admin-lang") ?? undefined; } catch { return undefined; } };

export function AdminApp({ settings, images }: { settings: Setting[]; images: string[] }) {
  const [state, setState] = useState<{ lang: Lang; dict: Record<string, string> } | null>(null);
  const choose = (lang: Lang) => DICTS[lang]().then((dict) => {
    document.documentElement.lang = lang; document.documentElement.dir = LANGS[lang].dir;
    try { localStorage.setItem("admin-lang", lang); } catch { /* private mode */ }
    setState({ lang, dict });
  });
  useEffect(() => { const l = [saved(), ...navigator.languages.map((x) => x.slice(0, 2))].find(isLang) ?? "fr"; choose(l); }, []);
  if (!state) return <div className="min-h-svh bg-paper" />;
  return <I18nProvider lang={state.lang} dict={state.dict}><AuthProvider><Bundled value={images}><Gate choose={choose} logo={settings.find((s) => s.slug === "logo_url")?.value || "/logo.webp"} /></Bundled></AuthProvider></I18nProvider>;
}

function LangSelect({ choose }: { choose: (l: Lang) => void }) {
  const { t, lang } = useI18n();
  return <select aria-label={t("Langue de l’administration")} value={lang} onChange={(e) => choose(e.target.value as Lang)} className="field w-auto">{LANG_CODES.map((l) => <option key={l} value={l}>{LANGS[l].name}</option>)}</select>;
}

function Gate({ choose, logo }: { choose: (l: Lang) => void; logo: string }) {
  const { user, profile, loading } = useAuth(), { t } = useI18n(), staff = !!user && !!profile && profile.role !== "member";
  const { access, check } = useAccess(staff ? user.id : undefined);
  if (supabase && loading) return <p role="status" className="p-10">{t("Chargement…")}</p>;
  if (staff && !access) return <p role="status" className="p-10">{t("Chargement…")}</p>;
  if (staff && access?.ok) return <Shell choose={choose} logo={logo} access={access} check={check} />;
  return (
    <main className="min-h-svh bg-paper px-5 py-10"><div className="mx-auto max-w-xl">
      <div className="mb-8 flex items-center justify-between"><a href="/" target="_blank" className="flex items-center gap-3 font-display text-lg font-bold text-ink"><img src={logo} alt="" className="size-12 rounded-lg bg-white object-contain p-0.5" />{t("Administration")}</a><LangSelect choose={choose} /></div>
      {!supabase ? <Offline /> : !user ? <AuthForm after="/admin/" /> : staff ? <CodeStep onDone={check} /> : (
        <Empty>{t("Votre compte n’a pas accès à l’administration. Demandez à un administrateur de vous attribuer un rôle.")} <button type="button" onClick={() => supabase!.auth.signOut()} className="link">{t("Se déconnecter")}</button></Empty>
      )}
    </div></main>
  );
}

const ICONS: Record<string, LucideIcon> = { posts: Newspaper, adverts: Megaphone, sermons: Mic, programs: CalendarDays, events: Sparkles, gallery_items: Images, centres: MapPin, departments: Building2, contact_messages: Mail, prayer_requests: HeartHandshake, join_requests: UserPlus, donations: HandCoins, newsletter_subscribers: MailPlus };
const onHash = (cb: () => void) => { addEventListener("hashchange", cb); return () => removeEventListener("hashchange", cb); };

/** Requests nobody has opened yet, refreshed every minute. */
function useUnread(on: boolean, hash: string) {
  const [n, setN] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!on) return;
    const count = () => { if (document.visibilityState === "visible") for (const i of INBOXES) if (i.status) supabase!.from(i.table).select("id", { count: "exact", head: true }).eq("status", Object.keys(i.status)[0]).then(({ count }) => setN((o) => (o[i.table] === (count ?? 0) ? o : { ...o, [i.table]: count ?? 0 }))); };
    count();
    const timer = setInterval(count, 60_000);
    return () => clearInterval(timer);
  }, [on, hash]);
  const all = Object.values(n).reduce((a, b) => a + b, 0);
  useEffect(() => { document.title = `${all ? `(${all}) ` : ""}Administration | CMCI Bertoua`; }, [all]);
  return n;
}

function Shell({ choose, logo, access, check }: { choose: (l: Lang) => void; logo: string; access: Access; check: () => void }) {
  const { t, lang } = useI18n(), me = useAuth().profile!, admin = me.role === "admin";
  const hash = useSyncExternalStore(onHash, () => location.hash, () => "");
  const [, section = "", id = ""] = hash.replace(/^#/, "").split("/");
  const unread = useUnread(admin, hash);
  const [menu, setMenu] = useState(false);
  const pages = useRows<Page>("pages", "sort_order", true).rows;
  const links = useMemo<[string, string][]>(() => (pages ?? []).map((p) => [p.slug === HOME ? "/" : `/${p.slug}/`, pick(p.title, lang)]), [pages, lang]);
  const groups: [string, [string, string, LucideIcon][]][] = [
    ["", [["", m("Tableau de bord"), LayoutDashboard]]],
    [m("Site"), [["pages", m("Pages du site"), FileText], ["menus", m("Menus"), ListTree], ["media", m("Médiathèque"), FolderOpen], ["texts", m("Textes de l’interface"), Languages], ["settings", m("Réglages et apparence"), Settings2]]],
    [m("Contenu"), RESOURCES.map((r) => [r.table, r.title, ICONS[r.table] ?? Church])],
    ...(admin ? [[m("Demandes reçues"), INBOXES.map((i) => [i.table, i.title, ICONS[i.table]])] as [string, [string, string, LucideIcon][]]] : []),
    [m("Équipe"), [["history", m("Historique"), HistoryIcon], ...(admin ? [["users", m("Comptes et rôles"), UsersIcon], ["security", m("E-mails et sécurité"), ShieldCheck]] as [string, string, LucideIcon][] : [])]],
  ];
  const resource = RESOURCES.find((r) => r.table === section), box = admin ? INBOXES.find((i) => i.table === section) : undefined;
  let view: ReactNode = <Dashboard me={me} access={access} />;
  if (section === "pages") view = id ? <PageEdit key={id} slug={id} /> : <PagesList />;
  else if (section === "menus") view = <Menus />;
  else if (section === "media") view = <><Head title={t("Médiathèque")} /><Library /></>;
  else if (section === "texts") view = <Texts />;
  else if (section === "settings") view = <SettingsEditor />;
  else if (section === "history") view = <History />;
  else if (section === "users" && admin) view = <Users me={me} />;
  else if (section === "security" && admin) view = <Security access={access} check={check} />;
  else if (section === "share") view = <SharePost key={id} id={id} />;
  else if (resource) view = id ? <ResourceEdit key={`${section}${id}`} r={resource} id={id} /> : <ResourceList key={section} r={resource} />;
  else if (box) view = <InboxView key={section} box={box} />;
  return (
    <div className="min-h-svh bg-paper lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 z-30 bg-night text-white/85 lg:h-svh lg:overflow-y-auto">
        <div className="flex items-center justify-between px-4 py-2.5 lg:py-4"><a href="/" target="_blank" className="flex items-center gap-3 font-display font-bold text-white"><img src={logo} alt="" className="size-10 rounded-lg bg-white object-contain p-0.5" />{t("Administration")}</a>
          <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label={t("Menu")} className="grid size-11 place-items-center rounded-lg hover:bg-white/10 lg:hidden">{menu ? <X /> : <Menu />}</button></div>
        <nav aria-label={t("Administration")} className={`${menu ? "drop max-lg:absolute max-lg:inset-x-0 max-lg:top-full max-lg:max-h-[calc(100dvh-4rem)] max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:bg-night max-lg:shadow-2xl sm:max-lg:columns-2" : "hidden"} space-y-5 px-3 pb-6 lg:block`}>
          {groups.map(([name, items]) => <div key={name} className="break-inside-avoid">{name && <p className="mb-1 px-3 text-sm text-white/65">{t(name)}</p>}
            <ul>{items.map(([k, l, Icon]) => <li key={k}><a href={`#/${k}`} onClick={() => setMenu(false)} aria-current={section === k ? "page" : undefined} className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-[0.95rem] font-medium transition-colors hover:bg-white/10 aria-[current=page]:bg-white aria-[current=page]:text-ink"><Icon className="size-4.5 shrink-0" aria-hidden />{t(l)}{unread[k] > 0 && <span className="ms-auto rounded-full bg-ember px-2 text-sm font-bold text-night">{unread[k]}</span>}</a></li>)}</ul></div>)}
        </nav>
      </aside>
      <div className="min-w-0">
        <div className="flex items-center justify-end gap-3 border-b border-line bg-white px-5 py-3 sm:px-8"><p className="me-auto truncate text-sm">{me.full_name || me.email}</p><LangSelect choose={choose} /><button type="button" onClick={() => supabase!.auth.signOut()} className="btn-line"><LogOut className="size-4" aria-hidden /><span className="sr-only sm:not-sr-only">{t("Se déconnecter")}</span></button></div>
        <main className="p-5 sm:p-8"><PageLinks value={links}>{view}</PageLinks></main>
      </div>
    </div>
  );
}
