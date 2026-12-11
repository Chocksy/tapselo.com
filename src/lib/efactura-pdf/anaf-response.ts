// Classifies what ANAF's transformare endpoint sent back. ANAF answers HTTP 200 for almost
// everything, so the body decides: %PDF = success, JSON {stare:"nok", Messages} = validation
// errors, HTML = the F5 "Request Rejected" firewall page.

import { ANAF_CONVERTER_BASE } from "./constants.ts";
import type { EfacturaDocType } from "./input.ts";

export type AnafOutcome =
  | { kind: "pdf" }
  | { kind: "errors"; messages: string[] }
  | { kind: "rejected" }
  | { kind: "unknown" };

const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 600;

export function converterUrl(docType: EfacturaDocType, skipValidation: boolean): string {
  return `${ANAF_CONVERTER_BASE}/${docType}${skipValidation ? "/DA" : ""}`;
}

export function isPdf(bytes: Uint8Array): boolean {
  return bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d;
}

function cleanMessage(s: string): string {
  const t = s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  return t.length > MAX_MESSAGE_CHARS ? `${t.slice(0, MAX_MESSAGE_CHARS - 1)}…` : t;
}

/** ANAF error JSON: {"stare":"nok","Messages":[{"message":"..."}],"trace_id":"..."}. */
export function anafMessages(json: unknown): string[] | null {
  if (!json || typeof json !== "object") return null;
  const o = json as Record<string, unknown>;
  const list = o.Messages ?? o.messages;
  if (!Array.isArray(list)) return o.stare === "nok" ? [] : null;
  const out: string[] = [];
  for (const item of list) {
    const raw = typeof item === "string" ? item : (item as Record<string, unknown> | null)?.message;
    if (typeof raw === "string" && raw.trim()) out.push(cleanMessage(raw));
    if (out.length >= MAX_MESSAGES) break;
  }
  return out;
}

export function classifyAnafResponse(bytes: Uint8Array): AnafOutcome {
  if (isPdf(bytes)) return { kind: "pdf" };
  const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(0, 256 * 1024)).trim();
  const head = text.slice(0, 200).toLowerCase();
  if (head.startsWith("<") || text.includes("Request Rejected")) return { kind: "rejected" };
  if (head.startsWith("{")) {
    try {
      const messages = anafMessages(JSON.parse(text));
      if (messages) return { kind: "errors", messages };
    } catch {
      return { kind: "unknown" };
    }
  }
  return { kind: "unknown" };
}
