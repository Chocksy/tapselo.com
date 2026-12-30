export interface EvidentaDeseuriRow {
  code: string;
  /** Denumire din listă sau completată manual */
  name: string;
  physical_state?: string;
  unit?: string;
  qty_generated?: number;
  qty_valorificat?: number;
  qty_eliminat?: number;
  /** Predat către operator (cantitate) — informativ față de valorificat/eliminat */
  qty_predat?: number;
  valorificare_operation?: string;
  valorificare_agent?: string;
  valorificare_contract?: string;
  eliminare_operation?: string;
  eliminare_agent?: string;
  eliminare_contract?: string;
}

export interface EvidentaDeseuriPayload {
  company: string;
  company_tax_id?: string;
  location?: string;
  year: number;
  month: number;
  rows: EvidentaDeseuriRow[];
}

export interface WasteCodeEntry {
  code: string;
  name: string;
  chapter: string;
  hazardous: boolean;
}