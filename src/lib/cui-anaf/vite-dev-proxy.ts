import type { Connect } from "vite";
import { handleAnafCuiGet } from "./proxy.ts";
import { AnafRequestThrottle } from "./throttle.ts";
import { handleViesCheckPost } from "../vies/proxy.ts";
import { VIES_MIN_MS_BETWEEN_REQUESTS } from "../vies/constants.ts";

const throttle = new AnafRequestThrottle();
const viesThrottle = new AnafRequestThrottle(VIES_MIN_MS_BETWEEN_REQUESTS);

function anafCuiMiddleware(): Connect.NextHandleFunction {
  return (req, res, next) => {
    const url = req.url ?? "";
    const match = url.match(/^\/api\/anaf\/cui\/([^/?]+)/);
    if (!match) {
      next();
      return;
    }
    void (async () => {
      try {
        const response = await handleAnafCuiGet(
          new Request(`http://127.0.0.1${url}`, { method: req.method ?? "GET" }),
          decodeURIComponent(match[1]),
          { fetch: globalThis.fetch.bind(globalThis), throttle },
        );
        res.statusCode = response.status;
        response.headers.forEach((value, key) => {
          if (key.toLowerCase() === "transfer-encoding") return;
          res.setHeader(key, value);
        });
        const body = await response.text();
        res.end(body);
      } catch (err) {
        console.error("anaf-cui dev proxy", err);
        res.statusCode = 503;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error: "ANAF indisponibil. Încearcă din nou peste câteva minute.", code: "anaf_unavailable" }));
      }
    })();
  };
}

function viesCheckMiddleware(): Connect.NextHandleFunction {
  return (req, res, next) => {
    const url = req.url ?? "";
    if (url.split("?")[0] !== "/api/vies/check") {
      next();
      return;
    }
    void (async () => {
      try {
        const body = await new Promise<Buffer>((resolve, reject) => {
          const chunks: Buffer[] = [];
          req.on("data", (c) => chunks.push(c));
          req.on("end", () => resolve(Buffer.concat(chunks)));
          req.on("error", reject);
        });
        const init: RequestInit = {
          method: req.method ?? "POST",
          headers: { "Content-Type": "application/json" },
        };
        if (body.length) init.body = body;
        const response = await handleViesCheckPost(new Request(`http://127.0.0.1${url}`, init), {
          fetch: globalThis.fetch.bind(globalThis),
          throttle: viesThrottle,
        });
        res.statusCode = response.status;
        response.headers.forEach((value, key) => {
          if (key.toLowerCase() === "transfer-encoding") return;
          res.setHeader(key, value);
        });
        res.end(await response.text());
      } catch (err) {
        console.error("vies-check dev proxy", err);
        res.statusCode = 503;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(
          JSON.stringify({
            error: "Serviciul VIES nu răspunde. Reîncercați peste câteva minute.",
            code: "vies_unavailable",
          }),
        );
      }
    })();
  };
}

/** Astro/Vite dev + preview: serve API routes without Cloudflare Pages Functions. */
export function anafCuiDevProxyPlugin() {
  const attach = (middlewares: Connect.Server) => {
    middlewares.use(anafCuiMiddleware());
    middlewares.use(viesCheckMiddleware());
  };
  return {
    name: "anaf-cui-dev-proxy",
    configureServer(server: { middlewares: Connect.Server }) {
      attach(server.middlewares);
    },
    configurePreviewServer(server: { middlewares: Connect.Server }) {
      attach(server.middlewares);
    },
  };
}
