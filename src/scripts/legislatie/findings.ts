type Finding = {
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

type Payload = {
  findings: Finding[];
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

  if (!tabFindings || !tabAnaf || !panelFindings || !panelAnaf || !list || !countEl) return;

  countEl.setAttribute("aria-live", "polite");

  function setTab(which: "findings" | "anaf") {
    tabFindings.setAttribute("aria-selected", String(which === "findings"));
    tabAnaf.setAttribute("aria-selected", String(which === "anaf"));
    panelFindings.hidden = which !== "findings";
    panelAnaf.hidden = which !== "anaf";
  }

  tabFindings.addEventListener("click", () => setTab("findings"));
  tabAnaf.addEventListener("click", () => setTab("anaf"));

  function unitLine(f: Finding): HTMLElement {
    const line = document.createElement("p");
    line.className = "mt-1 text-text-muted";
    line.append(document.createTextNode(`${payload.actLabels[f.source_act] ?? f.source_act} · `));

    if (!f.source_unit_id) {
      line.append(document.createTextNode(f.source_unit));
    } else {
      const dom = payload.domByActUnit[f.source_act]?.[f.source_unit_id];
      const base = payload.slugToPath[f.source_act];
      if (dom && base) {
        const a = document.createElement("a");
        a.href = `${base}#${dom}`;
        a.className = "text-accent hover:text-accent-hover";
        a.textContent = f.source_unit;
        line.append(a);
      } else {
        line.append(document.createTextNode(f.source_unit));
      }
    }

    if (f.target_unit) {
      line.append(document.createTextNode(" · Trimitere vizată: "));
      const target = document.createElement("span");
      target.className = "font-semibold text-primary";
      target.textContent = f.target_unit;
      line.append(target);
    }
    return line;
  }

  function buildCard(f: Finding): HTMLElement {
    const article = document.createElement("article");
    article.className = `legislatie-finding${f.severity === "warning" ? " legislatie-finding--warning" : ""}`;

    const cat = document.createElement("p");
    cat.className = "font-semibold text-primary";
    cat.append(document.createTextNode(payload.categoryLabels[f.category] ?? f.category));
    if (f.is_historical_or_transitional) {
      cat.append(document.createTextNode(" · "));
      const hist = document.createElement("span");
      hist.className = "text-text-muted";
      hist.textContent = "istoric/tranzitoriu";
      cat.append(hist);
    }
    article.append(cat, unitLine(f));

    const ex = document.createElement("p");
    ex.className = "mt-2 leading-relaxed";
    ex.textContent = f.excerpt;
    article.append(ex);

    return article;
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
        const hay = `${f.excerpt} ${f.source_unit} ${f.category} ${f.target_unit ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    countEl.textContent = `${filtered.length} constatări afișate`;
    list.replaceChildren(...filtered.map(buildCard));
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