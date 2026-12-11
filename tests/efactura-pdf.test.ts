import { test } from "node:test";
import assert from "node:assert/strict";
import { strToU8, zipSync } from "fflate";
import {
  detectDocType,
  extractInvoiceNumber,
  isZip,
  pdfFilename,
  pickInvoiceXmlName,
  readInvoiceInput,
  rootElementName,
} from "../src/lib/efactura-pdf/input.ts";
import { anafMessages, classifyAnafResponse, converterUrl, isPdf } from "../src/lib/efactura-pdf/anaf-response.ts";
import {
  convertInvoiceXml,
  encodeValidationMessages,
  handleEfacturaPdfPost,
  type EfacturaPdfDeps,
} from "../src/lib/efactura-pdf/proxy.ts";
import {
  MAX_UPLOAD_BYTES,
  MSG_ANAF_INVALID,
  MSG_ANAF_REJECTED,
  MSG_ANAF_UNAVAILABLE,
  MSG_NOT_INVOICE,
  MSG_NOT_XML_OR_ZIP,
  MSG_TOO_LARGE,
  MSG_ZIP_NO_XML,
  VALIDATION_HEADER,
  VALIDATION_MESSAGES_HEADER,
} from "../src/lib/efactura-pdf/constants.ts";
import { AnafRequestThrottle } from "../src/lib/cui-anaf/throttle.ts";
import {
  convertFileViaApi,
  decodeValidationMessages,
  filenameFromDisposition,
  MSG_NETWORK,
  MSG_WRONG_EXTENSION,
  precheckFile,
} from "../src/lib/efactura-pdf/client.ts";

const INVOICE = `<?xml version="1.0" encoding="UTF-8"?>
<!-- generat de ERP -->
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2">
<ext:UBLExtensions><ext:UBLExtension><cbc:ID>ext-id</cbc:ID></ext:UBLExtension></ext:UBLExtensions>
<cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:efactura.mfinante.ro:CIUS-RO:1.0.1</cbc:CustomizationID>
<cbc:ID>FCT 2026/0042 &amp; B</cbc:ID>
<cac:AccountingSupplierParty xmlns:cac="x"><cac:Party><cbc:ID>9999</cbc:ID></cac:Party></cac:AccountingSupplierParty>
</Invoice>`;

const CREDIT_NOTE = `﻿<?xml version="1.0"?><ubl:CreditNote xmlns:ubl="urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2" xmlns:cbc="c"><cbc:ID>NC-7</cbc:ID></ubl:CreditNote>`;

const PDF_BYTES = strToU8("%PDF-1.5\n%fake\n");
const ANAF_NOK = JSON.stringify({
  stare: "nok",
  Messages: [{ message: "E: validari globale  eroare: [BR-RO-010] Numarul facturii trebuie sa contina cel putin un caracter numeric" }],
  trace_id: "t",
});
const FIREWALL = "<html><head><title>Request Rejected</title></head><body>The requested URL was rejected.</body></html>";

test("isZip: PK\\x03\\x04 header only", () => {
  assert.ok(isZip(zipSync({ "a.xml": strToU8("<a/>") })));
  assert.ok(!isZip(strToU8(INVOICE)));
  assert.ok(!isZip(strToU8("PK")));
});

test("pickInvoiceXmlName skips the semnatura file, folders and macOS metadata", () => {
  assert.equal(pickInvoiceXmlName(["semnatura_4123.xml", "4123.xml"]), "4123.xml");
  assert.equal(pickInvoiceXmlName(["SEMNATURA_1.XML", "__MACOSX/._1.xml", "dir/", "dir/1.XML"]), "dir/1.XML");
  assert.equal(pickInvoiceXmlName(["semnatura_1.xml", "readme.txt"]), null);
});

test("doc type from the root element (prefixed, BOM, comments)", () => {
  assert.equal(rootElementName(INVOICE), "Invoice");
  assert.equal(detectDocType(INVOICE), "FACT1");
  assert.equal(detectDocType(CREDIT_NOTE), "FCN");
  assert.equal(detectDocType(`<header xmlns="mfp:anaf:dgti:efactura:mesajEroriFactuta:v1"/>`), null);
});

