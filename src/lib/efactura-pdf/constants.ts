/** ANAF public e-Factura XML → PDF converter (no auth, no CORS on the validating path). Checked live 2026-12-11. */
export const ANAF_CONVERTER_BASE = "https://webservicesp.anaf.ro/prod/FCTEL/rest/transformare";

/** Upload limit of the Tapselo endpoint (XML or ANAF zip). */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
/** ANAF accepts e-Factura XML files up to 10 MB; larger entries in a zip are skipped. */
export const MAX_XML_BYTES = 10 * 1024 * 1024;
export const ANAF_TIMEOUT_MS = 25_000;

/** Response header: "validated" (ANAF checked the XML) or "skipped" (/DA fallback). */
export const VALIDATION_HEADER = "X-Efactura-Validation";
/** URI-encoded JSON string[] with ANAF's validation messages when the /DA fallback was used. */
export const VALIDATION_MESSAGES_HEADER = "X-Efactura-Validation-Messages";

export const MSG_BAD_METHOD = "Metodă neacceptată. Trimite fișierul prin POST.";
export const MSG_EMPTY = "Fișierul este gol. Alege un fișier XML e-Factura sau arhiva ZIP descărcată din SPV.";
export const MSG_TOO_LARGE = "Fișierul depășește 5 MB. Trimite doar XML-ul facturii sau arhiva ZIP din SPV.";
export const MSG_NOT_XML_OR_ZIP = "Fișierul nu este XML sau ZIP. Alege XML-ul e-Factura sau arhiva ZIP descărcată din SPV.";
export const MSG_BAD_ZIP = "Arhiva ZIP nu poate fi deschisă. Descarc-o din nou din SPV și reîncearcă.";
export const MSG_ZIP_NO_XML = "Arhiva nu conține XML-ul facturii (doar semnătura sau alte fișiere).";
export const MSG_NOT_INVOICE =
  "Fișierul nu pare o e-Factură: elementul principal trebuie să fie Invoice sau CreditNote (format UBL / CIUS-RO).";
export const MSG_ANAF_INVALID = "ANAF nu a putut genera PDF-ul. Mesajele ANAF sunt mai jos.";
export const MSG_ANAF_REJECTED =
  "ANAF a respins temporar cererea (pagina „Request Rejected”). Încearcă din nou peste câteva minute.";
export const MSG_ANAF_UNAVAILABLE = "Serviciul ANAF de transformare nu răspunde. Încearcă din nou peste câteva minute.";
export const MSG_RATE_LIMIT = "Prea multe conversii simultan. Așteaptă o secundă și încearcă din nou.";
