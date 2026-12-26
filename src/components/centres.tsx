"use client";
import "leaflet/dist/leaflet.css";
import type { LayerGroup, Map as LMap, Marker } from "leaflet";
import { LocateFixed, Navigation, Phone } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Centre } from "@/lib/types";
import { comma, CATEGORIES, distanceKm, label, matches } from "@/lib/utils";
import { Chips, SearchBox, used } from "./filters";
import { useI18n, useLive } from "./providers";
import { Empty } from "./ui";

const COLORS = { main: "#a9452a", local: "#0a4fa3", mission: "#0c1c36" };
const FIRST = 8; // on phones and tablets; the wide layout has its own scroll
const directions = (c: Centre) => `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`;

export function CentresExplorer() {
  const rows = useLive("centres"), { t, lang } = useI18n();
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [geo, setGeo] = useState("");
  const [selected, setSelected] = useState(""), [limit, setLimit] = useState(FIRST);
  const box = useRef<HTMLDivElement>(null);
  const lib = useRef<{ L: typeof import("leaflet"); map: LMap; layer: LayerGroup } | null>(null);
  const markers = useRef(new Map<string, Marker>());
  const [ready, setReady] = useState(false);

  const shown = useMemo(() => {
    const list = rows.filter((c) => (!type || c.type === type) && matches(q, c.name, c.locality, c.address, c.pastor));
    return me ? [...list].sort((a, b) => distanceKm(me, a) - distanceKm(me, b)) : list;
  }, [rows, q, type, me]);

  useEffect(() => {
    let gone = false;
    import("leaflet").then(({ default: L }) => {
      if (gone || !box.current || lib.current) return;
      const map = L.map(box.current, { scrollWheelZoom: false }).setView([4.5786, 13.6846], 8);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap", maxZoom: 18 }).addTo(map);
      L.circle([4.5786, 13.6846], { radius: 100_000, color: "#a9452a", weight: 1.5, dashArray: "6 6", fillOpacity: 0.05, interactive: false }).addTo(map);
      lib.current = { L, map, layer: L.layerGroup().addTo(map) };
      setReady(true);
    });
    return () => { gone = true; lib.current?.map.remove(); lib.current = null; };
  }, []);

  useEffect(() => {
    if (!ready || !lib.current) return;
    const { L, layer } = lib.current;
    layer.clearLayers();
    markers.current.clear();
    for (const c of shown) {
      const size = c.type === "main" ? 24 : 16;
      const pop = document.createElement("div"); // text nodes only: names come from the database
      const name = Object.assign(document.createElement("strong"), { textContent: c.name });
      const place = Object.assign(document.createElement("div"), { textContent: `${c.locality}${comma(lang)}${t("{n} km du QG", { n: c.distance_km })}` });
      const link = Object.assign(document.createElement("a"), { textContent: t("Itinéraire"), href: directions(c), target: "_blank", rel: "noopener noreferrer" });
      pop.append(name, place, link);
      const mk = L.marker([c.lat, c.lng], { title: c.name, alt: c.name, zIndexOffset: c.type === "main" ? 1000 : 0, icon: L.divIcon({ className: "", iconSize: [size, size], html: `<div class="pin${c.type === "main" ? " pin-main" : ""}" style="width:${size}px;height:${size}px;background:${COLORS[c.type]}"></div>` }) }).bindPopup(pop).addTo(layer);
      mk.on("click", () => setSelected(c.slug));
      markers.current.set(c.slug, mk);
    }
    if (me) L.circleMarker([me.lat, me.lng], { radius: 9, color: "#fff", weight: 3, fillColor: "#45b4ec", fillOpacity: 1 }).bindTooltip(t("Vous êtes ici")).addTo(layer);
  }, [shown, ready, me, t, lang]);

  function focus(c: Centre) {
    setSelected(c.slug);
    lib.current?.map.flyTo([c.lat, c.lng], 13, { animate: document.documentElement.hasAttribute("data-anim"), duration: 1.2 });
    markers.current.get(c.slug)?.openPopup();
    if (window.innerWidth < 1024) box.current?.scrollIntoView({ block: "center" });
  }
  function locate() {
    if (!navigator.geolocation) return setGeo(t("Votre navigateur ne permet pas la localisation."));
    setGeo(t("Localisation en cours…"));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setMe({ lat: coords.latitude, lng: coords.longitude }); lib.current?.map.setView([coords.latitude, coords.longitude], 9); setGeo(t("Centres classés du plus proche au plus éloigné.")); },
      () => setGeo(t("Position indisponible. Cherchez plutôt votre localité.")), { timeout: 10_000 },
    );
  }

  return (
    <div>
      <div className="mb-6 space-y-4">
        <div className="flex flex-wrap gap-3">
          <SearchBox value={q} onChange={setQ} placeholder={t("Rechercher un centre, une localité, un pasteur")} />
          <button type="button" onClick={locate} className="btn-blue"><LocateFixed className="size-5" aria-hidden />{t("Le plus proche de moi")}</button>
        </div>
        <Chips value={type} onChange={setType} options={used(rows, "type", CATEGORIES.centres)} />
        <p role="status">{t("Centres affichés : {n}", { n: shown.length })}. {geo}</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <div ref={box} role="region" aria-label={t("Carte des centres")} className="h-[min(420px,55svh)] overflow-hidden rounded-2xl border border-line bg-sky lg:sticky lg:top-24 lg:h-[640px]" />
        <div className="lg:h-[640px] lg:overflow-y-auto lg:pe-1">
          {!shown.length && <Empty>{t("Aucun centre trouvé. Vérifiez l’orthographe ou élargissez la recherche.")}</Empty>}
          <ul className="grid gap-3 sm:max-lg:grid-cols-2">
            {shown.map((c, i) => (
              <li key={c.slug} className={`tile p-4 ${i >= limit ? "max-lg:hidden" : ""} transition-[background-color,border-color,box-shadow] hover:shadow-lg hover:shadow-ink/10 ${selected === c.slug ? "border-blue bg-sky" : ""}`}>
                <button type="button" onClick={() => focus(c)} className="w-full text-start">
                  <span className="flex items-center gap-2 text-sm"><span className="size-2.5 rounded-full" style={{ background: COLORS[c.type] }} aria-hidden />{t(label("centres", c.type))}</span>
                  <span className="mt-1 block font-display text-lg font-semibold leading-snug text-ink">{c.name}</span>
                  <span className="block">{c.address ?? c.locality}</span>
                  <span className="block text-sm">{c.pastor}{c.pastor && comma(lang)}{me ? t("à {n} km de vous (à vol d’oiseau)", { n: Math.round(distanceKm(me, c)) }) : c.type === "main" ? t("siège du QG") : t("{n} km du QG", { n: c.distance_km })}</span>
                </button>
                <div className="mt-2 flex flex-wrap gap-x-5">
                  <a href={directions(c)} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-10 items-center gap-1.5 text-[0.95rem]"><Navigation className="size-4" aria-hidden />{t("Itinéraire")}</a>
                  {c.phone && <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="link inline-flex min-h-10 items-center gap-1.5 text-[0.95rem]"><Phone className="size-4" aria-hidden /><bdi dir="ltr">{c.phone}</bdi></a>}
                </div>
              </li>
            ))}
          </ul>
          {shown.length > limit && <button type="button" onClick={() => setLimit(limit + 16)} className="btn-line mt-5 w-full lg:hidden">{t("Voir plus de centres ({n})", { n: shown.length - limit })}</button>}
        </div>
      </div>
    </div>
  );
}
