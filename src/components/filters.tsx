"use client";
import { Search } from "lucide-react";

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative w-full max-w-xl">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2" aria-hidden />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="field pl-11" />
    </div>
  );
}

export function Chips({ value, onChange, options, all = "Tous" }: { value: string; onChange: (v: string) => void; options: [string, string][]; all?: string }) {
  return (
    <div role="group" aria-label="Filtrer" className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 sm:mx-0 sm:flex-wrap sm:px-1">
      {[["", all] as [string, string], ...options].map(([k, l]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className="chip">{l}</button>)}
    </div>
  );
}
/** Only the categories that have something to show. */
export const used = <T extends { [k in K]: string }, K extends string>(rows: T[], key: K, labels: Record<string, string>) =>
  Object.entries(labels).filter(([k]) => rows.some((r) => r[key] === k));
