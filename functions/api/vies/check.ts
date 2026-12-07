/**
 * POST /api/vies/check — forward one VAT number to the official EC VIES REST service.
 * No server-side list or long-term cache of checked numbers.
 */

import { handleViesCheckPost } from "../../../../src/lib/vies/proxy.ts";
import { AnafRequestThrottle } from "../../../../src/lib/cui-anaf/throttle.ts";
import { VIES_MIN_MS_BETWEEN_REQUESTS } from "../../../../src/lib/vies/constants.ts";

const throttle = new AnafRequestThrottle(VIES_MIN_MS_BETWEEN_REQUESTS);

export async function onRequest(context: { request: Request }): Promise<Response> {
  return handleViesCheckPost(context.request, {
    fetch: globalThis.fetch.bind(globalThis),
    throttle,
  });
}