test("invoice number = root cbc:ID, outside UBLExtensions, entities decoded", () => {
  assert.equal(extractInvoiceNumber(INVOICE), "FCT 2026/0042 & B");
  assert.equal(extractInvoiceNumber(CREDIT_NOTE), "NC-7");
  assert.equal(extractInvoiceNumber("<Invoice><cbc:ID>  </cbc:ID></Invoice>"), null);
});

test("pdfFilename is ASCII and safe for Content-Disposition", () => {
  assert.equal(pdfFilename("FCT 2026/0042 & B", "FACT1"), "factura-FCT-2026-0042-B.pdf");
  assert.equal(pdfFilename("NC-7", "FCN"), "nota-de-credit-NC-7.pdf");
  assert.equal(pdfFilename("Șă\"\\", "FACT1"), "factura-Sa.pdf");
  assert.equal(pdfFilename(null, "FACT1"), "factura.pdf");
  assert.equal(pdfFilename("x".repeat(500), "FACT1"), `factura-${"x".repeat(60)}.pdf`);
  assert.equal(pdfFilename(`${"a".repeat(59)} b`, "FACT1"), `factura-${"a".repeat(59)}.pdf`);
});

test("readInvoiceInput: raw XML, SPV zip, errors", () => {
  const raw = readInvoiceInput(strToU8(INVOICE));
  assert.ok(raw.ok);
  if (raw.ok) {
    assert.equal(raw.docType, "FACT1");
    assert.equal(raw.fromZip, false);
    assert.equal(raw.invoiceNumber, "FCT 2026/0042 & B");
  }

  const zip = zipSync({ "semnatura_4123.xml": strToU8("<Signature/>"), "4123.xml": strToU8(CREDIT_NOTE) });
  const fromZip = readInvoiceInput(zip);
  assert.ok(fromZip.ok);
  if (fromZip.ok) {
    assert.equal(fromZip.docType, "FCN");
    assert.equal(fromZip.fromZip, true);
    assert.deepEqual(fromZip.xml, strToU8(CREDIT_NOTE), "XML bytes go to ANAF unchanged");
  }

  assert.deepEqual(readInvoiceInput(zipSync({ "semnatura_1.xml": strToU8("<x/>") })), { ok: false, error: MSG_ZIP_NO_XML });
  assert.deepEqual(readInvoiceInput(strToU8("%PDF-1.4")), { ok: false, error: MSG_NOT_XML_OR_ZIP });
  assert.deepEqual(readInvoiceInput(strToU8("<Order/>")), { ok: false, error: MSG_NOT_INVOICE });
  assert.equal(readInvoiceInput(new Uint8Array([0x50, 0x4b, 3, 4, 1, 2])).ok, false);
  assert.equal(readInvoiceInput(new Uint8Array()).ok, false);
});

test("classifyAnafResponse: %PDF magic decides, not the status", () => {
  assert.deepEqual(classifyAnafResponse(PDF_BYTES), { kind: "pdf" });
  assert.ok(isPdf(PDF_BYTES));
  const nok = classifyAnafResponse(strToU8(ANAF_NOK));
  assert.equal(nok.kind, "errors");
  if (nok.kind === "errors") assert.match(nok.messages[0], /^E: validari globale eroare: \[BR-RO-010\]/);
  assert.deepEqual(classifyAnafResponse(strToU8(FIREWALL)), { kind: "rejected" });
  assert.deepEqual(classifyAnafResponse(strToU8("{broken")), { kind: "unknown" });
  assert.deepEqual(classifyAnafResponse(new Uint8Array()), { kind: "unknown" });
  assert.deepEqual(anafMessages({ stare: "nok" }), []);
  assert.equal(anafMessages({ found: [] }), null);
});

test("converterUrl: FACT1 / FCN, /DA skips validation", () => {
  assert.equal(converterUrl("FACT1", false), "https://webservicesp.anaf.ro/prod/FCTEL/rest/transformare/FACT1");
  assert.equal(converterUrl("FCN", true), "https://webservicesp.anaf.ro/prod/FCTEL/rest/transformare/FCN/DA");
});

type Reply = string | Uint8Array | Error;

