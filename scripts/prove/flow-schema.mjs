const PROFILES = new Set(["phone", "desktop"]);

export const ACTION_STEP_TYPES = new Set(["wait", "scroll", "click", "gotoHash", "scrollHorizontal"]);

export const ASSERTION_STEP_TYPES = new Set([
  "status",
  "titleEquals",
  "metaDescriptionEquals",
  "visible",
  "linkPresent",
  "noHorizontalOverflow",
  "fieldAcceptsInput",
  "bodyContains",
  "tableBodyRows",
  "anchorInViewport",
]);

export const ALL_STEP_TYPES = new Set([...ACTION_STEP_TYPES, ...ASSERTION_STEP_TYPES]);

/**
 * @param {unknown} flow
 * @param {{ withBefore: boolean }} ctx
 */
export function validateFlow(flow, ctx) {
  const errors = [];
  if (!flow || typeof flow !== "object") {
    return ["flow must be an object"];
  }
  const f = /** @type {Record<string, unknown>} */ (flow);
  if (typeof f.doneWhen !== "string" || !f.doneWhen.trim()) errors.push("doneWhen is required");
  if (!Array.isArray(f.notChecked)) errors.push("notChecked is required (use [] if nothing applies)");
  if (!f.expectedChecks || typeof f.expectedChecks !== "object") {
    errors.push("expectedChecks is required with phone and desktop arrays");
  } else {
    const ec = /** @type {Record<string, unknown>} */ (f.expectedChecks);
    for (const profile of ["phone", "desktop"]) {
      if (!Array.isArray(ec[profile]) || ec[profile].length === 0) {
        errors.push(`expectedChecks.${profile} must be a non-empty array`);
      }
    }
  }
  if (!Array.isArray(f.pages) || f.pages.length === 0) errors.push("pages must be a non-empty array");

  /** @type {string[]} */
  const assertionLabels = [];
  for (const page of /** @type {{ steps?: unknown[] }[]} */ (f.pages ?? [])) {
    if (!page || typeof page !== "object") {
      errors.push("each page entry must be an object");
      continue;
    }
    if (typeof page.path !== "string") errors.push("each page needs path");
    if (!Array.isArray(page.steps)) {
      errors.push("each page needs steps array");
      continue;
    }
    for (const step of page.steps) {
      if (!step || typeof step !== "object" || typeof step.type !== "string") {
        errors.push("each step needs a type");
        continue;
      }
      const st = /** @type {{ type: string; onlyProfile?: string; label?: string }} */ (step);
      if (!ALL_STEP_TYPES.has(st.type)) errors.push(`unknown step type: ${st.type}`);
      if (st.onlyProfile && !PROFILES.has(st.onlyProfile)) {
        errors.push(`invalid onlyProfile: ${st.onlyProfile} (use phone or desktop)`);
      }
      if (ASSERTION_STEP_TYPES.has(st.type)) {
        if (typeof st.label !== "string" || !st.label.trim()) {
          errors.push(`assertion step ${st.type} requires label`);
        } else {
          assertionLabels.push(st.label);
        }
      }
      if (ctx.withBefore && st.type === "click") {
        errors.push("click steps are not allowed when using --before (read-only prod run)");
      }
    }
  }

  if (errors.length === 0 && f.expectedChecks) {
    validateExpectedMatchesSteps(f, errors);
  }

  return errors;
}

/**
 * @param {Record<string, unknown>} flow
 * @param {string[]} errors
 */
function validateExpectedMatchesSteps(flow, errors) {
  const ec = /** @type {{ phone: string[]; desktop: string[] }} */ (flow.expectedChecks);
  const perProfile = collectAssertionLabelsByProfile(flow);

  for (const profile of ["phone", "desktop"]) {
    const exp = multiset(ec[profile]);
    const got = multiset(perProfile[profile]);
    if (!multisetEqual(exp, got)) {
      errors.push(
        `expectedChecks.${profile} does not match assertion labels in flow (expected ${JSON.stringify(ec[profile])})`,
      );
    }
  }
}

/**
 * @param {Record<string, unknown>} flow
 */
function collectAssertionLabelsByProfile(flow) {
  /** @type {{ phone: string[]; desktop: string[] }} */
  const out = { phone: [], desktop: [] };
  for (const page of /** @type {{ steps: { type: string; label?: string; onlyProfile?: string }[] }[]} */ (
    flow.pages ?? []
  )) {
    for (const step of page.steps ?? []) {
      if (!ASSERTION_STEP_TYPES.has(step.type)) continue;
      const label = step.label ?? step.type;
      if (step.onlyProfile === "phone") {
        out.phone.push(label);
      } else if (step.onlyProfile === "desktop") {
        out.desktop.push(label);
      } else {
        out.phone.push(label);
        out.desktop.push(label);
      }
    }
  }
  return out;
}

/**
 * @param {string[]} arr
 */
function multiset(arr) {
  const m = new Map();
  for (const x of arr) m.set(x, (m.get(x) ?? 0) + 1);
  return m;
}

/**
 * @param {Map<string, number>} a
 * @param {Map<string, number>} b
 */
function multisetEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) if (b.get(k) !== v) return false;
  return true;
}

/**
 * @param {Record<string, unknown>} flow
 * @param {{ withBefore: boolean }} ctx
 * @returns {{ total: number; phases: string[]; perPhaseProfile: Map<string, string[]> }}
 */
export function expectedCheckPlan(flow, ctx) {
  const ec = /** @type {{ phone: string[]; desktop: string[] }} */ (flow.expectedChecks);
  const phases = ctx.withBefore ? ["before", "after"] : ["main"];
  /** @type {Map<string, string[]>} */
  const perPhaseProfile = new Map();
  let total = 0;
  for (const phase of phases) {
    for (const profile of ["phone", "desktop"]) {
      const key = `${phase}/${profile}`;
      const names = [...ec[profile]];
      perPhaseProfile.set(key, names);
      total += names.length;
    }
  }
  return { total, phases, perPhaseProfile };
}

export function checkKey(phase, profile, name) {
  return `${phase}\t${profile}\t${name}`;
}