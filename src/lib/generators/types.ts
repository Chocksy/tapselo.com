// Payloads the generator tools send to public_tool_create_draft(p_kind, p_payload),
// and the record public_tool_draft(p_id) returns. Money is lei with 2 decimals (not cents).
// Optional fields are left out of the JSON when not given.

export const DRAFT_KINDS = ["flyer", "labels", "nir", "recipe", "cashbook"] as const;
export type DraftKind = (typeof DRAFT_KINDS)[number];

export interface FlyerProduct {
  name: string;
  /** Regular price, lei. */
  price: number;
  promo_price?: number;
  /** "kg", "buc", "l", ... */
  unit: string;
  /** Lowest price of the last 30 days, lei. Only shown when given. */
  prior_lowest_price?: number;
}

export interface FlyerPayload {
  store_name: string;
  phone?: string;
  address?: string;
  /** piata | promo | minimal */
  theme: string;
  /** YYYY-MM-DD */
  valid_until?: string;
  products: FlyerProduct[];
}

export interface LabelProduct {
  name: string;
  price: number;
  /** Selling unit: "buc", "kg", "l", ... */
  unit: string;
  /** Content of one item, e.g. 250 (with unit_label "g"). */
  unit_quantity?: number;
  /** g, kg, ml, cl, l, buc */
  unit_label?: string;
  /** Digits only, 8 or 13 long. Shown as a barcode only when the check digit is right. */
  ean?: string;
  /** Browser / local tool only: struck-through previous price when higher than `price`. */
  previous_price?: number;
  /** Browser / local tool only: bulk — show only unit price (HG 947/2000, art. 6). */
  sold_bulk?: boolean;
}

export interface LabelsPayload {
  products: LabelProduct[];
}

export interface NirLine {
  name: string;
  unit: string;
  quantity: number;
  /** Purchase price per unit without VAT, lei. */
  unit_cost: number;
  vat_rate: number;
  /** Sale price per unit with VAT, lei. */
  sale_price?: number;
  /** Quantity actually received; defaults to `quantity` (the invoice/aviz quantity). Values use this one. */
  quantity_received?: number;
}

export interface NirPayload {
  company: string;
  supplier: string;
  invoice_number: string;
  /** YYYY-MM-DD */
  invoice_date: string;
  markup_percent?: number;
  lines: NirLine[];
  /** NIR number and date (form 14-3-1A). Left as blanks to fill by hand when missing. */
  nir_number?: string;
  /** YYYY-MM-DD */
  nir_date?: string;
  /** Gestiunea (store / warehouse) */
  management?: string;
  company_tax_id?: string;
  supplier_tax_id?: string;
}

/** One row of the Borderou de achiziție (form 14-4-13): Produsul, Cod, U/M, Cantitate, Preț unitar de achiziție. */
export interface PurchaseSlipLine {
  name: string;
  code?: string;
  unit: string;
  quantity: number;
  /** Purchase price per unit, lei (the individual seller charges no VAT). */
  unit_price: number;
}

/** Borderou de achiziție (cod 14-4-13, OMFP nr. 2.634/2015) for goods bought from individuals. */
export interface PurchaseSlipPayload {
  /** Entitatea (buyer) and the header fields of the model. */
  company: string;
  company_tax_id?: string;
  /** Numărul de înmatriculare în Registrul comerțului/anul */
  company_trade_register?: string;
  company_address?: string;
  company_county?: string;
  doc_number: string;
  /** YYYY-MM-DD */
  date: string;
  /** The individual who sells (not on model 14-4-13; Anexa 1 pct. 2 asks for the parties). */
  seller_name: string;
  seller_address?: string;
  seller_id_type?: string;
  seller_id_series?: string;
  seller_id_number?: string;
  seller_cnp?: string;
  lines: PurchaseSlipLine[];
  /**
   * Optional income tax withheld at source, percent of the total (e.g. 10 under art. 115 alin. (1)
   * lit. a) Codul fiscal for the income in art. 114 alin. (2) lit. m^2)). Left out when not applicable.
   */
  withholding_percent?: number;
  buyer_name?: string;
  storekeeper_name?: string;
}

export interface RecipeIngredient {
  name: string;
  quantity: number;
  unit: string;
  /** Lei per one `unit`. */
  cost_per_unit?: number;
  allergens?: string[];
}

export interface RecipePayload {
  name: string;
  portions: number;
  ingredients: RecipeIngredient[];
}

export interface CashbookEntry {
  doc: string;
  /** "Nr. anexe" column of form 14-4-7A */
  annexes?: string;
  description: string;
  receipt?: number;
  payment?: number;
}

export interface CashbookPayload {
  company: string;
  /** YYYY-MM-DD */
  date: string;
  opening_balance: number;
  entries: CashbookEntry[];
}

export interface WarehouseCardEntry {
  /** YYYY-MM-DD */
  date: string;
  doc_number: string;
  doc_type: string;
  /** Intrări (quantity or value per row, per user input). */
  entries_in?: number;
  /** Ieșiri */
  entries_out?: number;
  /** Optional control signature note for the row. */
  control_signature?: string;
}