function fakeDeps(replies: Reply[]): EfacturaPdfDeps & { calls: string[] } {
  const calls: string[] = [];
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push(String(url));
    assert.equal((init?.headers as Record<string, string>)["Content-Type"], "text/plain");
    const next = replies.shift();
    if (next === undefined) throw new Error("unexpected ANAF call");
    if (next instanceof Error) throw next;
    return new Response(typeof next === "string" ? strToU8(next) : next, { status: 200 });
  }) as typeof fetch;
  return { fetch: fetchImpl, throttle: new AnafRequestThrottle(0), calls };
}

test("convert: validated PDF needs one call", async () => {
  const deps = fakeDeps([PDF_BYTES]);
  const r = await convertInvoiceXml(strToU8(INVOICE), "FACT1", deps);
  assert.ok(r.ok && r.validated);
  assert.deepEqual(deps.calls, ["https://webservicesp.anaf.ro/prod/FCTEL/rest/transformare/FACT1"]);
});

test("convert: validation errors → /DA fallback keeps ANAF's messages", async () => {
  const deps = fakeDeps([ANAF_NOK, PDF_BYTES]);
  const r = await convertInvoiceXml(strToU8(CREDIT_NOTE), "FCN", deps);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.validated, false);
    assert.equal(r.validationMessages.length, 1);
  }
  assert.deepEqual(deps.calls.map((u) => u.split("/transformare/")[1]), ["FCN", "FCN/DA"]);
});

test("convert: both fail → 422 with deduped ANAF messages; firewall → 502", async () => {
  const bad = await convertInvoiceXml(strToU8(INVOICE), "FACT1", fakeDeps([ANAF_NOK, ANAF_NOK]));
  assert.deepEqual(bad, { ok: false, status: 422, error: MSG_ANAF_INVALID, details: [JSON.parse(ANAF_NOK).Messages[0].message.replace(/\s+/g, " ")] });

  const fw = await convertInvoiceXml(strToU8(INVOICE), "FACT1", fakeDeps([FIREWALL, FIREWALL]));
  assert.equal(fw.ok, false);
  if (!fw.ok) assert.equal(fw.error, MSG_ANAF_REJECTED);
});

test("convert: network failure is not retried on /DA", async () => {
  const deps = fakeDeps([new Error("timeout")]);
  const r = await convertInvoiceXml(strToU8(INVOICE), "FACT1", deps);
  assert.deepEqual(r, { ok: false, status: 502, error: MSG_ANAF_UNAVAILABLE, details: [] });
  assert.equal(deps.calls.length, 1);
});

test("encodeValidationMessages stays ASCII and under the cap", () => {
  const enc = encodeValidationMessages(["Eroare ț".repeat(100), "b", "c", "d", "e", "f"], 1000);
  assert.ok(/^[\x20-\x7e]*$/.test(enc));
  assert.ok(enc.length <= 1000);
  // Keeps the first five messages, then drops from the end until the header fits.
  assert.deepEqual(JSON.parse(decodeURIComponent(enc)), []);
  assert.deepEqual(JSON.parse(decodeURIComponent(encodeValidationMessages(["a", "b", "c", "d", "e", "f"]))), ["a", "b", "c", "d", "e"]);
});

function post(body: BodyInit | null, method = "POST"): Request {
  return new Request("https://tapselo.com/api/efactura/pdf", { method, body: method === "POST" ? body : null });
}

test("handler: PDF with filename and validation header", async () => {
  const res = await handleEfacturaPdfPost(post(strToU8(INVOICE)), fakeDeps([PDF_BYTES]));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Type"), "application/pdf");
  assert.equal(res.headers.get("Content-Disposition"), 'attachment; filename="factura-FCT-2026-0042-B.pdf"');
  assert.equal(res.headers.get(VALIDATION_HEADER), "validated");
  assert.equal(res.headers.get("Cache-Control"), "no-store");
  assert.ok(isPdf(new Uint8Array(await res.arrayBuffer())));
});

