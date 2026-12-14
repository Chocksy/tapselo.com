import { strToU8, zipSync } from "fflate";
import type { EvidentaDeseuriPayload, EvidentaDeseuriRow } from "./evidenta-deseuri-types.ts";
import { XLSX_MIME, downloadBlob } from "./spreadsheet.ts";

type Cell = string | number | null | { text: string; bold: true };
type Row = Cell[];

const MONTHS = [
  "Ianuarie",
  "Februarie",
  "Martie",
  "Aprilie",
  "Mai",
  "Iunie",
  "Iulie",
  "August",
  "Septembrie",
  "Octombrie",
  "Noiembrie",
  "Decembrie",
];

const S_BOLD = 1;
const S_NUM = 2;

function escXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
}

function colName(i: number): string {
  let s = "";
  let n = i;
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

function cellXml(c: Cell, ref: string, boldRow: boolean): string {
  if (c === null || c === "") return "";
  if (typeof c === "number")
    return `<c r="${ref}" s="${boldRow ? S_BOLD : S_NUM}"><v>${c}</v></c>`;
  const text = typeof c === "string" ? c : c.text;
  const bold = boldRow || typeof c !== "string";
  return `<c r="${ref}" t="inlineStr"${bold ? ` s="${S_BOLD}"` : ""}><is><t xml:space="preserve">${escXml(text)}</t></is></c>`;
}

function sheetXml(rows: Row[], boldRows: Set<number>): string {
  const body = rows
    .map(
      (r, ri) =>
        `<row r="${ri + 1}">${r.map((c, ci) => cellXml(c, `${colName(ci)}${ri + 1}`, boldRows.has(ri))).join("")}</row>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<sheetData>${body}</sheetData>
</worksheet>`;
}

function contentTypesXml(sheetCount: number): string {
  const overrides = [
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>`,
    ...Array.from(
      { length: sheetCount },
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    ),
    `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>`,
  ].join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
${overrides}
</Types>`;
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="2"><font><sz val="11"/></font><font><b/><sz val="11"/></font></fonts>
<fills count="1"><fill><patternFill patternType="none"/></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellXfs count="3">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0"/>
<xf numFmtId="2" fontId="0" fillId="0" borderId="0"/>
</cellXfs>
</styleSheet>`;

function packSheets(sheets: { name: string; rows: Row[]; boldRows: Set<number> }[]): Uint8Array {
  const sheetParts: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(contentTypesXml(sheets.length)),
    "_rels/.rels": strToU8(
      `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ),
    "xl/workbook.xml": strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets>${sheets.map((s, i) => `<sheet name="${escXml(s.name.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets>
</workbook>`),
    "xl/_rels/workbook.xml.rels": strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    "xl/styles.xml": strToU8(STYLES),
  };
  sheets.forEach((s, i) => {
    sheetParts[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(sheetXml(s.rows, s.boldRows));
  });
  return zipSync(sheetParts);
}

function monthlySummaryRows(p: EvidentaDeseuriPayload): { rows: Row[]; boldRows: Set<number> } {
  const rows: Row[] = [
    [{ text: "Evidența gestiunii deșeurilor — sinteză lunară", bold: true }],
    ["Firmă", p.company, "CUI", p.company_tax_id ?? ""],
    ["Punct de lucru", p.location ?? "", "An / lună", `${p.year} / ${MONTHS[p.month - 1] ?? p.month}`],
    [],
    [
      "Cod",
      "Denumire",
      "U.M.",
      "Generate",
      "Valorificate",
      "Eliminate",
      "Predate",
      "Operator valorificare",
      "Contract valorificare",
      "Operator eliminare",
      "Contract eliminare",
    ],
  ];
  const boldRows = new Set<number>([4]);
  for (const r of p.rows) {
    rows.push([
      r.code,
      r.name,
      r.unit ?? "",
      r.qty_generated ?? null,
      r.qty_valorificat ?? null,
      r.qty_eliminat ?? null,
      r.qty_predat ?? null,
      r.valorificare_agent ?? "",
      r.valorificare_contract ?? "",
      r.eliminare_agent ?? "",
      r.eliminare_contract ?? "",
    ]);
  }
  return { rows, boldRows };
}

function annualCap1Rows(p: EvidentaDeseuriPayload, row: EvidentaDeseuriRow): { rows: Row[]; boldRows: Set<number> } {
  const rows: Row[] = [
    [{ text: `Capitol 1 — ${row.code} ${row.name}`, bold: true }],
    ["Luna", "Generate", "Valorificate", "Eliminate"],
  ];
  const boldRows = new Set<number>([1]);
  const m = p.month;
  MONTHS.forEach((name, i) => {
    const fill = i + 1 === m;
    rows.push([
      name,
      fill ? (row.qty_generated ?? null) : null,
      fill ? (row.qty_valorificat ?? null) : null,
      fill ? (row.qty_eliminat ?? null) : null,
    ]);
  });
  return { rows, boldRows };
}

function sheetTitleCode(s: { rows: Row[] }, fallback: string): string {
  const title = s.rows[0];
  const t = title && typeof title[0] === "object" ? title[0].text : "";
  const code = t.match(/\d{2} \d{2} \d{2}/)?.[0] ?? fallback;
  return code.replace(/ /g, "");
}

export function evidentaDeseuriXlsx(p: EvidentaDeseuriPayload, includeAnnualSheets: boolean): Uint8Array {
  const sheetData = [monthlySummaryRows(p)];
  if (includeAnnualSheets) {
    for (const r of p.rows) {
      sheetData.push(annualCap1Rows(p, r));
    }
  }
  return packSheets(
    sheetData.map((s, i) => ({
      name: i === 0 ? "Luna curentă" : sheetTitleCode(s, `Tip${i}`),
      rows: s.rows,
      boldRows: s.boldRows,
    })),
  );
}

export function downloadEvidentaDeseuriExcel(
  p: EvidentaDeseuriPayload,
  includeAnnualSheets: boolean,
  filename?: string,
): void {
  const blob = new Blob([evidentaDeseuriXlsx(p, includeAnnualSheets) as Uint8Array<ArrayBuffer>], { type: XLSX_MIME });
  const ym = `${p.year}-${String(p.month).padStart(2, "0")}`;
  downloadBlob(blob, filename ?? `evidenta-deseuri-${ym}.xlsx`);
}