"use client";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { useI18n } from "../providers";

export const go = (hash: string) => { location.hash = hash; };
export function Head({ title, back, children }: { title: string; back?: string; children?: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>{back && <a href={`#${back}`} className="link">{t("Retour")}</a>}<h1 className="text-3xl font-bold sm:text-4xl">{title}</h1></div>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}
export function Notice({ error, ok }: { error?: string; ok?: string }) {
  const { t } = useI18n();
  return error ? <p role="alert" className="my-4 rounded-lg bg-brick-soft px-4 py-3 font-medium text-ink">{t(error)}</p> : ok ? <p role="status" className="my-4 rounded-lg bg-sky px-4 py-3 font-medium text-ink">{t(ok)}</p> : null;
}
/** Warns before leaving with unsaved changes. */
export function useUnsaved(dirty: boolean) {
  const { t } = useI18n();
  useEffect(() => {
    if (!dirty) return;
    const leave = (e: BeforeUnloadEvent) => e.preventDefault();
    const link = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a[href^='#']");
      if (a && !confirm(t("Vos modifications ne sont pas enregistrées. Quitter quand même ?"))) { e.preventDefault(); e.stopPropagation(); }
    };
    addEventListener("beforeunload", leave); document.addEventListener("click", link, true);
    return () => { removeEventListener("beforeunload", leave); document.removeEventListener("click", link, true); };
  }, [dirty, t]);
}
