// Browser network policy for proof recordings (adapted from EpicPxls proof tooling).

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
 * @param {{ method?: string; resourceType?: string; redirect?: boolean }} opts
 */
export function isAllowedRequest(rawUrl, baseUrl, allowedHosts, opts = {}) {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    return false;
  }
  if (u.protocol === "data:" || u.protocol === "blob:") return true;

  const base = new URL(baseUrl);
  const method = (opts.method ?? "GET").toUpperCase();
  const hostname = u.hostname;

  if (u.origin === base.origin) return true;
  if (allowedHosts.has(hostname)) {
    if (!["GET", "HEAD"].includes(method)) return false;
    return true;
  }
  if (u.protocol === "ws:" || u.protocol === "wss:") {
    const httpOrigin = `${u.protocol === "wss:" ? "https:" : "http:"}//${u.host}`;
    return httpOrigin === base.origin;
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
    if (readOnly && !["GET", "HEAD"].includes(method)) {
      hooks.blocked.add(`${method} ${urlHost(url)}`);
      return route.abort("blockedbyclient");
    }
    if (
      !isAllowedRequest(url, baseUrl, allowedHosts, {
        method,
        resourceType: req.resourceType(),
      })
    ) {
      hooks.blocked.add(urlHost(url));
      if (req.isNavigationRequest() && req.frame() === req.frame().page().mainFrame()) {
        hooks.onBlockedNavigation?.(url);
      }
      return route.abort("blockedbyclient");
    }
    if (url.startsWith("data:") || url.startsWith("blob:")) return route.continue();
    try {
      const response = await route.fetch({ maxRedirects: 0 });
      const status = response.status();
      const location = response.headers()["location"];
      if (status >= 300 && status < 400 && location) {
        const target = new URL(location, url).href;
        if (!isAllowedRequest(target, baseUrl, allowedHosts, { redirect: true })) {
          hooks.blocked.add(urlHost(target));
          if (req.isNavigationRequest()) hooks.onBlockedNavigation?.(target);
          return route.abort("blockedbyclient");
        }
      }
      return route.fulfill({ response });
    } catch {
      try {
        await route.abort("failed");
      } catch {
        /* context closed */
      }
    }
  });
}