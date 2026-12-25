// Converts the original photos (images/, not committed) into web-ready WebP files.
// Usage: npm run images            -> photos from images/
//        npm run images -- <dir>   -> also the photos exported from the old site
import { existsSync } from "node:fs";
import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const OUT = "public/images";
const L = "images";
const M = process.argv[2];

// [output name, source, max width]
const local = [
  ["hero-assemblee", "IMG_5727.jpg", 2200],
  ["assemblee-debout", "IMG_5736.jpg", 1800],
  ["louange-chanteuse", "IMG_4790.jpg", 1800],
  ["adoration", "IMG_4762.jpg", 1800],
  ["priere-table", "IMG_4798.jpg", 1600],
  ["priere-assemblee", "IMG_4799.jpg", 1600],
  ["enseignement-duo", "IMG_5764.jpg", 1600],
  ["pasteur-tawet-enseigne", "IMG_4497.jpg", 1200],
  ["pasteur-tawet-micro", "IMG_4475.jpg", 1200],
  ["papa-nico", "IMG_4847.jpg", 1600],
  ["orateur-micro", "IMG_4878.jpg", 1200],
  ["theodore-andoseh", "TA.jpg", 1080],
  ["qg-facade", "IMG-20230901-WA0027 - Copy.jpg", 960],
  ["qg-entree", "IMG-20230901-WA0045 - Copy.jpg", 960],
  ["qg-salle", "IMG-20230901-WA0035 - Copy.jpg", 960],
  ["qg-accueil", "IMG-20230901-WA0033 - Copy.jpg", 960],
  ["qg-batiment", "KfAnaOpqp3iwyKuBZFwfFHQYaLe1cMolvLFHBT-ITMY=_plaintext_638298211459046196 - Copy.jpg", 960],
  ["discipolat", "Dsciplemaking - Copy.PNG", 632],
  ["bible-ouverte", "ben-white-W8Qqn1PmQH0-unsplash - Copy.jpg", 1600],
  ["mains-levees", "edwin-andrade-6liebVeAfrY-unsplash - Copy.jpg", 1600],
  ["lecture-bible", "gift-habeshaw-kSTcz5gE018-unsplash - Copy.jpg", 1600],
  ["conference-mondiale", "World-Harvest-center-annual-conf-02-750x403 - Copy.jpg", 750],
];
const media = [
  ["zt-fomum", "ZTF-Image-01.png", 1000],
  ["pasteur-tawet", "Pst-AT-01.png", 1000],
  ["pasteur-akoa", "Papa-Nico-02.png", 1200],
  ["pasteur-andoseh", "TA-IMage-01.png", 1000],
  ["mega-eglise-chantier", "IMG-20230829-WA0001.jpg", 960],
  ["qg-exterieur", "IMG-20230901-WA0026.jpg", 960],
];

async function run(jobs, dir) {
  for (let i = 0; i < jobs.length; i += 4)
    await Promise.all(jobs.slice(i, i + 4).map(async ([name, src, w]) => {
      const file = path.join(dir, src);
      if (!existsSync(file)) return console.warn("missing:", file);
      const img = sharp(file).rotate();
      await img.clone().resize({ width: w, withoutEnlargement: true }).webp({ quality: 74 }).toFile(`${OUT}/${name}.webp`);
      await img.clone().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 68 }).toFile(`${OUT}/${name}-sm.webp`);
    }));
}

await mkdir(`${OUT}/galerie`, { recursive: true });
await run(local, L);
if (M) {
  await run(media, M);
  const wa = (await readdir(M)).filter((f) => f.startsWith("WhatsApp-Image")).sort();
  await run(wa.map((f, i) => [`galerie/culte-${String(i + 1).padStart(2, "0")}`, f, 1200]), M);
  const logo = path.join(M, "cropped-CMCI-BERTOUA.png");
  await Promise.all([
    sharp(logo).resize(256).webp({ quality: 90 }).toFile("public/logo.webp"),
    sharp(logo).resize(192).png().toFile("public/icon-192.png"),
    sharp(logo).resize(512).png().toFile("public/icon-512.png"),
    sharp(logo).resize(180).flatten({ background: "#fff" }).png().toFile("public/apple-icon.png"),
    sharp(logo).resize(64).png().toFile("src/app/icon.png"),
  ]);
}
await sharp(`${L}/IMG_5727.jpg`).rotate().resize(1200, 630, { fit: "cover" }).jpeg({ quality: 78 }).toFile("public/og.jpg");
