// Shared PostHog config and event helpers for tapselo.com (browser) and tests.
// Same project as the POS app (Chocksy/pos); ingestion via t.tapselo.com reverse proxy.

/** Public write-only ingestion key (safe to ship in static assets). */
export const DEFAULT_POSTHOG_KEY = "phc_OOLSIySyCe9V37b0M2M40s8riA38SDYJ7zEhsiMAtyn"; // gitleaks:allow

export const DEFAULT_POSTHOG_HOST = "https://t.tapselo.com";
/** EU project — t.tapselo.com resolves to europehog.com / eu PostHog. */
export const DEFAULT_POSTHOG_UI_HOST = "https://eu.posthog.com";

export type AnalyticsTool =
  | "a4200"
  | "calculator_tva"
  | "registru_casa"
  | "generator_nir"
  | "borderou_achizitie"
  | "generator_cod_de_bare"
  | "calculator_adaos"
  | "calculator_reducere"
  | "verificare_cod_de_bare"
  | "verificare_cui"
  | "verificare_vies"
  | "afise_obligatorii"
  | "fisa_de_magazie"
  | "dispozitie_de_plata"
  | "generator_aviz"
  | "declaratie_conformitate_alimente"
  | "pv_anulare_bon"
  | "pv_predare_primire"
  | "inventar_anual"
  | "ordin_de_deplasare"
  | "model_imputernicire"
  | "grafic_temperatura_frigider"
  | "transformare_xml_pdf"
  | "evidenta_deseuri";

export type ToolAction =
  | "check"
  | "generate_pdf"
  | "download"
  | "calculate"
  | "lookup"
  | "ean_lookup"
  | "camera_scan"
  | "print"
  | "download_png"
  | "download_svg"
  | "print_sheet"
  | "download_blank"
  | "download_docx";

export type A4200CheckResult = "ok" | "errors";

const SENSITIVE_KEY = /^(ean|cui|nui|cif|filename|file|name|price|message|query|barcode|product|supplier|company|tax)/i;
const EAN_BODY = /\d{8,13}/;

/** cta_click fields: never run EAN-like body heuristics (UTM dates, paths, etc.). */
const CTA_CLICK_PLAIN_STRING_KEYS = new Set([
  "location",
  "page_path",
  "target",
  "target_url",
  "utm_source",
  "utm_medium",
  "utm_campaign",
]);

export interface PostHogPublicConfig {
  key: string;
  apiHost: string;
  uiHost: string;
}

export function resolvePostHogConfig(env: {
  PUBLIC_POSTHOG_KEY?: string;
  PUBLIC_POSTHOG_HOST?: string;
}): PostHogPublicConfig {
  const key = env.PUBLIC_POSTHOG_KEY?.trim() || DEFAULT_POSTHOG_KEY;
  const apiHost = (env.PUBLIC_POSTHOG_HOST?.trim() || DEFAULT_POSTHOG_HOST).replace(/\/+$/, "");
  return { key, apiHost, uiHost: DEFAULT_POSTHOG_UI_HOST };
}

/** No analytics on local dev hosts or Astro dev server. */
export function isAnalyticsEnabled(hostname: string, astroDev: boolean): boolean {
  const h = hostname.toLowerCase();
  const e2e =
    typeof globalThis !== "undefined" &&
    (globalThis as { __TAPSELO_ANALYTICS_E2E__?: boolean }).__TAPSELO_ANALYTICS_E2E__;
  if (e2e && (h === "localhost" || h === "127.0.0.1")) return true;
  if (astroDev) return false;
  if (h === "localhost" || h === "127.0.0.1" || h.endsWith(".local")) return false;
  return true;
}

function sanitizeValue(key: string, value: unknown, plainStringKeys: Set<string>): string | number | boolean | null | undefined {
  if (value === null) return null;
  if (typeof value === "boolean" || typeof value === "number") return value;
  if (typeof value === "string") {
    if (plainStringKeys.has(key)) return value;
    const compact = value.replace(/[\s-]/g, "");
    if (EAN_BODY.test(compact)) return undefined;
    return value;
  }
  return undefined;
}

/** Drop sensitive keys and EAN-like digit runs before events leave the browser. */
export function sanitizeEventProperties(
  properties: Record<string, unknown>,
): Record<string, string | number | boolean | null> {
  const out: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (SENSITIVE_KEY.test(key)) continue;
    const v = sanitizeValue(key, value, new Set());
    if (v !== undefined) out[key] = v;
  }
  return out;
}

/** Sanitize cta_click payloads; UTM and path fields are kept verbatim. */
export function sanitizeCtaClickProperties(
  properties: Record<string, unknown>,
): Record<string, string | number | boolean | null> {
  const out: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (SENSITIVE_KEY.test(key)) continue;
    const v = sanitizeValue(key, value, CTA_CLICK_PLAIN_STRING_KEYS);
    if (v !== undefined) out[key] = v;
  }
  return out;
}

export function toolUsedProperties(
  tool: AnalyticsTool,
  action: ToolAction,
  extra?: Record<string, unknown>,
): Record<string, string | number | boolean | null> {
  return sanitizeEventProperties({ tool, action, ...extra });
}

export function barcodeLookupProperties(foundTapselo: boolean, foundOff: boolean): Record<string, boolean> {
  return { found_tapselo: foundTapselo, found_off: foundOff };
}
