import actsBundle from "../../data/legislatie/acts.json";
import findingsBundle from "../../data/legislatie/findings.json";
import graphBundle from "../../data/legislatie/graph.json";
import summaryBundle from "../../data/legislatie/summary.json";
import legea227 from "../../data/legislatie/units/legea-227-2015.json";
import legea207 from "../../data/legislatie/units/legea-207-2015.json";
import hg12016 from "../../data/legislatie/units/hg-1-2016.json";
import oug281999 from "../../data/legislatie/units/oug-28-1999.json";
import oug1202021 from "../../data/legislatie/units/oug-120-2021.json";
import opanaf146 from "../../data/legislatie/units/opanaf-146-2018.json";
import opanaf627 from "../../data/legislatie/units/opanaf-627-2018.json";
import opanaf4156 from "../../data/legislatie/units/opanaf-4156-2017.json";

export const LEGISLATIE_SLUGS = [
  "legea-227-2015",
  "legea-207-2015",
  "hg-1-2016",
  "oug-28-1999",
  "oug-120-2021",
  "opanaf-146-2018",
  "opanaf-627-2018",
  "opanaf-4156-2017",
] as const;

export type LegislatieSlug = (typeof LEGISLATIE_SLUGS)[number];

export type ActRow = (typeof actsBundle.acts)[number];
export type FindingRow = (typeof findingsBundle.findings)[number];
export type AnafFormIssue = (typeof findingsBundle.anaf_form_issues)[number];
export type GraphNode = (typeof graphBundle.nodes)[number];
export type GraphEdge = (typeof graphBundle.edges)[number];

export const summary = summaryBundle;
export const acts: ActRow[] = actsBundle.acts;
export const findings: FindingRow[] = findingsBundle.findings;
export const findingCategories = findingsBundle.categories;
export const anafFormIssues: AnafFormIssue[] = findingsBundle.anaf_form_issues;
export const graphNodes: GraphNode[] = graphBundle.nodes;
export const graphEdges: GraphEdge[] = graphBundle.edges;
export const amendmentTimeline = graphBundle.amendment_timeline;

export const DISCLAIMER_RO = summary.disclaimer;

const unitsBySlug: Record<LegislatieSlug, { units: UnitRow[] }> = {
  "legea-227-2015": legea227,
  "legea-207-2015": legea207,
  "hg-1-2016": hg12016,
  "oug-28-1999": oug281999,
  "oug-120-2021": oug1202021,
  "opanaf-146-2018": opanaf146,
  "opanaf-627-2018": opanaf627,
  "opanaf-4156-2017": opanaf4156,
};

export type UnitRow = {
  unit_id: string;
  label: string;
  order: number;
  status: "active" | "repealed";
  alineate_count: number;
  amendment_count: number;
  amendment_note_count: number;
  title_or_snippet: string;
  dom_id: string;
};

export function getAct(slug: LegislatieSlug): ActRow {
  const act = acts.find((a) => a.slug === slug);
  if (!act) throw new Error(`Unknown act slug: ${slug}`);
  return act;
}

export function getUnits(slug: LegislatieSlug): UnitRow[] {
  return unitsBySlug[slug].units;
}

export function domIdByUnitId(slug: LegislatieSlug): Map<string, string> {
  const map = new Map<string, string>();
  for (const u of getUnits(slug)) {
    map.set(u.unit_id, u.dom_id);
  }
  return map;
}

export function findingsForAct(slug: LegislatieSlug): FindingRow[] {
  return findings.filter((f) => f.source_act === slug);
}

export function headlineFindingsCount(slug: LegislatieSlug): number {
  return findingsForAct(slug).filter((f) => !f.is_historical_or_transitional).length;
}

export function actShortLabel(slug: string): string {
  const act = acts.find((a) => a.slug === slug);
  return act?.short_name ?? slug;
}

export const CATEGORY_LABELS_RO: Record<string, string> = {
  internal_ref_to_repealed_article: "Trimitere internă la articol abrogat",
  internal_ref_to_repealed_alineat: "Trimitere internă la alineat abrogat",
  internal_ref_to_missing_article: "Trimitere internă la articol inexistent",
  external_ref_to_repealed_act: "Trimitere la act extern abrogat",
  norme_ref_to_repealed_cf_article: "Norme → articol CF abrogat",
  norme_ref_to_repealed_cf_alineat: "Norme → alineat CF abrogat",
  norme_ref_to_missing_cf_article: "Norme → articol CF inexistent",
};

export function totalAmendmentNoteCount(): number {
  return acts.reduce((s, a) => s + a.amendment_note_count, 0);
}

export function realUndatedNotesForAct(act: ActRow): number {
  return Math.max(0, act.amendment_note_count - act.dated_amendment_notes_count);
}

export function totalRealUndatedNotes(): number {
  return acts.reduce((s, a) => s + realUndatedNotesForAct(a), 0);
}

export function formatRoDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}.${m}.${y}` : iso;
}

export function consolidationDateRangeLabel(): string {
  const sorted = [...acts].map((a) => a.consolidation_date).sort();
  const min = sorted[0]!;
  const max = sorted[sorted.length - 1]!;
  if (min === max) return formatRoDate(min);
  return `${formatRoDate(min)} – ${formatRoDate(max)}`;
}

export type FindingClient = {
  id: string;
  source_act: string;
  source_unit: string;
  source_unit_id: string | null;
  category: string;
  severity: string;
  is_historical_or_transitional: boolean;
  excerpt: string;
  target_unit: string | null;
};

export function findingForClient(f: FindingRow): FindingClient {
  return {
    id: f.id,
    source_act: f.source_act,
    source_unit: f.source_unit,
    source_unit_id: f.source_unit_id,
    category: f.category,
    severity: f.severity,
    is_historical_or_transitional: f.is_historical_or_transitional,
    excerpt: f.excerpt,
    target_unit: f.target_unit ?? null,
  };
}

export type UnitClient = {
  unit_id: string;
  label: string;
  order: number;
  status: UnitRow["status"];
  alineate_count: number;
  amendment_note_count: number;
  title_or_snippet: string;
  dom_id: string;
};

export function unitForClient(u: UnitRow): UnitClient {
  return {
    unit_id: u.unit_id,
    label: u.label,
    order: u.order,
    status: u.status,
    alineate_count: u.alineate_count,
    amendment_note_count: u.amendment_note_count,
    title_or_snippet: u.title_or_snippet,
    dom_id: u.dom_id,
  };
}

export const ACT_PAGE_SEO: Partial<
  Record<LegislatieSlug, { title: string; description: string }>
> = {
  "hg-1-2016": {
    title: "Norme Cod fiscal (HG 1/2016) — unități și constatări",
    description:
      "Normele metodologice HG 1/2016: unități consolidate, note de modificare și constatări automate din analiza textului oficial.",
  },
  "legea-207-2015": {
    title: "Codul de procedură fiscală — unități și constatări",
    description:
      "Legea nr. 207/2015 (Codul de procedură fiscală): unități, note de modificare și constatări automate la data consolidării.",
  },
  "oug-28-1999": {
    title: "OUG nr. 28/1999 (case de marcat) — unități și constatări",
    description:
      "OUG nr. 28/1999 privind casele de marcat: unități, note de modificare și constatări automate din textul consolidat.",
  },
};

export { trimGraphForClient } from "./graph-trim.ts";

export const CLUSTER_ACT_IDS = new Set(
  graphNodes.filter((n) => n.kind === "cluster_act").map((n) => n.id),
);