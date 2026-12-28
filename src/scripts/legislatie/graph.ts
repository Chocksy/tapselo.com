import { visibleGraph, type GraphViewMode } from "../../lib/legislatie/graph-trim.ts";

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

const KIND_RO: Record<string, string> = {
  cluster_act: "Act din pachet",
  external_repealed_act: "Act extern abrogat",
  external_act: "Act extern",
};

function shorten(label: string, max = 28): string {
  const t = label.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

function labelFor(id: string, nodes: GraphNode[]): string {
  return nodes.find((n) => n.id === id)?.label ?? id;
}

function kindLabel(kind: string): string {
  return KIND_RO[kind] ?? kind;
}

function edgeKey(e: GraphEdge): string {
  return `${e.source}\0${e.target}`;
}

function layoutNodes(nodeIds: Set<string>, nodes: GraphNode[], w: number, h: number) {
  const list = [...nodeIds].map((id) => nodes.find((n) => n.id === id)).filter(Boolean) as GraphNode[];
  const cluster = list.filter((n) => n.kind === "cluster_act");
  const outer = list.filter((n) => n.kind !== "cluster_act");
  const cx = w / 2;
  const cy = h / 2;
  const rCluster = Math.min(w, h) * 0.26;
  const rOuter = Math.min(w, h) * 0.4;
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

function appendDl(root: HTMLElement, rows: [string, string][]) {
  const dl = document.createElement("dl");
  for (const [dt, dd] of rows) {
    const dEl = document.createElement("dt");
    dEl.textContent = dt;
    const vEl = document.createElement("dd");
    vEl.textContent = dd;
    dl.append(dEl, vEl);
  }
  root.append(dl);
}

function renderDetail(root: HTMLElement, edge: GraphEdge | null, node: GraphNode | null, nodes: GraphNode[]) {
  root.replaceChildren();
  if (edge) {
    const title = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = "Legătură: ";
    title.append(strong, document.createTextNode(`${labelFor(edge.source, nodes)} → ${labelFor(edge.target, nodes)}`));
    root.append(title);
    appendDl(root, [
      ["Trimiteri totale", String(edge.reference_count)],
      ["Explicite", String(edge.explicit_reference_count)],
      ["Prin denumire", String(edge.name_reference_count)],
      ["Problematice", String(edge.broken_reference_count)],
      ["Problematic (non-istoric)", String(edge.broken_non_historical_count)],
    ]);
    return;
  }
  if (node) {
    const title = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = node.label;
    title.append(strong);
    root.append(title);
    const rows: [string, string][] = [["Tip", kindLabel(node.kind)]];
    if (node.kind === "cluster_act") {
      rows.push(["Unități", `${node.units_total ?? "—"} (${node.units_repealed ?? 0} abrogate)`]);
    }
    appendDl(root, rows);
    return;
  }
  root.textContent = "Selectați un act sau o legătură din graf sau din tabelul de mai jos.";
}

function edgePath(
  e: GraphEdge,
  pos: Map<string, { x: number; y: number }>,
): string | null {
  const s = pos.get(e.source);
  const t = pos.get(e.target);
  if (!s || !t) return null;

  if (e.source === e.target) {
    const loopR = 20;
    const cx = s.x;
    const cy = s.y - 36;
    return `M ${cx - loopR} ${cy} A ${loopR} ${loopR} 0 1 1 ${cx + loopR} ${cy} A ${loopR} ${loopR} 0 1 1 ${cx - loopR} ${cy}`;
  }

  const mx = (s.x + t.x) / 2;
  const my = (s.y + t.y) / 2;
  return `M ${s.x} ${s.y} Q ${mx} ${my - 24} ${t.x} ${t.y}`;
}

function bindGraph(root: HTMLElement, payload: GraphPayload) {
  const svg = root.querySelector<SVGSVGElement>(".legislatie-graph-svg");
  const detail = root.querySelector<HTMLElement>("[data-leg-graph-detail]");
  const edgeBody = root.querySelector<HTMLTableSectionElement>("[data-leg-graph-edges-body]");
  const chips = root.querySelectorAll<HTMLButtonElement>("[data-leg-graph-mode]");
  if (!svg || !detail) return;

  let mode: GraphViewMode = "broken";
  let selected: { edge?: GraphEdge; node?: GraphNode } = {};

  const width = 720;
  const height = 460;

  function syncSelection(): void {
    const selEdge = selected.edge ? edgeKey(selected.edge) : null;
    const selNode = selected.node?.id ?? null;

    for (const line of svg.querySelectorAll<SVGPathElement>(".legislatie-graph-edge")) {
      const key = line.getAttribute("data-leg-edge");
      line.classList.toggle("is-selected", key === selEdge);
    }
    for (const g of svg.querySelectorAll<SVGGElement>(".legislatie-graph-node")) {
      const id = g.getAttribute("data-leg-node");
      g.classList.toggle("is-selected", id === selNode);
    }
    if (edgeBody) {
      for (const tr of edgeBody.querySelectorAll("tr")) {
        const key = tr.getAttribute("data-leg-edge");
        tr.classList.toggle("is-selected", key === selEdge);
      }
    }
  }

  function selectEdge(e: GraphEdge, focusTarget?: HTMLElement) {
    selected = { edge: e };
    renderDetail(detail, e, null, payload.nodes);
    syncSelection();
    focusTarget?.focus();
  }

  function selectNode(n: GraphNode, focusTarget?: HTMLElement) {
    selected = { node: n };
    renderDetail(detail, null, n, payload.nodes);
    syncSelection();
    focusTarget?.focus();
  }

  function renderEdgeTable(edges: GraphEdge[]) {
    if (!edgeBody) return;
    edgeBody.replaceChildren();
    const sorted = [...edges].sort((a, b) =>
      labelFor(a.source, payload.nodes).localeCompare(labelFor(b.source, payload.nodes)),
    );
    for (const e of sorted) {
      const tr = document.createElement("tr");
      const key = edgeKey(e);
      tr.setAttribute("data-leg-edge", key);
      tr.tabIndex = 0;
      if (selected.edge && edgeKey(selected.edge) === key) tr.classList.add("is-selected");

      const cells = [
        labelFor(e.source, payload.nodes),
        labelFor(e.target, payload.nodes),
        String(e.reference_count),
        String(e.broken_non_historical_count),
      ];
      for (const text of cells) {
        const td = document.createElement("td");
        td.textContent = text;
        tr.append(td);
      }

      tr.addEventListener("click", () => selectEdge(e, tr));
      tr.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          selectEdge(e, tr);
        }
      });
      edgeBody.append(tr);
    }
  }

  function draw() {
    const { nodeIds, edges } = visibleGraph(mode, payload.nodes, payload.edges);
    const { pos, list } = layoutNodes(nodeIds, payload.nodes, width, height);

    svg.replaceChildren();
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    const gEdges = document.createElementNS("http://www.w3.org/2000/svg", "g");
    for (const e of edges) {
      const d = edgePath(e, pos);
      if (!d) continue;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
      line.setAttribute("d", d);
      const key = edgeKey(e);
      line.setAttribute("data-leg-edge", key);
      const broken = e.broken_non_historical_count > 0;
      line.setAttribute(
        "class",
        [
          "legislatie-graph-edge",
          broken ? "is-broken" : "",
          selected.edge && edgeKey(selected.edge) === key ? "is-selected" : "",
        ]
          .filter(Boolean)
          .join(" "),
      );
      line.addEventListener("click", () => selectEdge(e));
      gEdges.append(line);
    }
    svg.append(gEdges);

    const gNodes = document.createElementNS("http://www.w3.org/2000/svg", "g");
    for (const n of list) {
      const p = pos.get(n.id);
      if (!p) continue;
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("data-leg-node", n.id);
      g.setAttribute(
        "class",
        [
          "legislatie-graph-node",
          n.kind !== "cluster_act" ? "is-external" : "",
          n.kind === "external_repealed_act" ? "is-repealed" : "",
          selected.node?.id === n.id ? "is-selected" : "",
        ]
          .filter(Boolean)
          .join(" "),
      );
      g.setAttribute("transform", `translate(${p.x}, ${p.y})`);
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", n.label);

      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("r", n.kind === "cluster_act" ? "20" : "12");
      g.append(circle);

      const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("y", n.kind === "cluster_act" ? 40 : 32);
      text.setAttribute("font-size", "9");
      text.setAttribute("fill", "currentColor");
      text.setAttribute("pointer-events", "none");
      text.textContent = shorten(n.label, n.kind === "cluster_act" ? 22 : 18);
      g.append(text);

      g.addEventListener("click", () => selectNode(n, g));
      g.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          selectNode(n, g);
        }
      });
      gNodes.append(g);
    }
    svg.append(gNodes);

    renderEdgeTable(edges);
  }

  chips.forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.legGraphMode as GraphViewMode;
      chips.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      selected = {};
      renderDetail(detail, null, null, payload.nodes);
      draw();
    });
  });

  renderDetail(detail, null, null, payload.nodes);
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