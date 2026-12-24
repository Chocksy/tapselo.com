import type { GraphEdge, GraphNode } from "./data.ts";

export const CLUSTER_ACT_SLUGS = new Set([
  "legea-227-2015",
  "legea-207-2015",
  "hg-1-2016",
  "oug-28-1999",
  "oug-120-2021",
  "opanaf-146-2018",
  "opanaf-627-2018",
  "opanaf-4156-2017",
]);

export type GraphViewMode = "broken" | "cluster-all" | "cluster-repealed";

function nodeKind(id: string, nodes: GraphNode[]): string | undefined {
  return nodes.find((n) => n.id === id)?.kind;
}

export function visibleGraph(
  mode: GraphViewMode,
  nodes: GraphNode[],
  edges: GraphEdge[],
): { nodeIds: Set<string>; edges: GraphEdge[] } {
  if (mode === "broken") {
    const visEdges = edges.filter((e) => e.broken_non_historical_count > 0);
    const nodeIds = new Set<string>(CLUSTER_ACT_SLUGS);
    for (const e of visEdges) {
      nodeIds.add(e.source);
      nodeIds.add(e.target);
    }
    return { nodeIds, edges: visEdges };
  }

  if (mode === "cluster-all") {
    const visEdges = edges.filter((e) => CLUSTER_ACT_SLUGS.has(e.source) && CLUSTER_ACT_SLUGS.has(e.target));
    return { nodeIds: new Set(CLUSTER_ACT_SLUGS), edges: visEdges };
  }

  const visEdges = edges.filter((e) => {
    if (!CLUSTER_ACT_SLUGS.has(e.source)) return false;
    const kind = nodeKind(e.target, nodes);
    return CLUSTER_ACT_SLUGS.has(e.target) || kind === "external_repealed_act";
  });
  const nodeIds = new Set<string>(CLUSTER_ACT_SLUGS);
  for (const e of visEdges) {
    nodeIds.add(e.target);
  }
  return { nodeIds, edges: visEdges };
}

export function trimGraphForClient(nodes: GraphNode[], edges: GraphEdge[]): {
  nodes: GraphNode[];
  edges: GraphEdge[];
} {
  const nodeIds = new Set<string>();
  const edgeByKey = new Map<string, GraphEdge>();
  const modes: GraphViewMode[] = ["broken", "cluster-all", "cluster-repealed"];
  for (const mode of modes) {
    const { nodeIds: ids, edges: es } = visibleGraph(mode, nodes, edges);
    for (const id of ids) nodeIds.add(id);
    for (const e of es) edgeByKey.set(`${e.source}\0${e.target}`, e);
  }
  return {
    nodes: nodes.filter((n) => nodeIds.has(n.id)),
    edges: [...edgeByKey.values()],
  };
}