type Finding = {
  id: string;
  source_act: string;
  source_unit: string;
  source_unit_id: string | null;
  category: string;
  severity: string;
  is_historical_or_transitional: boolean;
  excerpt: string;
  target_unit?: string;
};

type AnafIssue = {
  id: string;
  form: string;
  url: string;
  kind: string;
  field: string;
  stated_date: string;
  filename: string;
  filename_date: string;
};

type Payload = {
  findings: Finding[];
  anaf: AnafIssue[];
  actLabels: Record<string, string>;
  categoryLabels: Record<string, string>;
  slugToPath: Record<string, string>;
  domByActUnit: Record<string, Record<string, string>>;
};

function bindFindings(root: HTMLElement, payload: Payload) {
  const tabFindings = root.querySelector<HTMLButtonElement>('[data-leg-tab="findings"]');
  const tabAnaf = root.querySelector<HTMLButtonElement>('[data-leg-tab="anaf"]');
  const panelFindings = root.querySelector<HTMLElement>('[data-leg-panel="findings"]');
  const panelAnaf = root.querySelector<HTMLElement>('[data-leg-panel="anaf"]');
  const actSel = root.querySelector<HTMLSelectElement>("[data-leg-find-act]");
  const catSel = root.querySelector<HTMLSelectElement>("[data-leg-find-cat]");
  const search = root.querySelector<HTMLInputElement>("[data-leg-find-search]");
  const histToggle = root.querySelector<HTMLInputElement>("[data-leg-find-historical]");
  const list = root.querySelector<HTMLElement>("[data-leg-findings-list]");
  const countEl = root.querySelector<HTMLElement>("[data-leg-findings-count]");

  if (!tabFindings || !tabAnaf || !panelFindings || !panelAnaf || !list) return;

  function setTab(which: "findings" | "anaf") {
    tabFindings.setAttribute("aria-selected", String(which === "findings"));
    tabAnaf.setAttribute("aria-selected", String(which === "anaf"));
    panelFindings.hidden = which !== "findings";
    panelAnaf.hidden = which !== "anaf";
  }

  tabFindings.addEventListener("click", () => setTab("findings"));
  tabAnaf.addEventListener("click", () => setTab("anaf"));

  function unitLink(f: Finding): string {
    if (!f.source_unit_id) return f.source_unit;
    const dom = payload.domByActUnit[f.source_act]?.[f.source_unit_id];
    const base = payload.slugToPath[f.source_act];
    if (!dom || !base) return f.source_unit;
    return `<a href="${base}#${dom}" class="text-accent hover:text-accent-hover">${f.source_unit}</a>`;
  }

  function renderFindings() {
    const act = actSel?.value ?? "all";
    const cat = catSel?.value ?? "all";
    const q = (search?.value ?? "").trim().toLowerCase();
    const includeHist = histToggle?.checked ?? false;

    const filtered = payload.findings.filter((f) => {
      if (!includeHist && f.is_historical_or_transitional) return false;
      if (act !== "all" && f.source_act !== act) return false;
      if (cat !== "all" && f.category !== cat) return false;
      if (q) {
        const hay = `${f.excerpt} ${f.source_unit} ${f.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (countEl) {
      countEl.textContent = `${filtered.length} constatări afișate`;
    }

    list.innerHTML = filtered
      .map((f) => {
        const catLabel = payload.categoryLabels[f.category] ?? f.category;
        const hist = f.is_historical_or_transitional
          ? '<span class="text-text-muted"> · istoric/tranzitoriu</span>'
          : "";
        return `<article class="legislatie-finding${f.severity === "warning" ? " legislatie-finding--warning" : ""}">
          <p class="font-semibold text-primary">${catLabel}${hist}</p>
          <p class="mt-1 text-text-muted">${payload.actLabels[f.source_act] ?? f.source_act} · ${unitLink(f)}</p>
          <p class="mt-2 leading-relaxed">${f.excerpt}</p>
        </article>`;
      })
      .join("");
  }

  actSel?.addEventListener("change", renderFindings);
  catSel?.addEventListener("change", renderFindings);
  search?.addEventListener("input", renderFindings);
  histToggle?.addEventListener("change", renderFindings);

  renderFindings();
  setTab("findings");
}

document.querySelectorAll<HTMLElement>("[data-legislatie-findings]").forEach((root) => {
  const raw = root.dataset.findingsPayload;
  if (!raw) return;
  try {
    bindFindings(root, JSON.parse(raw) as Payload);
  } catch {
    /* ignore */
  }
});