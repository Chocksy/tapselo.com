// Builds the static blank forms served from /unelte/formulare/: A4 and A5 PDFs plus a PNG
// preview for each tool page. Same renderers as the /unelte generators (blank mode), printed
// by headless Chrome. Re-run for a form after changing its renderer in src/lib/generators/:
//   node --experimental-strip-types scripts/build-blank-forms.mjs            (every form)
//   node --experimental-strip-types scripts/build-blank-forms.mjs aviz       (one form)
// Forms: dispozitie (cod 14-4-4, cash-order.ts), aviz (cod 14-3-6A, aviz.ts),
// borderou (cod 14-4-13, purchase-slip.ts).
// Env: CHROME_PATH (default /usr/local/bin/google-chrome).

import { mkdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { BLANK_AVIZ } from "../src/lib/generators/aviz.ts";
import { BLANK_CASH_ORDER } from "../src/lib/generators/cash-order.ts";
import { BLANK_PV_ANULARE } from "../src/lib/generators/pv-anulare-bon.ts";
import { BLANK_INVENTAR_LISTA, BLANK_INVENTAR_PV } from "../src/lib/generators/inventar-anual.ts";
import { BLANK_MODEL_IMPUTERNICIRE } from "../src/lib/generators/model-imputernicire.ts";
import { BLANK_PV_PREDARE } from "../src/lib/generators/pv-predare-primire.ts";
import { BLANK_ORDIN_DEPLASARE } from "../src/lib/generators/ordin-de-deplasare.ts";
import { BLANK_PURCHASE_SLIP } from "../src/lib/generators/purchase-slip.ts";
import {
  avizHtml,
  cashOrderHtml,
  inventarAnualListaHtml,
  inventarAnualPvHtml,
  purchaseSlipHtml,
  pvAnulareBonHtml,
  pvPredarePrimireHtml,
  ordinDeDeplasareHtml,
  modelImputernicireHtml,
} from "../src/lib/unelte/document-export.ts";
import { buildMinimalDocx } from "../src/lib/unelte/minimal-docx.ts";
import { writeFileSync } from "node:fs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public/unelte/formulare");
const CHROME = process.env.CHROME_PATH ?? "/usr/local/bin/google-chrome";
/** Preview width in CSS px; the page shows it at this size (keep in sync with the <img> width/height). */
const PREVIEW_WIDTH = 600;

const FORMS = {
  dispozitie: { base: "dispozitie-de-plata-incasare-14-4-4", html: (size) => cashOrderHtml(BLANK_CASH_ORDER, size, true) },
  aviz: { base: "aviz-de-insotire-a-marfii-14-3-6a", html: (size) => avizHtml(BLANK_AVIZ, size, true) },
  borderou: { base: "borderou-de-achizitie-14-4-13", html: (size) => purchaseSlipHtml(BLANK_PURCHASE_SLIP, size, true) },
  pv_anulare: {
    base: "proces-verbal-anulare-bon-fiscal",
    html: () => pvAnulareBonHtml(BLANK_PV_ANULARE, true),
    a4Only: true,
  },
  pv_predare: {
    base: "proces-verbal-predare-primire",
    html: () => pvPredarePrimireHtml(BLANK_PV_PREDARE, true),
    a4Only: true,
  },
  inventar_lista: {
    base: "inventar-anual-lista",
    html: () => inventarAnualListaHtml(BLANK_INVENTAR_LISTA, true),
    a4Only: true,
  },
  inventar_pv: {
    base: "inventar-anual-pv-rezultate",
    html: () => inventarAnualPvHtml(BLANK_INVENTAR_PV, true),
    a4Only: true,
  },
  ordin_deplasare: {
    base: "ordin-de-deplasare",
    html: () => ordinDeDeplasareHtml(BLANK_ORDIN_DEPLASARE, true),
    a4Only: true,
  },
  model_imputernicire: {
    base: "model-imputernicire",
    html: () => modelImputernicireHtml(BLANK_MODEL_IMPUTERNICIRE, true),
    a4Only: true,
  },
};

