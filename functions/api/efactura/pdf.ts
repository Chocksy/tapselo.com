/**
 * POST /api/efactura/pdf — body: raw e-Factura XML or the ANAF SPV zip (max 5 MB).
 * Returns ANAF's official PDF (validating converter first, /DA fallback), or JSON {error, details[]}.
 * Files are never stored or logged; 1 req/s toward ANAF per isolate.
 */

import { handleEfacturaPdfPost } from "../../../src/lib/efactura-pdf/proxy.ts";
import { AnafRequestThrottle } from "../../../src/lib/cui-anaf/throttle.ts";

const throttle = new AnafRequestThrottle();

export async function onRequest(context: { request: Request }): Promise<Response> {
  return handleEfacturaPdfPost(context.request, {
    fetch: globalThis.fetch.bind(globalThis),
    throttle,
  });
}
