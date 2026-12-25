"use client";
import { useEffect, useState } from "react";
import { PublicForm } from "./forms";

const OPTIONS = ["Visiter l’église", "Devenir membre", "Accepter Jésus-Christ", "Être baptisé", "Servir dans un département", "Ouvrir un centre dans ma localité"];
const PRESET: Record<string, string> = { departement: OPTIONS[4], centre: OPTIONS[5] };
export function JoinForm({ centres }: { centres: string[] }) {
  const [interest, setInterest] = useState(OPTIONS[0]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the query string is unknown at build time
  useEffect(() => { const k = new URLSearchParams(location.search).get("souhait"); if (k && PRESET[k]) setInterest(PRESET[k]); }, []);
  return (
    <PublicForm key={interest} table="join_requests" submit="Envoyer" defaults={{ interest }} success="Merci ! Un membre de l’équipe vous contactera. En attendant, vous êtes le bienvenu à nos programmes." fields={[
      { name: "full_name", label: "Nom complet", required: true, half: true, autoComplete: "name" }, { name: "phone", label: "Téléphone ou WhatsApp", type: "tel", required: true, half: true, max: 40, autoComplete: "tel" },
      { name: "email", label: "E-mail", type: "email", half: true, max: 200, autoComplete: "email" }, { name: "locality", label: "Localité", half: true },
      { name: "interest", label: "Je souhaite", type: "select", required: true, options: OPTIONS }, { name: "centre", label: "Centre le plus proche", type: "select", required: true, options: ["Je ne sais pas encore", ...centres] },
      { name: "message", label: "Un mot pour nous", type: "textarea" },
    ]} />
  );
}
