export interface CompanyInfo {
  cui: string;
  name: string;
  address: string;
  registration_number: string | null;
  caen: string | null;
  status: string | null;
  vat_payer: boolean;
  vat_on_cash: boolean;
  split_vat: boolean;
  inactive: boolean;
  inactive_since: string | null;
  inactive_reactivated_on: string | null;
  inactive_published_on: string | null;
  deregistered_on: string | null;
  vat_on_cash_since: string | null;
  vat_on_cash_until: string | null;
  vat_on_cash_published: string | null;
  efactura_registry: boolean;
  efactura_since: string | null;
  date: string;
}
