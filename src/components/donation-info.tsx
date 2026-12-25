"use client";
import { useSettings } from "./providers";
export function DonationInfo() {
  const s = useSettings();
  return s.donation_info ? <div className="whitespace-pre-line rounded-xl bg-sky p-5 text-ink">{s.donation_info}</div> : <p>Le bureau du QG vous indiquera comment verser votre don : <a className="link" href={`tel:${s.phone_1?.replace(/\s/g, "")}`}>{s.phone_1}</a>.</p>;
}
