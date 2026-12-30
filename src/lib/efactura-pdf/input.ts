// Pure helpers for the e-Factura → PDF tool: zip detection, invoice pick from the SPV zip,
// document type and invoice number. No I/O; file contents are never logged.

import { unzipSync } from "fflate";
import {
  MAX_XML_BYTES,
  MSG_BAD_ZIP,
  MSG_EMPTY,
  MSG_NOT_INVOICE,
  MSG_NOT_XML_OR_ZIP,
  MSG_ZIP_NO_XML,
} from "./constants.ts";

/** ANAF converter path: FACT1 for Invoice, FCN for CreditNote. */
export type EfacturaDocType = "FACT1" | "FCN";

export type InvoiceInput =
  | { ok: true; xml: Uint8Array; docType: EfacturaDocType; invoiceNumber: string | null; fromZip: boolean }
  | { ok: false; error: string };

/** Local file header magic "PK\x03\x04" (also empty "PK\x05\x06" and spanned "PK\x07\x08"). */
export function isZip(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 3 || bytes[2] === 5 || bytes[2] === 7) &&
    (bytes[3] === 4 || bytes[3] === 6 || bytes[3] === 8)
  );
}

function baseName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

/** Zip entries that can hold the invoice: *.xml, not the semnatura_*.xml signature, not macOS metadata. */
export function isInvoiceXmlCandidate(path: string): boolean {
  if (path.endsWith("/") || path.startsWith("__MACOSX/")) return false;
  const name = baseName(path).toLowerCase();
  return name.endsWith(".xml") && !name.startsWith("semnatura") && !name.startsWith("._");
}

/** First zip entry that is an invoice XML (ANAF's SPV zip: {id}.xml + semnatura_{id}.xml). */
export function pickInvoiceXmlName(names: string[]): string | null {
  return names.find(isInvoiceXmlCandidate) ?? null;
}

export function decodeXmlText(bytes: Uint8Array): string {
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes).replace(/^﻿/, "");
}

/** Local name of the root element, skipping the XML declaration, comments and DOCTYPE. */
export function rootElementName(xml: string): string | null {
  const body = xml
    .replace(/^﻿/, "")
    .replace(/<\?[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!DOCTYPE[^>]*>/gi, "");
  const m = /<\s*(?:[A-Za-z_][\w.-]*:)?([A-Za-z_][\w.-]*)[\s/>]/.exec(body);
  return m ? m[1] : null;
}

export function detectDocType(xml: string): EfacturaDocType | null {
  const root = rootElementName(xml);
  if (root === "Invoice") return "FACT1";
  if (root === "CreditNote") return "FCN";
  return null;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

/**
 * Document number (root cbc:ID). In UBL it comes before every cac:* aggregate,
 * so the first ID outside UBLExtensions is the invoice number.
 */
export function extractInvoiceNumber(xml: string): string | null {
  const body = xml
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(?:[\w.-]+:)?UBLExtensions\b[\s\S]*?<\/(?:[\w.-]+:)?UBLExtensions>/g, "");
  const m = /<(?:[\w.-]+:)?ID(?:\s[^>]*)?>([^<]*)<\//.exec(body);
  if (!m) return null;
  const value = decodeEntities(m[1]).trim();
  return value || null;
}

/** ASCII-only download name: factura-{nr}.pdf / nota-de-credit-{nr}.pdf. */
export function pdfFilename(invoiceNumber: string | null, docType: EfacturaDocType): string {
  const prefix = docType === "FCN" ? "nota-de-credit" : "factura";
  const safe = (invoiceNumber ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .slice(0, 60)
    .replace(/^[-.]+|[-.]+$/g, "");
  return safe ? `${prefix}-${safe}.pdf` : `${prefix}.pdf`;
}

function looksLikeXml(bytes: Uint8Array): boolean {
  return decodeXmlText(bytes.subarray(0, 256)).trimStart().startsWith("<");
}

/** Raw upload (XML or SPV zip) → the invoice XML bytes, unchanged, plus what ANAF needs to know. */
export function readInvoiceInput(bytes: Uint8Array): InvoiceInput {
  if (bytes.length === 0) return { ok: false, error: MSG_EMPTY };

  let xml: Uint8Array;
  let fromZip = false;
  if (isZip(bytes)) {
    let entries: Record<string, Uint8Array>;
    try {
      entries = unzipSync(bytes, {
        filter: (f) => isInvoiceXmlCandidate(f.name) && f.originalSize <= MAX_XML_BYTES,
      });
    } catch {
      return { ok: false, error: MSG_BAD_ZIP };
    }
    const name = pickInvoiceXmlName(Object.keys(entries));
    if (!name) return { ok: false, error: MSG_ZIP_NO_XML };
    xml = entries[name];
    fromZip = true;
  } else {
    xml = bytes;
  }

  if (!looksLikeXml(xml)) return { ok: false, error: fromZip ? MSG_ZIP_NO_XML : MSG_NOT_XML_OR_ZIP };
  const text = decodeXmlText(xml);
  const docType = detectDocType(text);
  if (!docType) return { ok: false, error: MSG_NOT_INVOICE };
  return { ok: true, xml, docType, invoiceNumber: extractInvoiceNumber(text), fromZip };
}