const names = process.argv.slice(2);
for (const n of names) if (!(n in FORMS)) throw new Error(`Formular necunoscut: ${n} (${Object.keys(FORMS).join(", ")})`);

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME });
try {
  for (const name of names.length ? names : Object.keys(FORMS)) {
    const { base, html, a4Only } = FORMS[name];
    const sizes = a4Only ? ["A4"] : ["A4", "A5"];
    for (const size of sizes) {
      const page = await browser.newPage();
      await page.setContent(html(size), { waitUntil: "load" });
      const file = join(OUT, `${base}-${size.toLowerCase()}.pdf`);
      await page.pdf({ path: file, preferCSSPageSize: true, printBackground: true, tagged: true });
      console.log(`${file} ${statSync(file).size} B`);
      await page.close();
    }

    // Preview: the A4 sheet as it prints (print CSS), scaled to PREVIEW_WIDTH.
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: PREVIEW_WIDTH / 794 });
    await page.emulateMedia({ media: "print" });
    await page.setContent(html("A4"), { waitUntil: "load" });
    await page.addStyleTag({ content: "body{margin:0;background:#fff}.sheet{padding:10mm;width:794px}" });
    const sheet = page.locator("main.sheet");
    const file = join(OUT, `${base}-preview.png`);
    await sheet.screenshot({ path: file, animations: "disabled" });
    const box = await sheet.boundingBox();
    console.log(`${file} ${statSync(file).size} B, ${Math.round((box.width * PREVIEW_WIDTH) / 794)}x${Math.round((box.height * PREVIEW_WIDTH) / 794)}`);
    await page.close();

    if (name === "pv_anulare") {
      const docx = join(OUT, `${base}.docx`);
      writeFileSync(docx, buildMinimalDocx(["PROCES VERBAL ANULARE BON FISCAL — model necompletat", "", "Completați sesizarea (art. 36 lit. a)), decizia (lit. b)) și checklist-ul dosarului.", ""]));
      console.log(`${docx} ${statSync(docx).size} B`);
    }
    if (name === "pv_predare") {
      const docx = join(OUT, `${base}.docx`);
      writeFileSync(
        docx,
        buildMinimalDocx([
          "PROCES-VERBAL DE PREDARE-PRIMIRE — model necompletat",
          "",
          "Completați predătorul, primitorul, lista predată-primită și semnăturile.",
          "",
        ]),
      );
      console.log(`${docx} ${statSync(docx).size} B`);
    }
    if (name === "inventar_lista") {
      const docx = join(OUT, `${base}.docx`);
      writeFileSync(
        docx,
        buildMinimalDocx([
          "LISTĂ DE INVENTARIERE — model necompletat",
          "",
          "Completați gestiunea, produsele, semnăturile comisiei și declarația gestionarului.",
          "",
        ]),
      );
      console.log(`${docx} ${statSync(docx).size} B`);
    }
    if (name === "inventar_pv") {
      const docx = join(OUT, `${base}.docx`);
      writeFileSync(
        docx,
        buildMinimalDocx([
          "PROCES-VERBAL — REZULTATE INVENTARIERE — model necompletat",
          "",
          "Completați datele comisiei, perioada, plusurile/lipsurile și concluziile.",
          "",
        ]),
      );
      console.log(`${docx} ${statSync(docx).size} B`);
    }
    if (name === "ordin_deplasare") {
      const docx = join(OUT, `${base}.docx`);
      writeFileSync(
        docx,
        buildMinimalDocx([
          "ORDIN DE DEPLASARE (DELEGAȚIE) — model necompletat",
          "",
          "Completați unitatea, salariatul delegat, destinația, scopul, perioada și semnăturile.",
          "",
        ]),
      );
      console.log(`${docx} ${statSync(docx).size} B`);
    }
    if (name === "model_imputernicire") {
      const docx = join(OUT, `${base}.docx`);
      writeFileSync(
        docx,
        buildMinimalDocx([
          "ÎMPUTERNICIRE — model necompletat",
          "",
          "Completați împuternicitorul, împuternicitul, obiectul, valabilitatea, locul, data și semnăturile.",
          "",
        ]),
      );
      console.log(`${docx} ${statSync(docx).size} B`);
    }
  }
} finally {
  await browser.close();
}