test("handler: /DA fallback is flagged with ANAF's messages", async () => {
  const zip = zipSync({ "semnatura_1.xml": strToU8("<x/>"), "1.xml": strToU8(INVOICE) });
  const res = await handleEfacturaPdfPost(post(zip), fakeDeps([ANAF_NOK, PDF_BYTES]));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get(VALIDATION_HEADER), "skipped");
  const msgs = JSON.parse(decodeURIComponent(res.headers.get(VALIDATION_MESSAGES_HEADER) ?? ""));
  assert.match(msgs[0], /BR-RO-010/);
});

test("handler: method, size, input and ANAF errors are JSON {error, details}", async () => {
  const get = await handleEfacturaPdfPost(post(null, "GET"), fakeDeps([]));
  assert.equal(get.status, 405);
  assert.equal(get.headers.get("Allow"), "POST");

  const big = await handleEfacturaPdfPost(post(new Uint8Array(MAX_UPLOAD_BYTES + 1)), fakeDeps([]));
  assert.equal(big.status, 413);
  assert.deepEqual(await big.json(), { error: MSG_TOO_LARGE, details: [] });

  const notInvoice = await handleEfacturaPdfPost(post(strToU8("<Order/>")), fakeDeps([]));
  assert.equal(notInvoice.status, 400);
  assert.equal((await notInvoice.json()).error, MSG_NOT_INVOICE);

  const invalid = await handleEfacturaPdfPost(post(strToU8(INVOICE)), fakeDeps([ANAF_NOK, ANAF_NOK]));
  assert.equal(invalid.status, 422);
  const body = await invalid.json();
  assert.equal(body.error, MSG_ANAF_INVALID);
  assert.match(body.details[0], /BR-RO-010/);
});

test("handler: busy throttle answers 429 without calling ANAF", async () => {
  const deps = fakeDeps([]);
  deps.throttle = new AnafRequestThrottle(60_000);
  await deps.throttle.acquire();
  const res = await handleEfacturaPdfPost(post(strToU8(INVOICE)), deps);
  assert.equal(res.status, 429);
  assert.equal(res.headers.get("Retry-After"), "1");
  assert.equal(deps.calls.length, 0);
});

test("client: filename, validation header, precheck", () => {
  assert.equal(filenameFromDisposition('attachment; filename="factura-12.pdf"', "x.xml"), "factura-12.pdf");
  assert.equal(filenameFromDisposition(null, "4123.zip"), "4123.pdf");
  assert.deepEqual(decodeValidationMessages(encodeValidationMessages(["E: ț"])), ["E: ț"]);
  assert.deepEqual(decodeValidationMessages("%E0%A4%A"), []);
  assert.equal(precheckFile({ name: "F.XML", size: 10 }), null);
  assert.equal(precheckFile({ name: "f.pdf", size: 10 }), MSG_WRONG_EXTENSION);
  assert.equal(precheckFile({ name: "f.zip", size: MAX_UPLOAD_BYTES + 1 }), MSG_TOO_LARGE);
});

test("client: retries 429, then returns the PDF; JSON errors keep ANAF details", async () => {
  const replies = [
    new Response(JSON.stringify({ error: "busy", details: [] }), { status: 429, headers: { "Retry-After": "0" } }),
    new Response(PDF_BYTES, {
      status: 200,
      headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="factura-1.pdf"', [VALIDATION_HEADER]: "skipped" },
    }),
  ];
  const f = (async () => replies.shift()!) as typeof fetch;
  const file = Object.assign(new Blob([INVOICE]), { name: "1.xml" });
  const ok = await convertFileViaApi(file, "/api/efactura/pdf", f);
  assert.ok(ok.ok);
  if (ok.ok) {
    assert.equal(ok.filename, "factura-1.pdf");
    assert.equal(ok.validated, false);
  }

  const bad = (async () => new Response(JSON.stringify({ error: MSG_ANAF_INVALID, details: ["E: x"] }), { status: 422 })) as typeof fetch;
  assert.deepEqual(await convertFileViaApi(file, "/x", bad), { ok: false, error: MSG_ANAF_INVALID, details: ["E: x"] });

  const offline = (async () => {
    throw new TypeError("Failed to fetch");
  }) as typeof fetch;
  assert.deepEqual(await convertFileViaApi(file, "/x", offline), { ok: false, error: MSG_NETWORK, details: [] });
});
