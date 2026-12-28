type UnitRow = {
  unit_id: string;
  label: string;
  order: number;
  status: string;
  alineate_count: number;
  amendment_note_count: number;
  title_or_snippet: string;
  dom_id: string;
};

const PAGE = 50;

function bindTable(root: HTMLElement) {
  const raw = root.dataset.units;
  if (!raw) return;
  let units: UnitRow[];
  try {
    units = JSON.parse(raw) as UnitRow[];
  } catch {
    return;
  }
  const tbody = root.querySelector<HTMLTableSectionElement>("[data-leg-units-body]");
  const search = root.querySelector<HTMLInputElement>("[data-leg-units-search]");
  const status = root.querySelector<HTMLSelectElement>("[data-leg-units-status]");
  const sort = root.querySelector<HTMLSelectElement>("[data-leg-units-sort]");
  const more = root.querySelector<HTMLButtonElement>("[data-leg-units-more]");
  const meta = root.querySelector<HTMLElement>("[data-leg-units-meta]");
  if (!tbody || !more) return;

  const byDomId = new Map(units.map((u) => [u.dom_id, u]));

  let limit = PAGE;
  let filtered: UnitRow[] = [...units];
  let highlightId: string | null = null;

  function snippetText(text: string): string {
    return text.length > 120 ? `${text.slice(0, 117)}…` : text;
  }

  function buildRow(u: UnitRow): HTMLTableRowElement {
    const tr = document.createElement("tr");
    tr.id = u.dom_id;
    if (highlightId === u.dom_id) tr.classList.add("legislatie-row-target");

    const tdOrder = document.createElement("td");
    tdOrder.textContent = String(u.order);
    tr.appendChild(tdOrder);

    const tdUnit = document.createElement("td");
    const strong = document.createElement("strong");
    strong.textContent = u.label;
    const sub = document.createElement("div");
    sub.className = "text-text-muted text-xs mt-0.5";
    sub.textContent = u.unit_id;
    tdUnit.append(strong, sub);
    tr.appendChild(tdUnit);

    const tdStatus = document.createElement("td");
    if (u.status === "repealed") tdStatus.className = "legislatie-status--repealed";
    tdStatus.textContent = u.status === "repealed" ? "Abrogat" : "Activ";
    tr.appendChild(tdStatus);

    const tdAli = document.createElement("td");
    tdAli.textContent = String(u.alineate_count);
    tr.appendChild(tdAli);

    const tdNotes = document.createElement("td");
    tdNotes.dataset.amendmentNoteCount = String(u.amendment_note_count);
    tdNotes.textContent = String(u.amendment_note_count);
    tr.appendChild(tdNotes);

    const tdFrag = document.createElement("td");
    tdFrag.textContent = snippetText(u.title_or_snippet);
    tr.appendChild(tdFrag);

    return tr;
  }

  function recomputeFiltered(): void {
    const q = (search?.value ?? "").trim().toLowerCase();
    const st = status?.value ?? "all";
    filtered = units.filter((u) => {
      if (st === "active" && u.status !== "active") return false;
      if (st === "repealed" && u.status !== "repealed") return false;
      if (q) {
        const hay = `${u.label} ${u.unit_id} ${u.title_or_snippet}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const mode = sort?.value ?? "order";
    filtered.sort((a, b) => {
      if (mode === "amendments") return b.amendment_note_count - a.amendment_note_count || a.order - b.order;
      if (mode === "alineate") return b.alineate_count - a.alineate_count || a.order - b.order;
      return a.order - b.order;
    });
  }

  function render(): void {
    const slice = filtered.slice(0, limit);
    tbody.replaceChildren(...slice.map(buildRow));
    if (meta) {
      meta.textContent = `Afișate ${slice.length} din ${filtered.length} unități`;
    }
    more.hidden = limit >= filtered.length;
  }

  function applyFilters(resetLimit = true): void {
    recomputeFiltered();
    if (resetLimit) limit = PAGE;
    render();
  }

  function ensureRowVisible(domId: string): boolean {
    const unit = byDomId.get(domId);
    if (!unit) return false;

    if (search) search.value = "";
    if (status) status.value = "all";
    if (sort) sort.value = "order";

    recomputeFiltered();
    const idx = filtered.findIndex((u) => u.dom_id === domId);
    if (idx < 0) return false;

    const need = idx + 1;
    if (need > limit) {
      limit = Math.min(filtered.length, Math.ceil(need / PAGE) * PAGE);
    }
    highlightId = domId;
    render();
    return true;
  }

  function revealHash(domId: string): void {
    if (!domId || !ensureRowVisible(domId)) return;
    requestAnimationFrame(() => {
      const el = document.getElementById(domId);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  }

  function onHashNavigation(): void {
    const id = location.hash.slice(1);
    if (id.startsWith("id_")) revealHash(id);
  }

  search?.addEventListener("input", () => applyFilters(true));
  status?.addEventListener("change", () => applyFilters(true));
  sort?.addEventListener("change", () => applyFilters(true));
  more.addEventListener("click", () => {
    limit += PAGE;
    render();
  });

  const onHashLinkClick = (ev: Event) => {
    if (ev instanceof MouseEvent) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
    }
    const anchor = (ev.target as Element).closest('a[href^="#id_"]');
    if (!anchor) return;
    const href = anchor.getAttribute("href");
    if (!href?.startsWith("#id_")) return;
    const id = href.slice(1);
    if (!byDomId.has(id)) return;
    ev.preventDefault();
    if (location.hash !== href) {
      history.pushState(null, "", href);
    }
    revealHash(id);
  };
  document.addEventListener("click", onHashLinkClick);

  window.addEventListener("hashchange", onHashNavigation);

  applyFilters(true);
  onHashNavigation();
}

document.querySelectorAll<HTMLElement>("[data-legislatie-units]").forEach(bindTable);