"use client";
import type { User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { fetchPublished, toSettings, type Settings } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import type { CollectionName, Collections } from "@/lib/types";

/** Starts from the content baked in at build time, then shows what is in the database now. */
export function useLive<K extends CollectionName>(name: K, initial: Collections[K][]) {
  const [rows, setRows] = useState(initial);
  useEffect(() => {
    let on = true;
    fetchPublished(name).then((r) => on && r && setRows(r));
    return () => { on = false; };
  }, [name]);
  return rows;
}

export type Role = "member" | "editor" | "admin";
export type Profile = { id: string; email: string | null; full_name: string | null; phone: string | null; locality: string | null; role: Role };
type Auth = { user: User | null; profile: Profile | null; loading: boolean; refresh: () => void };

const SettingsCtx = createContext<Settings>({});
const AuthCtx = createContext<Auth>({ user: null, profile: null, loading: true, refresh: () => {} });
export const useSettings = () => useContext(SettingsCtx);
export const useAuth = () => useContext(AuthCtx);

export function Providers({ settings, children }: { settings: Collections["site_settings"][]; children: ReactNode }) {
  const rows = useLive("site_settings", settings);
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

  const auth = useMemo(() => ({ user, profile, loading, refresh: () => setVersion((v) => v + 1) }), [user, profile, loading]);
  const value = useMemo(() => toSettings(rows), [rows]);
  return <SettingsCtx value={value}><AuthCtx value={auth}>{children}</AuthCtx></SettingsCtx>;
}
