import type { CompanyInfo } from "./types.ts";
import { inactiveRegistryStatus } from "./inactive-status.ts";
import { efacturaRegistryValue, yn, type CompanyDisplayRow } from "./display-common.ts";

export type CuiDisplayProfile = "full" | "inactive" | "vat_on_cash";

const row = (label: string, value: string): CompanyDisplayRow => ({ label, value });

export function companyDisplayRows(c: CompanyInfo, profile: CuiDisplayProfile = "full"): CompanyDisplayRow[] {
  if (profile === "full") {
    return companyDisplayRowsFull(c);
  }
  if (profile === "inactive") {
    return companyDisplayRowsInactive(c);
  }
  return companyDisplayRowsVatOnCash(c);
}

function coreIdentity(c: CompanyInfo): CompanyDisplayRow[] {
  return [
    row("Denumire", c.name || "—"),
    row("CUI", c.cui || "—"),
    row("Adresă", c.address || "—"),
  ];
}

function companyDisplayRowsFull(c: CompanyInfo): CompanyDisplayRow[] {
  const rows: CompanyDisplayRow[] = [
    ...coreIdentity(c),
    row("Plătitor de TVA", yn(c.vat_payer)),
    row("TVA la încasare", yn(c.vat_on_cash)),
    row("Stare în registrul inactivi/reactivați", inactiveRegistryStatus(c).headline),
    row("Inactiv fiscal (câmp ANAF)", yn(c.inactive)),
    row("Split TVA", yn(c.split_vat)),
    row("Registrul RO e-Factura", efacturaRegistryValue(c.efactura_registry, c.efactura_since)),
  ];
  appendOptionalFields(c, rows);
  return rows;
}

function companyDisplayRowsInactive(c: CompanyInfo): CompanyDisplayRow[] {
  const status = inactiveRegistryStatus(c);
  const rows: CompanyDisplayRow[] = [
    ...coreIdentity(c),
    row("Situație în registrul inactivi/reactivați", status.headline),
  ];
  if (c.inactive_since) rows.push(row("Data inactivării (ANAF)", c.inactive_since));
  if (c.inactive_reactivated_on) rows.push(row("Data reactivării (ANAF)", c.inactive_reactivated_on));
  if (c.inactive_published_on) rows.push(row("Data publicării în registru (ANAF)", c.inactive_published_on));
  if (c.deregistered_on) rows.push(row("Radiată la (ANAF)", c.deregistered_on));
  rows.push(row("Plătitor de TVA", yn(c.vat_payer)));
  rows.push(row("TVA la încasare", yn(c.vat_on_cash)));
  if (c.date) rows.push(row("Data interogării ANAF", c.date));
  return rows;
}

function companyDisplayRowsVatOnCash(c: CompanyInfo): CompanyDisplayRow[] {
  const rows: CompanyDisplayRow[] = [
    ...coreIdentity(c),
    row("Plătitor de TVA", yn(c.vat_payer)),
    row("Aplică TVA la încasare (ANAF)", c.vat_on_cash ? "da" : "nu"),
  ];
  if (c.vat_on_cash_since) rows.push(row("Început TVA la încasare (ANAF)", c.vat_on_cash_since));
  if (c.vat_on_cash_until) rows.push(row("Sfârșit TVA la încasare (ANAF)", c.vat_on_cash_until));
  if (c.vat_on_cash_published) rows.push(row("Data publicării în registru (ANAF)", c.vat_on_cash_published));
  rows.push(row("Inactiv în registrul ANAF", inactiveRegistryStatus(c).headline));
  if (c.date) rows.push(row("Data interogării ANAF", c.date));
  return rows;
}

function appendOptionalFields(c: CompanyInfo, rows: CompanyDisplayRow[]) {
  if (c.inactive_since) rows.push(row("Data inactivării (ANAF)", c.inactive_since));
  if (c.inactive_reactivated_on) rows.push(row("Data reactivării (ANAF)", c.inactive_reactivated_on));
  if (c.registration_number) rows.push(row("Nr. Registrul Comerțului", c.registration_number));
  if (c.caen) rows.push(row("Cod CAEN", c.caen));
  if (c.status) rows.push(row("Stare înregistrare", c.status));
  if (c.deregistered_on) rows.push(row("Radiată la", c.deregistered_on));
  if (c.date) rows.push(row("Data interogării ANAF", c.date));
}