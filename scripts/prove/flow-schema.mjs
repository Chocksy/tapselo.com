const PROFILES = new Set(["phone", "desktop"]);

export const ACTION_STEP_TYPES = new Set(["wait", "scroll", "click", "gotoHash", "scrollHorizontal"]);

export const ASSERTION_STEP_TYPES = new Set([
  "status",
  "titleEquals",
  "metaDescriptionEquals",
  "visible",
  "absent",
  "linkPresent",
  "noHorizontalOverflow",
  "fieldAcceptsInput",
  "bodyContains",
  "tableBodyRows",
  "anchorInViewport",
]);

export const ALL_STEP_TYPES = new Set([...ACTION_STEP_TYPES, ...ASSERTION_STEP_TYPES]);

const STEP_KEYS = {
  wait: new Set(["type", "ms", "onlyProfile", "before"]),
  scroll: new Set(["type", "selector", "anchor", "onlyProfile", "before"]),
  click: new Set(["type", "selector", "onlyProfile", "before"]),
  gotoHash: new Set(["type", "hash", "anchor", "onlyProfile", "before"]),
  scrollHorizontal: new Set(["type", "selector", "delta", "scrollSelector", "onlyProfile", "before"]),
  status: new Set(["type", "expected", "label", "onlyProfile", "before", "beforeLabel"]),
  titleEquals: new Set(["type", "expected", "label", "onlyProfile", "before", "beforeLabel"]),
  metaDescriptionEquals: new Set(["type", "expected", "label", "onlyProfile", "before", "beforeLabel"]),
  visible: new Set(["type", "selector", "textContains", "holdMs", "label", "onlyProfile", "before", "beforeLabel"]),
  absent: new Set(["type", "selector", "textContains", "holdMs", "label", "onlyProfile", "before", "beforeLabel"]),
  linkPresent: new Set(["type", "selector", "label", "onlyProfile", "before", "beforeLabel"]),
  noHorizontalOverflow: new Set(["type", "label", "onlyProfile", "before", "beforeLabel"]),
  fieldAcceptsInput: new Set(["type", "selector", "value", "holdMs", "label", "onlyProfile", "before", "beforeLabel"]),
  bodyContains: new Set(["type", "expected", "label", "onlyProfile", "before", "beforeLabel"]),
  tableBodyRows: new Set([
    "type",
    "selector",
    "expected",
    "holdMs",
    "label",
    "onlyProfile",
    "before",
    "beforeLabel",
  ]),
  anchorInViewport: new Set(["type", "selector", "label", "onlyProfile", "before", "beforeLabel"]),
};

const BEFORE_MODES = new Set(["absent", "same", "skip"]);

/** @param {string | undefined} v */
function nonEmpty(v) {
  return typeof v === "string" && v.trim().length > 0;
}

/**
 * @param {Record<string, unknown>} st
 * @param {string} type
 * @param {string[]} errors
 */
function validateStepRequiredFields(st, type, errors) {
  const needsSelector = new Set([
    "visible",
    "absent",
    "linkPresent",
    "fieldAcceptsInput",
    "tableBodyRows",
    "anchorInViewport",
    "click",
    "scrollHorizontal",
  ]);
  if (needsSelector.has(type) && !nonEmpty(String(st.selector ?? ""))) {
    errors.push(`step ${type} requires non-empty selector`);
  }
  const needsExpected = new Set(["titleEquals", "metaDescriptionEquals", "bodyContains"]);
  if (needsExpected.has(type) && !nonEmpty(String(st.expected ?? ""))) {
    errors.push(`step ${type} requires non-empty expected`);
  }
  if (type === "gotoHash" && !nonEmpty(String(st.hash ?? st.anchor ?? ""))) {
    errors.push("gotoHash requires hash or anchor");
  }
  if (st.before === "absent" && needsSelector.has(type) && !nonEmpty(String(st.selector ?? ""))) {
    errors.push(`step ${type} with before: absent requires non-empty selector`);
  }
}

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
  if (ctx.withBefore) {
    if (!f.beforeExpectedChecks || typeof f.beforeExpectedChecks !== "object") {
      errors.push("beforeExpectedChecks is required when using --before (phone and desktop arrays)");
    } else {
      const bec = /** @type {Record<string, unknown>} */ (f.beforeExpectedChecks);
      for (const profile of ["phone", "desktop"]) {
        if (!Array.isArray(bec[profile]) || bec[profile].length === 0) {
          errors.push(`beforeExpectedChecks.${profile} must be a non-empty array`);
        } else if (!bec[profile].includes("HTTP status 200")) {
          errors.push(`beforeExpectedChecks.${profile} must include HTTP status 200`);
        }
      }
    }
  }
  if (!Array.isArray(f.pages) || f.pages.length === 0) errors.push("pages must be a non-empty array");

  for (const page of /** @type {{ steps?: unknown[] }[]} */ (f.pages ?? [])) {
    if (!page || typeof page !== "object") {
      errors.push("each page entry must be an object");
      continue;
    }
    if (typeof page.path !== "string" || !String(page.path).trim()) errors.push("each page needs non-empty path");
    if (!Array.isArray(page.steps)) {
      errors.push("each page needs steps array");
      continue;
    }
    for (const step of page.steps) {
      if (!step || typeof step !== "object" || typeof step.type !== "string") {
        errors.push("each step needs a type");
        continue;
      }
      const st = /** @type {Record<string, unknown>} */ (step);
      const type = String(st.type);
      if (!ALL_STEP_TYPES.has(type)) errors.push(`unknown step type: ${type}`);
      const allowed = STEP_KEYS[type];
      if (allowed) {
        for (const key of Object.keys(st)) {
          if (!allowed.has(key)) errors.push(`unknown field "${key}" on step type ${type}`);
        }
      }
      if (st.onlyProfile && !PROFILES.has(String(st.onlyProfile))) {
        errors.push(`invalid onlyProfile: ${st.onlyProfile} (use phone or desktop)`);
      }
      if (st.before && !BEFORE_MODES.has(String(st.before))) {
        errors.push(`invalid before mode: ${st.before} (use absent, same, or skip)`);
      }
      if (ASSERTION_STEP_TYPES.has(type)) {
        if (typeof st.label !== "string" || !st.label.trim()) {
          errors.push(`assertion step ${type} requires label`);
        }
      }
      if (ctx.withBefore && type === "click") {
        errors.push("click steps are not allowed when using --before (read-only prod run)");
      }
      validateStepRequiredFields(st, type, errors);
    }
  }

  if (errors.length === 0) {
    validateExpectedMatchesSteps(f, ctx, errors);
  }

  return errors;
}

