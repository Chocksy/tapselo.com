import type { CompanyInfo } from "./types.ts";

export const yn = (b: boolean) => (b ? "da" : "nu");

/** RO e-Factura register value — when false, never imply the firm is not obliged to use e-Factura. */
export function efacturaRegistryValue(registry: boolean, since: string | null): string {
  if (registry) {
    return since && since.trim() ? `da (din ${since})` : "da";
  }
  return "nu apare în Registrul RO e-Factura";
}

export interface CompanyDisplayRow {
  label: string;
  value: string;
}

export type { CompanyInfo };