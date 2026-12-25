"use client";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ComponentProps, type ReactNode } from "react";
import type { PageData } from "@/lib/data";
import { LANGS, fill, href as toHref, localizeRow, type Lang, type T } from "@/lib/i18n";
import { fetchCached, type Only } from "@/lib/live";
import { supabase } from "@/lib/supabase";
import { themeVars } from "@/lib/utils";
import type { CollectionName, Collections } from "@/lib/types";

// ───────────── Language ─────────────
type I18n = { lang: Lang; t: T; to: (href: string | null | undefined) => string };
const I18nCtx = createContext<I18n>({ lang: "fr", t: fill, to: (h) => toHref(h, "fr") });
export const useI18n = () => useContext(I18nCtx);

export function I18nProvider({ lang, dict, texts = [], children }: { lang: Lang; dict: Record<string, string>; texts?: Collections["ui_texts"][]; children: ReactNode }) {
  const value = useMemo<I18n>(() => {
    const own = new Map(texts.map((x) => [x.slug, x.value]));
    return { lang, to: (h) => toHref(h, lang), t: (s, vars) => fill(own.get(s)?.[lang] || dict[s] || (lang === "fr" ? own.get(s)?.fr : "") || s, vars) };
  }, [lang, dict, texts]);
  return <I18nCtx value={value}>{children}</I18nCtx>;
}

/** Link that stays in the visitor's language; external links open in a new tab. */
export function L({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string | null | undefined }) {
  const { to } = useI18n();
  const h = to(href);
  if (/^https?:/i.test(h)) return <a href={h} target="_blank" rel="noopener noreferrer" {...(props as ComponentProps<"a">)} />;
  if (/^(mailto:|tel:|#)/i.test(h)) return <a href={h} {...(props as ComponentProps<"a">)} />;
  return <Link href={h} {...props} />;
}

// ───────────── Content ─────────────
const PageCtx = createContext<PageData>({});
export const PageDataProvider = ({ data, children }: { data: PageData; children: ReactNode }) => <PageCtx value={data}>{children}</PageCtx>;
const NONE: never[] = [];

/** Starts from the content baked in at build time, then shows what is in the database now. */
export function useRaw<K extends CollectionName>(name: K, initial?: Collections[K][], only?: Only): Collections[K][] {
  const page = useContext(PageCtx)[name] as Collections[K][] | undefined;
  const first = initial ?? page ?? (NONE as Collections[K][]);
  const [live, setLive] = useState<Collections[K][] | null>(null);
  const [col, val] = only ?? [];
  useEffect(() => {
    let on = true;
    fetchCached(name, col && val ? [col, val] : undefined).then((r) => on && r && setLive(r));
    return () => { on = false; };
  }, [name, col, val]);
  return useMemo(() => {
    if (!live) return first;
    const known = new Map(first.map((r) => [r.slug, r as { translations?: object }]));
    const added = name === "site_settings" ? first.filter((r) => !live.some((x) => x.slug === r.slug)) : [];
    return [...live, ...added].map((r) => ("translations" in r || !known.has(r.slug) ? r : { ...r, translations: known.get(r.slug)!.translations }));
  }, [live, first, name]);
}
export function useLive<K extends CollectionName>(name: K, initial?: Collections[K][]) {
  const { lang } = useI18n();
  const rows = useRaw(name, initial);
  return useMemo(() => rows.map((r) => localizeRow(r, lang)), [rows, lang]);
}

// ───────────── Settings and account ─────────────
export type Settings = Record<string, string>;
export type Role = "member" | "editor" | "admin";
export type Profile = { id: string; email: string | null; full_name: string | null; phone: string | null; locality: string | null; role: Role };
type Auth = { user: User | null; profile: Profile | null; loading: boolean; refresh: () => void };
const SettingsCtx = createContext<Settings>({});
const NavCtx = createContext<Collections["nav_items"][]>([]);
const AuthCtx = createContext<Auth>({ user: null, profile: null, loading: true, refresh: () => {} });
export const useSettings = () => useContext(SettingsCtx);
export const useNav = () => useContext(NavCtx);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(!!supabase);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser((old) => (old?.id === session?.user.id ? old : session?.user ?? null));
      if (!session) { setProfile(null); setLoading(false); }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!supabase || !user) return;
    let on = true;
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (on) { setProfile(data as Profile | null); setLoading(false); }
    });
    return () => { on = false; };
  }, [user, version]);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const auth = useMemo(() => ({ user, profile, loading, refresh }), [user, profile, loading, refresh]);
  return <AuthCtx value={auth}>{children}</AuthCtx>;
}


export function SiteProviders({ lang, dict, settings, nav, texts, children }: { lang: Lang; dict: Record<string, string>; settings: Collections["site_settings"][]; nav: Collections["nav_items"][]; texts: Collections["ui_texts"][]; children: ReactNode }) {
  const uiTexts = useRaw("ui_texts", texts);
  return (
    <I18nProvider lang={lang} dict={dict} texts={uiTexts}>
      <AuthProvider><SiteData settings={settings} nav={nav}>{children}</SiteData></AuthProvider>
    </I18nProvider>
  );
}
function SiteData({ settings, nav, children }: { settings: Collections["site_settings"][]; nav: Collections["nav_items"][]; children: ReactNode }) {
  const rows = useLive("site_settings", settings);
  const items = useLive("nav_items", nav);
  const { lang } = useI18n();
  const value = useMemo(() => Object.fromEntries(rows.map((r) => [r.slug, r.value])), [rows]);
  useEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(themeVars(value))) root.style.setProperty(k, v);
    if (value.animations?.trim().toLowerCase() === "non") root.removeAttribute("data-anim");
  }, [value]);
  useEffect(() => { try { if (window.parent === window) localStorage.setItem("lang", lang); } catch { /* private mode */ } }, [lang]);
  return <SettingsCtx value={value}><NavCtx value={items}>{children}</NavCtx></SettingsCtx>;
}
export const isRtl = (lang: Lang) => LANGS[lang].dir === "rtl";
