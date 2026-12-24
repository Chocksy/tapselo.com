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
  const units = JSON.parse(raw) as UnitRow[];
  const tbody = root.querySelector<HTMLTableSectionElement>("[data-leg-units-body]");
  const search = root.querySelector<HTMLInputElement>("[data-leg-units-search]");
  const status = root.querySelector<HTMLSelectElement>("[data-leg-units-status]");
  const sort = root.querySelector<HTMLSelectElement>("[data-leg-units-sort]");
  const more = root.querySelector<HTMLButtonElement>("[data-leg-units-more]");
  const meta = root.querySelector<HTMLElement>("[data-leg-units-meta]");
  if (!tbody || !more) return;

  let limit = PAGE;
  let filtered: UnitRow[] = [...units];

  function applyFilters() {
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
    limit = PAGE;
    render();
  }

  function render() {
    const slice = filtered.slice(0, limit);
    tbody.innerHTML = slice
      .map(
        (u) => `<tr id="${u.dom_id}">
          <td>${u.order}</td>
          <td><strong>${u.label}</strong><div class="text-text-muted text-xs mt-0.5">${u.unit_id}</div></td>
          <td class="${u.status === "repealed" ? "legislatie-status--repealed" : ""}">${u.status === "repealed" ? "Abrogat" : "Activ"}</td>
          <td>${u.alineate_count}</td>
          <td data-amendment-note-count="${u.amendment_note_count}">${u.amendment_note_count}</td>
          <td>${u.title_or_snippet.length > 120 ? `${u.title_or_snippet.slice(0, 117)}…` : u.title_or_snippet}</td>
        </tr>`,
      )
      .join("");

    if (meta) {
      meta.textContent = `Afișate ${slice.length} din ${filtered.length} unități`;
    }
    more.hidden = limit >= filtered.length;
  }

  search?.addEventListener("input", applyFilters);
  status?.addEventListener("change", applyFilters);
  sort?.addEventListener("change", applyFilters);
  more.addEventListener("click", () => {
    limit += PAGE;
    render();
  });

  applyFilters();

  if (location.hash) {
    const id = location.hash.slice(1);
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      el?.scrollIntoView({ block: "center" });
    });
  }
}

document.querySelectorAll<HTMLElement>("[data-legislatie-units]").forEach(bindTable);