/**
 * @param {Record<string, unknown>} flow
 * @param {{ withBefore: boolean }} ctx
 * @param {string[]} errors
 */
function validateExpectedMatchesSteps(flow, ctx, errors) {
  const perProfileAfter = collectAssertionLabelsByProfile(flow, "after");
  const ec = /** @type {{ phone: string[]; desktop: string[] }} */ (flow.expectedChecks);
  for (const profile of ["phone", "desktop"]) {
    if (!multisetEqual(multiset(ec[profile]), multiset(perProfileAfter[profile]))) {
      errors.push(
        `expectedChecks.${profile} does not match after-phase assertion labels (expected ${JSON.stringify(ec[profile])})`,
      );
    }
  }
  if (ctx.withBefore) {
    const perProfileBefore = collectAssertionLabelsByProfile(flow, "before");
    const bec = /** @type {{ phone: string[]; desktop: string[] }} */ (flow.beforeExpectedChecks);
    for (const profile of ["phone", "desktop"]) {
      if (!multisetEqual(multiset(bec[profile]), multiset(perProfileBefore[profile]))) {
        errors.push(
          `beforeExpectedChecks.${profile} does not match before-phase labels (expected ${JSON.stringify(bec[profile])})`,
        );
      }
    }
  }
}

/**
 * @param {Record<string, unknown>} flow
 * @param {"before" | "after" | "main"} phase
 */
function collectAssertionLabelsByProfile(flow, phase) {
  /** @type {{ phone: string[]; desktop: string[] }} */
  const out = { phone: [], desktop: [] };
  for (const page of /** @type {{ steps: Record<string, unknown>[] }[]} */ (flow.pages ?? [])) {
    for (const step of page.steps ?? []) {
      const type = String(step.type);
      if (!ASSERTION_STEP_TYPES.has(type)) continue;
      if (!stepRunsInPhase(step, phase)) continue;
      const label = resolveAssertionLabel(step, phase);
      const onlyProfile = step.onlyProfile;
      if (onlyProfile === "phone") out.phone.push(label);
      else if (onlyProfile === "desktop") out.desktop.push(label);
      else {
        out.phone.push(label);
        out.desktop.push(label);
      }
    }
  }
  return out;
}

/**
 * @param {Record<string, unknown>} step
 * @param {"before" | "after" | "main"} phase
 */
export function stepRunsInPhase(step, phase) {
  const beforeMode = step.before ? String(step.before) : "same";
  if (phase === "before") {
    if (beforeMode === "skip") return false;
    return true;
  }
  if (phase === "after" || phase === "main") {
    return true;
  }
  return true;
}

/**
 * @param {Record<string, unknown>} step
 * @param {"before" | "after" | "main"} phase
 */
export function resolveAssertionLabel(step, phase) {
  if (phase === "before" && typeof step.beforeLabel === "string") return step.beforeLabel;
  return String(step.label);
}

/**
 * @param {Record<string, unknown>} step
 * @param {"before" | "after" | "main"} phase
 */
export function resolveAssertionStep(step, phase) {
  if (phase === "before" && step.before === "absent") {
    return {
      ...step,
      type: "absent",
      label: resolveAssertionLabel(step, phase),
      selector: step.selector,
    };
  }
  if (phase === "before") {
    return { ...step, label: resolveAssertionLabel(step, phase) };
  }
  return step;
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
 */
export function expectedCheckPlan(flow, ctx) {
  /** @type {Map<string, string[]>} */
  const perPhaseProfile = new Map();
  let total = 0;
  const phases = ctx.withBefore ? ["before", "after"] : ["main"];
  const ec = /** @type {{ phone: string[]; desktop: string[] }} */ (flow.expectedChecks);
  const bec = ctx.withBefore
    ? /** @type {{ phone: string[]; desktop: string[] }} */ (flow.beforeExpectedChecks)
    : null;

  for (const phase of phases) {
    for (const profile of ["phone", "desktop"]) {
      const key = `${phase}/${profile}`;
      const names =
        phase === "before" && bec ? [...bec[profile]] : phase === "main" ? [...ec[profile]] : [...ec[profile]];
      perPhaseProfile.set(key, names);
      total += names.length;
    }
  }
  return { total, phases, perPhaseProfile };
}

export function checkKey(phase, profile, name) {
  return `${phase}\t${profile}\t${name}`;
}