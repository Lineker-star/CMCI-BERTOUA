"use client";
import { Bold, Eye, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Minus, PencilLine, Quote, SquareMousePointer, Video, type LucideIcon } from "lucide-react";
import { useRef, useState } from "react";
import { LANGS, m, type Lang } from "@/lib/i18n";
import { plain, readingTime, youtubeId } from "@/lib/utils";
import { useI18n } from "../providers";
import { RichText } from "../rich-text";
import { LinkInput } from "./fields";
import { Picker } from "./media";

type Act = "h2" | "h3" | "bold" | "italic" | "list" | "numbers" | "quote" | "link" | "image" | "video" | "button" | "line";
const TOOLS: [LucideIcon, string, Act][] = [
  [Heading2, m("Grand titre"), "h2"], [Heading3, m("Petit titre"), "h3"], [Bold, m("Gras"), "bold"], [Italic, m("Italique"), "italic"], [List, m("Liste"), "list"], [ListOrdered, m("Liste numérotée"), "numbers"], [Quote, m("Citation"), "quote"],
  [Link2, m("Lien"), "link"], [ImagePlus, m("Photo"), "image"], [Video, m("Vidéo YouTube"), "video"], [SquareMousePointer, m("Bouton"), "button"], [Minus, m("Séparation"), "line"],
];

/** Writes the marks understood by RichText, with the result beside the text. */
export function RichEditor({ id, value, onChange, lang }: { id: string; value: string; onChange: (v: string) => void; lang: Lang }) {
  const { t } = useI18n(), area = useRef<HTMLTextAreaElement>(null);
  const [tool, setTool] = useState<"" | "image" | "link" | "button" | "video">(""), [label, setLabel] = useState(""), [target, setTarget] = useState(""), [view, setView] = useState(false);
  const at = useRef<[number, number]>([0, 0]);
  /** Replaces a part of the text; the browser keeps its undo history. */
  function put(from: number, to: number, text: string, select?: [number, number]) {
    const a = area.current!;
    a.focus(); a.setSelectionRange(from, to);
    if (!document.execCommand("insertText", false, text)) { a.setRangeText(text, from, to, "end"); onChange(a.value); }
    if (select) a.setSelectionRange(...select);
  }
  function wrap(mark: string) {
    const a = area.current!, [s, e] = [a.selectionStart, a.selectionEnd], text = a.value.slice(s, e) || t("texte");
    put(s, e, `${mark}${text}${mark}`, [s + mark.length, s + mark.length + text.length]);
  }
  function prefix(mark: (i: number) => string) {
    const a = area.current!, s = a.value.lastIndexOf("\n", a.selectionStart - 1) + 1, next = a.value.indexOf("\n", a.selectionEnd), e = next < 0 ? a.value.length : next;
    const lines = a.value.slice(s, e).split("\n"), on = lines.every((l, i) => l.startsWith(mark(i)));
    put(s, e, lines.map((l, i) => (on ? l.slice(mark(i).length) : mark(i) + l.replace(/^(#{2,3} |- |\d+\. |> )/, ""))).join("\n"));
  }
  /** Puts a photo, a video or a button in a paragraph of its own. */
  function block(text: string) {
    const v = area.current!.value, p = at.current[1], end = v.indexOf("\n\n", p), i = !v.trim() ? v.length : end < 0 ? v.trimEnd().length : end;
    put(i, i, `${v.trim() ? "\n\n" : ""}${text}${end < 0 ? "\n\n" : ""}`);
  }
  const open = (k: typeof tool) => { const a = area.current!; at.current = [a.selectionStart, a.selectionEnd]; setLabel(a.value.slice(...at.current)); setTarget(""); setTool(tool === k ? "" : k); };
  function insert() {
    if (tool === "link") put(...at.current, `[${label.trim() || target}](${target.trim()})`);
    if (tool === "button") block(`[[${label.trim() || t("En savoir plus")}]](${target.trim()})`);
    if (tool === "video") block(`@[video](${youtubeId(target)})`);
    setTool("");
  }
  const actions = {
    h2: () => prefix(() => "## "), h3: () => prefix(() => "### "), bold: () => wrap("**"), italic: () => wrap("*"), list: () => prefix(() => "- "), numbers: () => prefix((i) => `${i + 1}. `), quote: () => prefix(() => "> "),
    link: () => open("link"), image: () => open("image"), video: () => open("video"), button: () => open("button"), line: () => { at.current = [area.current!.selectionStart, area.current!.selectionEnd]; block("---"); },
  };
  const words = plain(value).split(" ").filter(Boolean).length;
  const ready = tool === "video" ? !!youtubeId(target) : /^(https?:\/\/|\/|mailto:|tel:)\S+$/.test(target.trim());
  return (
    <div className="overflow-hidden rounded-xl border border-[#8b9bb1] bg-white focus-within:border-blue">
      <div role="toolbar" aria-label={t("Mise en forme")} className="flex flex-wrap items-center gap-0.5 border-b border-line bg-paper p-1.5">
        {TOOLS.map(([Icon, name, act]) => <button key={act} type="button" disabled={view} onClick={() => actions[act]()} title={t(name)} aria-label={t(name)} className="grid size-10 place-items-center rounded-lg text-ink transition-colors hover:bg-sky disabled:opacity-30"><Icon className="size-4.5" /></button>)}
        <button type="button" aria-pressed={view} onClick={() => setView(!view)} className="ms-auto inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-blue hover:bg-sky xl:hidden">{view ? <PencilLine className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}{view ? t("Écrire") : t("Aperçu")}</button>
      </div>
      {tool && tool !== "image" && (
        <div className="grid gap-3 border-b border-line bg-sky/60 p-4">
          {tool !== "video" && <label className="grid gap-1.5 font-medium text-ink">{t("Texte à afficher")}<input className="field" value={label} onChange={(e) => setLabel(e.target.value)} /></label>}
          {tool === "video" ? <label className="grid gap-1.5 font-medium text-ink">{t("Lien de la vidéo YouTube")}<input className="field" dir="ltr" value={target} onChange={(e) => setTarget(e.target.value)} /></label> : <div><p className="mb-1.5 font-medium text-ink">{t("Lien")}</p><LinkInput id={`${id}-l`} value={target} onChange={setTarget} /></div>}
          <div className="flex gap-3"><button type="button" disabled={!ready} onClick={insert} className="btn-blue">{t("Insérer")}</button><button type="button" onClick={() => setTool("")} className="btn-line">{t("Annuler")}</button></div>
        </div>
      )}
      <div className="xl:grid xl:grid-cols-2">
        <textarea ref={area} id={id} rows={18} value={value} onChange={(e) => onChange(e.target.value)} lang={lang} dir={LANGS[lang].dir} className={`w-full resize-y bg-white p-4 text-base leading-relaxed text-ink outline-none ${view ? "hidden xl:block" : ""}`} />
        <div aria-label={t("Aperçu")} role="region" lang={lang} dir={LANGS[lang].dir} className={`max-h-[36rem] overflow-y-auto border-line p-5 xl:border-s ${view ? "" : "hidden xl:block"}`}>{value.trim() ? <RichText text={value} className="text-base" /> : <p className="text-sm">{t("L’aperçu apparaît ici pendant que vous écrivez.")}</p>}</div>
      </div>
      <p className="border-t border-line bg-paper px-4 py-2 text-sm">{t("{n} mots", { n: words })}, {t("{n} min de lecture", { n: readingTime(value) })}</p>
      {tool === "image" && <Picker kind="image" onPick={(u) => block(`![${label.trim()}](${u})`)} onClose={() => setTool("")} />}
    </div>
  );
}
