// Browser network policy for proof recordings.

/** @param {string} rawUrl */
export function urlHost(rawUrl) {
  try {
    return new URL(rawUrl).host || rawUrl;
  } catch {
    return String(rawUrl);
  }
}

/**
 * @param {string} rawUrl
 * @param {string} baseUrl
 * @param {Set<string>} allowedHosts hostnames (no port)
 * @param {{ method?: string }} opts
 */
export function isAllowedRequest(rawUrl, baseUrl, allowedHosts, opts = {}) {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    return false;
  }
  if (u.protocol === "data:" || u.protocol === "blob:") return true;
  if (u.protocol === "ws:" || u.protocol === "wss:") return false;

  const base = new URL(baseUrl);
  const method = (opts.method ?? "GET").toUpperCase();
  const hostname = u.hostname;

  if (u.origin === base.origin) return true;
  if (allowedHosts.has(hostname)) {
    if (!["GET", "HEAD"].includes(method)) return false;
    return true;
  }
  return false;
}

/**
 * @param {string} baseUrl
 * @param {string[]} extraHosts from flow.allowedHosts
 */
export function buildAllowedHostnames(baseUrl, extraHosts = []) {
  const allowed = new Set();
  for (const h of extraHosts) {
    try {
      allowed.add(new URL(h.includes("://") ? h : `https://${h}`).hostname);
    } catch {
      allowed.add(h.replace(/^https?:\/\//, "").split("/")[0].split(":")[0]);
    }
  }
  return allowed;
}

export function hostResolverRules(baseUrl, allowedHosts) {
  const base = new URL(baseUrl);
  const hosts = new Set([base.hostname, "127.0.0.1", "localhost", ...allowedHosts]);
  return `--host-resolver-rules=MAP * ~NOTFOUND, ${[...hosts].map((h) => `EXCLUDE ${h}`).join(", ")}`;
}

/**
 * @param {string} originOrUrl
 * @param {string} baseUrl
 * @param {Set<string>} allowedHosts
 */
export function isAllowedOrigin(originOrUrl, baseUrl, allowedHosts) {
  if (!originOrUrl || originOrUrl === "null") return true;
  try {
    const u = new URL(originOrUrl);
    if (u.protocol === "about:") return true;
    return isAllowedRequest(`${u.origin}/`, baseUrl, allowedHosts);
  } catch {
    return false;
  }
}

/**
 * @param {import('playwright-core').Page} page
 * @param {string} baseUrl
 * @param {Set<string>} allowedHosts
 */
export async function assertPageOriginsAllowed(page, baseUrl, allowedHosts) {
  const frames = page.frames();
  for (const frame of frames) {
    const url = frame.url();
    if (!url || url === "about:blank") continue;
    if (url.startsWith("chrome-error:")) {
      return { ok: false, detail: "navigation failed or was blocked" };
    }
    let origin;
    try {
      origin = new URL(url).origin;
    } catch {
      return { ok: false, detail: `invalid frame URL: ${url}` };
    }
    if (!isAllowedOrigin(origin, baseUrl, allowedHosts)) {
      return { ok: false, detail: `disallowed frame origin ${origin} (${url})` };
    }
  }
  return { ok: true };
}

/**
 * @param {import('playwright-core').BrowserContext} context
 * @param {string} baseUrl
 * @param {Set<string>} allowedHosts
 * @param {{ blocked: Set<string>; readOnly: boolean; onBlockedNavigation?: (url: string) => void }} hooks
 */
export async function installNetworkGuard(context, baseUrl, allowedHosts, hooks) {
  const readOnly = hooks.readOnly;
  await context.route("**/*", async (route) => {
    const req = route.request();
    const url = req.url();
    const method = req.method().toUpperCase();
    const rt = req.resourceType();

    if (url.startsWith("ws:") || url.startsWith("wss:")) {
      hooks.blocked.add(`ws ${urlHost(url)}`);
      return route.abort("blockedbyclient");
    }
    if (readOnly && (rt === "worker" || rt === "serviceworker" || rt === "sharedworker")) {
      hooks.blocked.add(`worker ${urlHost(url)}`);
      return route.abort("blockedbyclient");
    }
    if (readOnly && !["GET", "HEAD"].includes(method)) {
      hooks.blocked.add(`${method} ${urlHost(url)}`);
      return route.abort("blockedbyclient");
    }
    if (!isAllowedRequest(url, baseUrl, allowedHosts, { method })) {
      hooks.blocked.add(urlHost(url));
      if (req.isNavigationRequest()) {
        hooks.onBlockedNavigation?.(url);
      }
      return route.abort("blockedbyclient");
    }
    if (url.startsWith("data:") || url.startsWith("blob:")) return route.continue();
    return route.continue();
  });
}