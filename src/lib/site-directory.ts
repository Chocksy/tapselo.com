// Navigation index for /ghid and /unelte pages (footer, homepage resources).
import rules from "./kb/rules.json";
import checklists from "./kb/shop-checklists.json";
import { supportArticles } from "./articles/load.ts";
import { articlePath, A4200_CHECKER_PATH } from "./articles/schema.ts";
import { internalPath } from "./internal-url.ts";
import { datecsErrorPages, datecsPagePath } from "./datecs-pages/pages.ts";

export type SiteLink = { href: string; label: string };

export const toolLinks: SiteLink[] = [
  { href: internalPath("/unelte/calculator-tva"), label: "Calculator TVA" },
  { href: internalPath("/unelte/verificare-cod-de-bare"), label: "Verificare cod de bare" },
  { href: internalPath("/unelte/verificare-cui"), label: "Verificare CUI ANAF" },
  { href: internalPath("/unelte/verificare-vies"), label: "Verificare VIES (TVA intracomunitar)" },
  { href: internalPath("/unelte/verificare-firma-inactiva"), label: "Verificare firmă inactivă ANAF" },
  { href: internalPath("/unelte/verificare-tva-la-incasare"), label: "Verificare TVA la încasare" },
  { href: internalPath("/unelte/transformare-xml-in-pdf"), label: "Transformare XML în PDF" },
  { href: internalPath("/unelte/registru-de-casa"), label: "Registru de casă" },
  { href: internalPath("/unelte/dispozitie-de-plata"), label: "Dispoziție de plată" },
  { href: internalPath("/unelte/proces-verbal-anulare-bon-fiscal"), label: "Proces verbal anulare bon fiscal" },
  { href: internalPath("/unelte/proces-verbal-predare-primire"), label: "Proces-verbal predare-primire" },
  { href: internalPath("/unelte/inventar-anual"), label: "Inventar anual magazin" },
  { href: internalPath("/unelte/ordin-de-deplasare"), label: "Ordin de deplasare (delegație)" },
  { href: internalPath("/unelte/model-imputernicire"), label: "Model împuternicire PF și PJ" },
  { href: internalPath("/unelte/generator-nir"), label: "Generator NIR (notă de recepție)" },
  { href: internalPath("/unelte/generator-aviz-de-insotire"), label: "Aviz de însoțire a mărfii" },
  { href: internalPath("/unelte/declaratie-de-conformitate-produse-alimentare"), label: "Declarație conformitate alimente" },
  { href: internalPath("/unelte/fisa-de-magazie"), label: "Fișă de magazie" },
  { href: internalPath("/unelte/grafic-temperatura-frigider"), label: "Grafic temperatură frigider" },
  { href: internalPath("/unelte/generator-borderou-de-achizitie"), label: "Borderou de achiziție" },
  { href: internalPath("/unelte/calculator-adaos-comercial"), label: "Calculator adaos comercial" },
  { href: internalPath("/unelte/calculator-reducere"), label: "Calculator reducere" },
  { href: internalPath("/unelte/generator-cod-de-bare"), label: "Generator cod de bare" },
  { href: internalPath("/unelte/afise-obligatorii-magazin"), label: "Afișe obligatorii magazin" },
  { href: internalPath("/unelte/evidenta-gestiunii-deseurilor"), label: "Evidența gestiunii deșeurilor" },
  { href: internalPath(A4200_CHECKER_PATH), label: "Verificare A4200" },
];

export const guideHubLinks: SiteLink[] = [
  { href: internalPath("/ghid"), label: "Index ghid" },
  { href: internalPath("/ghid/erori-datecs"), label: "Erori casă de marcat Datecs" },
  { href: internalPath("/ghid/cantar-dibal"), label: "Cântar Dibal" },
  { href: internalPath("/ghid/articole"), label: "Articole de suport" },
  { href: internalPath("/comparatie"), label: "Comparație POS" },
  { href: internalPath("/comparatie/cel-mai-bun-program-casa-de-marcat"), label: "Cel mai bun program de casă de marcat" },
  { href: internalPath("/comparatie/tapselo-vs-smartbill-pos"), label: "Tapselo vs SmartBill POS" },
  { href: internalPath("/comparatie/smartbill-vs-oblio-casa-de-marcat"), label: "SmartBill POS vs Oblio" },
];

