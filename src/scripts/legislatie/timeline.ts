type TimelinePayload = {
  total_by_year: Record<string, number>;
  undated_notes_total: number;
  undated_by_act: Record<string, number>;
  by_act_years: Record<string, Record<string, number>>;
  actLabels: Record<string, string>;
};

const NS = "http://www.w3.org/2000/svg";

function yearsFrom(data: Record<string, number>): number[] {
  return Object.keys(data)
    .map(Number)
    .filter((y) => !Number.isNaN(y))
    .sort((a, b) => a - b);
}

function undatedPhrase(count: number): string {
  if (count === 0) return "nicio notă fără an explicit (în afara graficului anual)";
  if (count === 1) return "1 notă fără an explicit (în afara graficului anual)";
  return `${count.toLocaleString("ro-RO")} note fără an explicit (în afara graficului anual)`;
}

function bindTimeline(root: HTMLElement, payload: TimelinePayload) {
  const svg = root.querySelector<SVGSVGElement>("[data-leg-timeline-svg]");
  const select = root.querySelector<HTMLSelectElement>("[data-leg-timeline-act]");
  const undatedEl = root.querySelector<HTMLElement>("[data-leg-timeline-undated]");
  if (!svg || !select || !undatedEl) return;

  const width = 720;
  const height = 240;
  const pad = { l: 40, r: 12, t: 28, b: 36 };

  function seriesFor(act: string): Record<string, number> {
    if (act === "all") return payload.total_by_year;
    return payload.by_act_years[act] ?? {};
  }

  function draw() {
    const act = select.value;
    const series = seriesFor(act);
    const years = yearsFrom(series);
    const undated =
      act === "all" ? payload.undated_notes_total : (payload.undated_by_act[act] ?? 0);
    undatedEl.textContent = undatedPhrase(undated);

    svg.replaceChildren();
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    if (years.length === 0) {
      const text = document.createElementNS(NS, "text");
      text.setAttribute("x", String(width / 2));
      text.setAttribute("y", String(height / 2));
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("font-size", "14");
      text.setAttribute("fill", "currentColor");
      text.textContent = "Nu există note datate pentru filtrul selectat.";
      svg.append(text);
      return;
    }

    const maxVal = Math.max(...years.map((y) => series[String(y)] ?? 0), 1);
    const innerW = width - pad.l - pad.r;
    const innerH = height - pad.t - pad.b;
    const barW = Math.max(4, innerW / years.length - 4);

    const points: string[] = [];

    years.forEach((y, i) => {
      const v = series[String(y)] ?? 0;
      const h = (v / maxVal) * innerH;
      const x = pad.l + i * (innerW / years.length) + 2;
      const y0 = pad.t + innerH - h;

      const rect = document.createElementNS(NS, "rect");
      rect.setAttribute("x", String(x));
      rect.setAttribute("y", String(y0));
      rect.setAttribute("width", String(barW));
      rect.setAttribute("height", String(h));
      rect.setAttribute("rx", "2");
      rect.setAttribute("fill", "var(--color-accent)");
      rect.setAttribute("opacity", "0.85");
      const title = document.createElementNS(NS, "title");
      title.textContent = `${y}: ${v}`;
      rect.append(title);
      svg.append(rect);

      if (v > 0) {
        const valLabel = document.createElementNS(NS, "text");
        valLabel.setAttribute("x", String(x + barW / 2));
        valLabel.setAttribute("y", String(y0 - 4));
        valLabel.setAttribute("text-anchor", "middle");
        valLabel.setAttribute("font-size", "9");
        valLabel.setAttribute("fill", "currentColor");
        valLabel.textContent = String(v);
        svg.append(valLabel);
      }

      if (years.length <= 16 || i % 2 === 0) {
        const yearLabel = document.createElementNS(NS, "text");
        yearLabel.setAttribute("x", String(x + barW / 2));
        yearLabel.setAttribute("y", String(height - 8));
        yearLabel.setAttribute("text-anchor", "middle");
        yearLabel.setAttribute("font-size", "10");
        yearLabel.setAttribute("fill", "currentColor");
        yearLabel.textContent = String(y);
        svg.append(yearLabel);
      }

      points.push(`${x + barW / 2},${y0}`);
    });

    if (points.length > 1) {
      const poly = document.createElementNS(NS, "polyline");
      poly.setAttribute("fill", "none");
      poly.setAttribute("stroke", "var(--color-accent)");
      poly.setAttribute("stroke-width", "2");
      poly.setAttribute("opacity", "0.45");
      poly.setAttribute("points", points.join(" "));
      svg.insertBefore(poly, svg.firstChild);
    }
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