export interface WarehouseCardPayload {
  company: string;
  warehouse: string;
  product: string;
  product_code?: string;
  unit: string;
  unit_price?: number;
  opening_stock: number;
  rows: WarehouseCardEntry[];
}

export type CashOrderDirection = "plata" | "incasare";

export interface CashOrderPayload {
  company: string;
  company_tax_id?: string;
  doc_number: string;
  /** YYYY-MM-DD */
  date: string;
  direction: CashOrderDirection;
  person_name: string;
  person_role?: string;
  amount: number;
  /** Optional override; otherwise generated from amount. */
  amount_words?: string;
  purpose: string;
  beneficiary_id_type?: string;
  beneficiary_id_series?: string;
  beneficiary_id_number?: string;
  /** YYYY-MM-DD */
  beneficiary_date?: string;
}

/** One party block of the 14-3-6A header (furnizor or cumpărător). */
export interface AvizParty {
  /** Denumirea, forma juridică */
  name: string;
  /** Nr. de înmatriculare în Registrul comerțului/anul */
  trade_register?: string;
  /** Cod de identificare fiscală */
  tax_id?: string;
  /** Capitalul social, după caz (Norme generale, pct. 3) */
  share_capital?: string;
  /** Sediul (localitatea, str., nr.) */
  address?: string;
  /** Județul */
  county?: string;
}

export interface AvizLine {
  /** Specificația (produse, ambalaje etc.) */
  name: string;
  unit: string;
  /** Cantitatea livrată */
  quantity: number;
  /** Prețul unitar fără TVA, lei. Optional: the values may sit in another document. */
  unit_price?: number;
}

export type PvPredarePrimirePreset = "marfa" | "gestiune" | "echipament" | "inventar" | "documente" | "alte";

export interface PvPredarePrimireLine {
  name: string;
  unit: string;
  quantity: number;
  /** Valoare unitară, lei (opțional). */
  unit_value?: number;
  /** Starea bunului la predare. */
  condition?: string;
}

export interface PvPredarePrimireParty {
  name: string;
  role?: string;
  tax_id?: string;
}

export type ModelImputernicireGrantorKind = "pf" | "pj";

export type ModelImputernicirePurpose =
  | "ridicare_marfa"
  | "ridicare_documente"
  | "depunere_documente"
  | "reprezentare"
  | "alt_scop";

/** Model de împuternicire simplă (PF sau PJ) — practică uzuală, fără formă notarială. */
export interface ModelImputernicirePayload {
  grantor_kind: ModelImputernicireGrantorKind;
  /** PF: nume complet */
  grantor_name: string;
  grantor_id_series?: string;
  grantor_id_number?: string;
  grantor_id_issuer?: string;
  /** PJ */
  grantor_company?: string;
  grantor_cui?: string;
  grantor_rep_name?: string;
  grantor_rep_role?: string;
  /** Împuternicit */
  agent_name: string;
  agent_id_series?: string;
  agent_id_number?: string;
  agent_id_issuer?: string;
  purpose: ModelImputernicirePurpose;
  /** Text liber când purpose = alt_scop sau detalii suplimentare */
  purpose_detail?: string;
  validity?: string;
  place: string;
  /** YYYY-MM-DD */
  date: string;
  observations?: string;
}

/** Proces-verbal de predare-primire (practică de piață, fără cod unic în OMFP pentru toate cazurile). */
export interface PvPredarePrimirePayload {
  preset: PvPredarePrimirePreset;
  doc_number: string;
  /** YYYY-MM-DD */
  date: string;
  place: string;
  company?: string;
  company_tax_id?: string;
  /** Titlu personalizat; implicit după preset. */
  subject?: string;
  predator: PvPredarePrimireParty;
  primitor: PvPredarePrimireParty;
  lines: PvPredarePrimireLine[];
  observations?: string;
  /** Afișează coloanele de preț/valoare când există date. */
  show_values: boolean;
}

export type OrdinDeplasareScopPreset =
  | "ridicare_marfa"
  | "depunere_numerar"
  | "curs"
  | "intalnire_furnizor"
  | "altul";

/** Ordin de deplasare (delegație) — model practic, fără cod unic impus pentru toate cazurile. */
export interface OrdinDeDeplasarePayload {
  doc_number: string;
  /** YYYY-MM-DD — data ordinului */
  date: string;
  company: string;
  company_tax_id?: string;
  employee_name: string;
  employee_role: string;
  destination_country?: string;
  destination_city: string;
  destination_detail?: string;
  scop_preset: OrdinDeplasareScopPreset;
  scop_detail?: string;
  /** YYYY-MM-DD */
  departure_date: string;
  /** YYYY-MM-DD */
  return_date: string;
  transport: string;
  /** Câmp liber opțional — fără calcul automat de sume. */
  per_diem_note?: string;
  observations?: string;
  approver_name?: string;
  approver_role?: string;
}

