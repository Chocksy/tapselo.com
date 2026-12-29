// Browser network policy for proof recordings.

const MAX_REDIRECT_HOPS = 15;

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

  if (u.protocol === "ws:" || u.protocol === "wss:") return false;

  if (u.origin === base.origin) return true;
  if (allowedHosts.has(hostname)) {
    if (!["GET", "HEAD"].includes(method)) return false;
    return true;
  }
  return false;
}

/**
 * Manually follow redirects, validating every hop against the allowlist.
 * @param {import('playwright-core').Route} route
 * @param {string} baseUrl
 * @param {Set<string>} allowedHosts
 * @param {{ blocked: Set<string> }} hooks
 */
export async function fulfillFollowingRedirects(route, baseUrl, allowedHosts, hooks) {
  const req = route.request();
  let url = req.url();
  const method = req.method();

  for (let hop = 0; hop < MAX_REDIRECT_HOPS; hop++) {
    if (
      !isAllowedRequest(url, baseUrl, allowedHosts, {
        method: hop === 0 ? method : "GET",
        redirect: hop > 0,
      })
    ) {
      hooks.blocked.add(urlHost(url));
      return route.abort("blockedbyclient");
    }
    const response = await route.fetch({ url, maxRedirects: 0 });
    const status = response.status();
    if (status >= 300 && status < 400) {
      const location = response.headers().location ?? response.headers().Location;
      if (!location) return route.fulfill({ response });
      url = new URL(location, url).href;
      continue;
    }
    return route.fulfill({ response });
  }
  hooks.blocked.add("redirect chain exceeded hop limit");
  return route.abort("blockedbyclient");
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
    if (!isAllowedRequest(url, baseUrl, allowedHosts, { method, resourceType: rt })) {
      hooks.blocked.add(urlHost(url));
      if (req.isNavigationRequest() && req.frame() === req.frame().page().mainFrame()) {
        hooks.onBlockedNavigation?.(url);
      }
      return route.abort("blockedbyclient");
    }
    if (url.startsWith("data:") || url.startsWith("blob:")) return route.continue();
    try {
      return await fulfillFollowingRedirects(route, baseUrl, allowedHosts, hooks);
    } catch {
      try {
        await route.abort("failed");
      } catch {
        /* */
      }
    }
  });
}