type GraphNode = {
  id: string;
  label: string;
  kind: string;
  units_total?: number;
  units_repealed?: number;
};

type GraphEdge = {
  source: string;
  target: string;
  reference_count: number;
  explicit_reference_count: number;
  name_reference_count: number;
  broken_reference_count: number;
  broken_non_historical_count: number;
};

type GraphPayload = {
  nodes: GraphNode[];
  edges: GraphEdge[];
};

type Mode = "broken" | "cluster-all" | "cluster-repealed";

const CLUSTER = new Set([
  "legea-227-2015",
  "legea-207-2015",
  "hg-1-2016",
  "oug-28-1999",
  "oug-120-2021",
  "opanaf-146-2018",
  "opanaf-627-2018",
  "opanaf-4156-2017",
]);

function nodeKind(id: string, nodes: GraphNode[]): string | undefined {
  return nodes.find((n) => n.id === id)?.kind;
}

function visibleGraph(mode: Mode, payload: GraphPayload): { nodeIds: Set<string>; edges: GraphEdge[] } {
  const nodeById = new Map(payload.nodes.map((n) => [n.id, n]));
  let edges: GraphEdge[] = [];

  if (mode === "broken") {
    edges = payload.edges.filter((e) => e.broken_reference_count > 0);
    const nodeIds = new Set<string>();
    for (const id of CLUSTER) nodeIds.add(id);
    for (const e of edges) {
      nodeIds.add(e.source);
      nodeIds.add(e.target);
    }
    return { nodeIds, edges };
  }

  if (mode === "cluster-all") {
    edges = payload.edges.filter((e) => CLUSTER.has(e.source) && CLUSTER.has(e.target));
    return { nodeIds: new Set(CLUSTER), edges };
  }

  edges = payload.edges.filter((e) => {
    if (!CLUSTER.has(e.source)) return false;
    const kind = nodeKind(e.target, payload.nodes);
    return CLUSTER.has(e.target) || kind === "external_repealed_act";
  });
  const nodeIds = new Set<string>(CLUSTER);
  for (const e of edges) {
    nodeIds.add(e.target);
  }
  return { nodeIds, edges };
}

function layoutNodes(nodeIds: Set<string>, nodes: GraphNode[], w: number, h: number) {
  const list = [...nodeIds].map((id) => nodes.find((n) => n.id === id)).filter(Boolean) as GraphNode[];
  const cluster = list.filter((n) => n.kind === "cluster_act");
  const outer = list.filter((n) => n.kind !== "cluster_act");
  const cx = w / 2;
  const cy = h / 2;
  const rCluster = Math.min(w, h) * 0.28;
  const rOuter = Math.min(w, h) * 0.42;
  const pos = new Map<string, { x: number; y: number }>();

  cluster.forEach((n, i) => {
    const a = (i / cluster.length) * Math.PI * 2 - Math.PI / 2;
    pos.set(n.id, { x: cx + rCluster * Math.cos(a), y: cy + rCluster * Math.sin(a) });
  });
  outer.forEach((n, i) => {
    const a = (i / Math.max(outer.length, 1)) * Math.PI * 2;
    pos.set(n.id, { x: cx + rOuter * Math.cos(a), y: cy + rOuter * Math.sin(a) });
  });
  return { pos, list };
}