export interface InventarAnualLine {
  name: string;
  unit: string;
  quantity: number;
  unit_price?: number;
  observations?: string;
}

export interface InventarAnualMember {
  name: string;
  role?: string;
}

/** Listă de inventariere (model practic OMFP 2.861/2009). */
export interface InventarAnualListaPayload {
  company?: string;
  company_tax_id?: string;
  gestiune: string;
  /** YYYY-MM-DD */
  date: string;
  list_number?: string;
  lines: InventarAnualLine[];
  commission: InventarAnualMember[];
  manager_name: string;
  manager_role?: string;
  manager_declaration?: string;
  manager_objections?: string;
}

/** Proces-verbal privind rezultatele inventarierii (câmpuri pct. 4 Norme OMFP 2.861/2009). */
export interface InventarAnualPvPayload {
  company?: string;
  company_tax_id?: string;
  /** YYYY-MM-DD — data întocmirii */
  doc_date: string;
  commission_members: InventarAnualMember[];
  decision_number: string;
  /** YYYY-MM-DD */
  decision_date: string;
  gestiune: string;
  /** YYYY-MM-DD */
  start_date: string;
  /** YYYY-MM-DD */
  end_date: string;
  plus_results: string;
  minus_results: string;
  conclusions: string;
  causes_and_measures: string;
  depreciated_stock: string;
  decommission_proposals: string;
  storage_findings: string;
}

export type PvAnulareMotiv = "pret_gresit" | "cantitate" | "produs" | "altul";

/** Dosar art. 36 HG 479/2003 — sesizare + decizie (generator Tapselo, practică de piață). */
export interface PvAnulareBonPayload {
  company: string;
  company_tax_id?: string;
  workplace?: string;
  amef_model?: string;
  amef_series?: string;
  receipt_number: string;
  /** YYYY-MM-DD */
  receipt_date: string;
  /** HH:MM */
  receipt_time: string;
  receipt_amount?: number;
  products_wrong: string;
  motiv: PvAnulareMotiv;
  motiv_detail?: string;
  /** Opțional — practică, nu cerință legală (HG 479/2003 art. 36). */
  correct_receipt_number?: string;
  sesizare_name: string;
  sesizare_role: string;
  /** YYYY-MM-DD */
  sesizare_date: string;
  decizie_name: string;
  decizie_role: string;
  /** YYYY-MM-DD */
  decizie_date: string;
  checklist_nir_attached: boolean;
  checklist_nota_contabila: boolean;
}

/** Aviz de însoțire a mărfii (form 14-3-6A, OMFP 2634/2015). */
export interface AvizPayload {
  supplier: AvizParty;
  buyer: AvizParty;
  doc_number: string;
  /** YYYY-MM-DD */
  date: string;
  lines: AvizLine[];
  /** "Fără factură", "Pentru prelucrare la terți" or the reason no invoice was issued. */
  mention?: string;
  delegate_name?: string;
  delegate_id_series?: string;
  delegate_id_number?: string;
  delegate_id_issuer?: string;
  /** Mijlocul de transport (ex. autoutilitară) */
  vehicle?: string;
  /** Nr. mijlocului de transport */
  vehicle_number?: string;
  /** YYYY-MM-DD */
  dispatch_date?: string;
  /** HH:MM */
  dispatch_time?: string;
}

/** Declarație de conformitate voluntară pentru produse alimentare (/unelte, TAP-033). */
export interface FoodConformityPayload {
  producer_name: string;
  producer_tax_id?: string;
  producer_address?: string;
  producer_sanitary_auth?: string;
  product_name: string;
  product_code?: string;
  batch_lot?: string;
  manufacture_date?: string;
  ingredients: string;
  /** Subset of ALLERGENS_1169_ANEXA_II ids present in the product. */
  allergen_ids: string[];
  shelf_life_kind: "ddm" | "dlc";
  /** YYYY-MM-DD */
  shelf_life_date?: string;
  storage_conditions?: string;
  quantity_packaging?: string;
  reference_document: string;
  buyer_name?: string;
  place?: string;
  /** YYYY-MM-DD */
  declaration_date?: string;
  signatory_name?: string;
  signatory_role?: string;
}

export interface PayloadByKind {
  flyer: FlyerPayload;
  labels: LabelsPayload;
  nir: NirPayload;
  recipe: RecipePayload;
  cashbook: CashbookPayload;
  warehouse_card: WarehouseCardPayload;
  cash_order: CashOrderPayload;
  aviz: AvizPayload;
  food_conformity: FoodConformityPayload;
}

export type ImageStatus = "pending" | "ready" | "failed" | "skipped";

/** What public_tool_draft(p_id) returns (null for unknown or expired ids). */
export interface DraftRecord {
  kind: string;
  payload: unknown;
  expires_at: string | null;
  /** Flyer only: subject key per payload.products index (null = no picture). */
  product_keys?: (string | null)[] | null;
  images?: Record<string, { status: ImageStatus | string; url: string | null } | null> | null;
}
