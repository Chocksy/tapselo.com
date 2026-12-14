/** ANAF PlatitorTvaRest v9 — doc: https://static.anaf.ro/static/10/Anaf/Informatii_R/Servicii_web/doc_WS_V9.txt */
export const ANAF_TVA_URL = "https://webservicesp.anaf.ro/api/PlatitorTvaRest/v9/tva";
/** Portal ANAF (din 2026-12); înlocuiește adresele vechi www.anaf.ro/* care redirecționează spre /portal. */
export const ANAF_PORTAL_HOME_URL = "https://www.anaf.ro/portal";
/** Registre publice TVA, inactivi/reactivați, TVA la încasare — căutare după CUI pe portal. */
export const ANAF_OPERATOR_REGISTERS_URL =
  "https://www.anaf.ro/portal/servicii-online/cele-mai-utilizate-servicii/informatii-despre-operatorii-economici";
export const ANAF_PUBLIC_REGISTRY_URL = ANAF_OPERATOR_REGISTERS_URL;
export const ANAF_INACTIVE_REGISTRY_URL = ANAF_OPERATOR_REGISTERS_URL;
export const ANAF_VAT_ON_CASH_REGISTRY_URL = ANAF_OPERATOR_REGISTERS_URL;
export const ANAF_MAX_CUIS_PER_REQUEST = 100;
export const ANAF_MIN_MS_BETWEEN_REQUESTS = 1000;
export const ANAF_PROXY_CACHE_SECONDS = 86_400;