function shorten(label: string, max = 28): string {
  const t = label.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

function renderDetail(root: HTMLElement, edge: GraphEdge | null, node: GraphNode | null) {
  if (edge) {
    root.innerHTML = `
      <p><strong>Legătură:</strong> ${edge.source} → ${edge.target}</p>
      <dl>
        <dt>Trimiteri totale</dt><dd>${edge.reference_count}</dd>
        <dt>Explicite</dt><dd>${edge.explicit_reference_count}</dd>
        <dt>Prin denumire</dt><dd>${edge.name_reference_count}</dd>
        <dt>Problematic</dt><dd>${edge.broken_reference_count}</dd>
        <dt>Problematic (non-istoric)</dt><dd>${edge.broken_non_historical_count}</dd>
      </dl>`;
    return;
  }
  if (node) {
    const extra =
      node.kind === "cluster_act"
        ? `<dt>Unități</dt><dd>${node.units_total ?? "—"} (${node.units_repealed ?? 0} abrogate)</dd>`
        : "";
    root.innerHTML = `<p><strong>${node.label}</strong></p><dl><dt>Tip</dt><dd>${node.kind}</dd>${extra}</dl>`;
    return;
  }
  root.textContent = "Selectați un act sau o legătură din graf.";
}

function bindGraph(root: HTMLElement, payload: GraphPayload) {
  const svg = root.querySelector<SVGSVGElement>(".legislatie-graph-svg");
  const detail = root.querySelector<HTMLElement>("[data-leg-graph-detail]");
  const chips = root.querySelectorAll<HTMLButtonElement>("[data-leg-graph-mode]");
  if (!svg || !detail) return;

  let mode: Mode = "broken";
  let selected: { edge?: GraphEdge; node?: GraphNode } = {};

  const width = 720;
  const height = 420;

  function draw() {
    const { nodeIds, edges } = visibleGraph(mode, payload);
    const { pos, list } = layoutNodes(nodeIds, payload.nodes, width, height);

    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.innerHTML = "";

    const gEdges = document.createElementNS("http://www.w3.org/2000/svg", "g");
    for (const e of edges) {
      const s = pos.get(e.source);
      const t = pos.get(e.target);
      if (!s || !t) continue;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const mx = (s.x + t.x) / 2;
      const my = (s.y + t.y) / 2;
      const d = `M ${s.x} ${s.y} Q ${mx} ${my - 20} ${t.x} ${t.y}`;
      line.setAttribute("d", d);
      line.setAttribute("class", `legislatie-graph-edge${e.broken_reference_count > 0 ? " is-broken" : ""}`);
      line.addEventListener("click", () => {
        selected = { edge: e };
        renderDetail(detail, e, null);
        draw();
      });
      if (selected.edge === e) line.setAttribute("stroke-width", "4");
      gEdges.appendChild(line);
    }
    svg.appendChild(gEdges);

    const gNodes = document.createElementNS("http://www.w3.org/2000/svg", "g");
    for (const n of list) {
      const p = pos.get(n.id);
      if (!p) continue;
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("class", [
        "legislatie-graph-node",
        n.kind !== "cluster_act" ? "is-external" : "",
        n.kind === "external_repealed_act" ? "is-repealed" : "",
        selected.node?.id === n.id ? "is-selected" : "",
      ]
        .filter(Boolean)
        .join(" "));
      g.setAttribute("transform", `translate(${p.x}, ${p.y})`);

      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("r", n.kind === "cluster_act" ? "22" : "14");
      g.appendChild(circle);

      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("y", n.kind === "cluster_act" ? 36 : 28);
      text.setAttribute("font-size", "10");
      text.setAttribute("fill", "currentColor");
      text.textContent = shorten(n.label, n.kind === "cluster_act" ? 24 : 20);
      g.appendChild(text);

      g.addEventListener("click", () => {
        selected = { node: n };
        renderDetail(detail, null, n);
        draw();
      });
      gNodes.appendChild(g);
    }
    svg.appendChild(gNodes);
  }

  chips.forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.legGraphMode as Mode;
      chips.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      selected = {};
      renderDetail(detail, null, null);
      draw();
    });
  });

  renderDetail(detail, null, null);
  draw();
}

document.querySelectorAll<HTMLElement>("[data-legislatie-graph]").forEach((root) => {
  const raw = root.dataset.graphPayload;
  if (!raw) return;
  try {
    const payload = JSON.parse(raw) as GraphPayload;
    bindGraph(root, payload);
  } catch {
    /* ignore */
  }
});