export const ruleGuideLinks: SiteLink[] = [
  ...rules.map((r) => ({
    href: internalPath(r.page),
    label: r.title,
  })),
  { href: internalPath("/ghid/registru-unic-de-control"), label: "Registrul unic de control (RUC)" },
  { href: internalPath("/ghid/certificat-de-atestare-fiscala"), label: "Certificat de atestare fiscală (SPV)" },
  { href: internalPath("/ghid/declarare-punct-de-lucru-anaf"), label: "Declarare punct de lucru la ANAF (2026)" },
  { href: internalPath("/ghid/opme-ordin-de-plata-multiplu-electronic"), label: "OPME: ordin de plată multiplu electronic (F1129)" },
  { href: internalPath("/ghid/firma-inactiva-fara-cont-bancar"), label: "Firmă inactivă fără cont bancar (art. 92 CPF)" },
  { href: internalPath("/ghid/casa-de-marcat-obligatorie"), label: "Casă de marcat obligatorie (2026)" },
  { href: internalPath("/ghid/declaratia-f4109"), label: "Declarația F4109 (AMEF neutilizat)" },
  {
    href: internalPath("/ghid/stare-declaratii-anaf-recipisa"),
    label: "Stare declarații ANAF și verificare recipisă",
  },
  {
    href: internalPath("/ghid/gestiune-cantitativ-valorica-vs-global-valorica"),
    label: "Gestiune cantitativ-valorică vs global-valorică",
  },
];

export const shopGuideLinks: SiteLink[] = checklists.map((c) => ({
  href: internalPath(c.page),
  label: c.title,
}));

export const articleLinks: SiteLink[] = supportArticles.map((a) => ({
  href: internalPath(articlePath(a.slug)),
  label: a.title,
}));

/** Per-error Datecs pages under /ghid/erori-datecs/<slug>/ (TAP-018). */
export const datecsErrorPageLinks: SiteLink[] = datecsErrorPages.map((p) => ({
  href: datecsPagePath(p.slug),
  label: `${p.message} la casa de marcat Datecs (${p.code})`,
}));

/** Every /ghid/* and /unelte/* URL we ship (for crawl tests). */
export function allGhidUneltePaths(): string[] {
  const paths = new Set<string>();
  paths.add(internalPath("/ghid"));
  paths.add(internalPath("/unelte"));
  for (const t of toolLinks) paths.add(t.href);
  for (const g of ruleGuideLinks) paths.add(g.href);
  for (const g of shopGuideLinks) paths.add(g.href);
  for (const a of articleLinks) paths.add(a.href);
  paths.add(internalPath(A4200_CHECKER_PATH));
  paths.add(internalPath("/ghid/erori-datecs"));
  for (const d of datecsErrorPageLinks) paths.add(d.href);
  paths.add(internalPath("/ghid/cantar-dibal"));
  paths.add(internalPath("/ghid/registru-unic-de-control"));
  paths.add(internalPath("/ghid/certificat-de-atestare-fiscala"));
  paths.add(internalPath("/ghid/declarare-punct-de-lucru-anaf"));
  paths.add(internalPath("/ghid/opme-ordin-de-plata-multiplu-electronic"));
  paths.add(internalPath("/ghid/firma-inactiva-fara-cont-bancar"));
  paths.add(internalPath("/ghid/casa-de-marcat-obligatorie"));
  paths.add(internalPath("/ghid/declaratia-f4109"));
  paths.add(internalPath("/ghid/stare-declaratii-anaf-recipisa"));
  paths.add(internalPath("/ghid/gestiune-cantitativ-valorica-vs-global-valorica"));
  paths.add(internalPath("/ghid/articole"));
  return [...paths].sort();
}
