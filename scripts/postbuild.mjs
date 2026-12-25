// The exported router asks for "__next.sermons.__PAGE__.txt" while the build may write
// "__next.sermons/__PAGE__.txt". Put the files where the browser looks for them.
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

let moved = 0;
function flatten(root, dir) {
  for (const f of readdirSync(dir)) {
    const full = path.join(dir, f);
    if (statSync(full).isDirectory()) { flatten(root, full); continue; }
    const target = path.join(root, path.relative(root, full).split(path.sep).join("."));
    if (!existsSync(target)) { renameSync(full, target); moved++; }
  }
}
function walk(dir) {
  for (const f of readdirSync(dir)) {
    const full = path.join(dir, f);
    if (!statSync(full).isDirectory()) continue;
    if (f.startsWith("__next.")) { flatten(dir, full); rmSync(full, { recursive: true }); }
    else walk(full);
  }
}
walk("out");
console.log(`postbuild: ${moved} prefetch files flattened`);

// "/" chooses the visitor's language; 404 speaks all of them and finds pages published since the build.
const LANGS = { fr: ["Français", "Cette page n’existe pas", "Retour à l’accueil"], en: ["English", "This page does not exist", "Back to home"], es: ["Español", "Esta página no existe", "Volver al inicio"], ar: ["العربية", "هذه الصفحة غير موجودة", "العودة إلى الرئيسية"], zh: ["中文", "此页面不存在", "返回首页"], ko: ["한국어", "페이지를 찾을 수 없습니다", "홈으로 돌아가기"] };
const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://cmcibertoua.com").replace(/\/$/, "");
const choose = `var L=${JSON.stringify(Object.keys(LANGS))},s;try{s=localStorage.getItem("lang")}catch(e){}var l=[s].concat(navigator.languages||[]).map(function(x){return(x||"").slice(0,2)}).filter(function(x){return L.indexOf(x)>=0})[0]||"fr";`;
const css = "body{margin:0;min-height:100vh;display:grid;place-items:center;background:#081733;color:#fff;font:18px system-ui,sans-serif;text-align:center}main{padding:24px}img{border-radius:16px;background:#fff;padding:6px}h1{font-size:clamp(28px,6vw,48px);margin:24px 0}a{color:#fff;display:inline-block;padding:12px 16px}.b{background:#a9452a;border-radius:8px;text-decoration:none;font-weight:600}nav{margin-top:24px}";
const nav = `<nav>${Object.entries(LANGS).map(([l, [n]]) => `<a href="/${l}/" hreflang="${l}" lang="${l}">${n}</a>`).join("")}</nav>`;
const html = (title, head, body) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><link rel="icon" href="/icon.png">${head}<style>${css}</style></head><body><main><img src="/logo.webp" alt="" width="96" height="96">${body}</main></body></html>`;
writeFileSync("out/index.html", html("CMCI Bertoua", `<link rel="canonical" href="${site}/fr/">${Object.keys(LANGS).map((l) => `<link rel="alternate" hreflang="${l}" href="${site}/${l}/">`).join("")}<link rel="alternate" hreflang="x-default" href="${site}/"><script>${choose}location.replace("/"+l+"/"+location.search+location.hash)</script>`, `<h1>CMCI Bertoua</h1>${nav}`));
writeFileSync("out/404.html", html("404 | CMCI Bertoua", `<meta name="robots" content="noindex"><script>${choose}var p=location.pathname.split("/").filter(Boolean),u=0;if(L.indexOf(p[0])>=0){l=p[0];if(p[1]==="blog"&&p.length===3&&p[2]!=="article")u="/"+l+"/blog/article/?slug="+p[2];else if(p.length===2&&/^[a-z0-9-]+$/.test(p[1])&&p[1]!=="page")u="/"+l+"/page/?slug="+p[1]}if(u)location.replace(u)</script>`,
  `<h1 id="t">${LANGS.fr[1]}</h1><a class="b" id="h" href="/fr/">${LANGS.fr[2]}</a>${nav}<script>var T=${JSON.stringify(LANGS)}[l];document.documentElement.lang=l;document.documentElement.dir=l==="ar"?"rtl":"ltr";t.textContent=T[1];h.textContent=T[2];h.href="/"+l+"/"</script>`));

// Public values for the PHP files (e-mail, link previews).
const php = (v) => `'${String(v ?? "").replace(/[\\']/g, "\\$&")}'`;
const env = existsSync(".env.local") ? Object.fromEntries(readFileSync(".env.local", "utf8").split(/\r?\n/).map((l) => l.match(/^(\w+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim()])) : {};
const val = (k) => process.env[k] ?? env[k];
writeFileSync("out/api/config.php", `<?php\nconst SUPABASE_URL = ${php(val("NEXT_PUBLIC_SUPABASE_URL"))};\nconst SUPABASE_KEY = ${php(val("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"))};\nconst SITE = ${php(site)};\n`);
