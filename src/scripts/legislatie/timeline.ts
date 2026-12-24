type TimelinePayload = {
  total_by_year: Record<string, number>;
  undated_notes_total: number;
  by_act: Record<string, { by_year: Record<string, number>; undated_notes: number }>;
  actLabels: Record<string, string>;
};

function yearsFrom(data: Record<string, number>): number[] {
  return Object.keys(data)
    .map(Number)
    .filter((y) => !Number.isNaN(y))
    .sort((a, b) => a - b);
}

function seriesFor(payload: TimelinePayload, act: string): Record<string, number> {
  if (act === "all") return payload.total_by_year;
  return payload.by_act[act]?.by_year ?? {};
}

function bindTimeline(root: HTMLElement, payload: TimelinePayload) {
  const svg = root.querySelector<SVGSVGElement>("[data-leg-timeline-svg]");
  const select = root.querySelector<HTMLSelectElement>("[data-leg-timeline-act]");
  const undatedEl = root.querySelector<HTMLElement>("[data-leg-timeline-undated]");
  if (!svg || !select || !undatedEl) return;

  const width = 720;
  const height = 220;
  const pad = { l: 40, r: 12, t: 12, b: 36 };

  function draw() {
    const act = select.value;
    const series = seriesFor(payload, act);
    const years = yearsFrom(series);
    const undated =
      act === "all" ? payload.undated_notes_total : (payload.by_act[act]?.undated_notes ?? 0);
    undatedEl.textContent = `${undated.toLocaleString("ro-RO")} note fără an explicit (în afara graficului anual)`;

    if (years.length === 0) {
      svg.innerHTML = `<text x="${width / 2}" y="${height / 2}" text-anchor="middle" font-size="14" fill="currentColor">Nu există note datate pentru filtrul selectat.</text>`;
      return;
    }

    const maxVal = Math.max(...years.map((y) => series[String(y)] ?? 0), 1);
    const innerW = width - pad.l - pad.r;
    const innerH = height - pad.t - pad.b;
    const barW = innerW / years.length - 4;

    const parts: string[] = [];
    years.forEach((y, i) => {
      const v = series[String(y)] ?? 0;
      const h = (v / maxVal) * innerH;
      const x = pad.l + i * (innerW / years.length) + 2;
      const y0 = pad.t + innerH - h;
      parts.push(`<rect x="${x}" y="${y0}" width="${barW}" height="${h}" rx="2" fill="var(--color-accent)" opacity="0.85"><title>${y}: ${v}</title></rect>`);
      if (years.length <= 16 || i % 2 === 0) {
        parts.push(
          `<text x="${x + barW / 2}" y="${height - 8}" text-anchor="middle" font-size="10" fill="currentColor">${y}</text>`,
        );
      }
    });

    parts.push(
      `<polyline fill="none" stroke="var(--color-accent)" stroke-width="2" opacity="0.5" points="${years
        .map((y, i) => {
          const v = series[String(y)] ?? 0;
          const h = (v / maxVal) * innerH;
          const x = pad.l + i * (innerW / years.length) + 2 + barW / 2;
          const y0 = pad.t + innerH - h;
          return `${x},${y0}`;
        })
        .join(" ")}" />`,
    );

    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.innerHTML = parts.join("");
  }

  select.addEventListener("change", draw);
  draw();
}

document.querySelectorAll<HTMLElement>("[data-legislatie-timeline]").forEach((root) => {
  const raw = root.dataset.timelinePayload;
  if (!raw) return;
  try {
    bindTimeline(root, JSON.parse(raw) as TimelinePayload);
  } catch {
    /* ignore */
  }
});