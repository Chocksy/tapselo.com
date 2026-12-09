import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parseVatInput } from "../src/lib/vies/normalize.ts";
import { interpretViesResponseText } from "../src/lib/vies/parse.ts";
import { handleViesCheckPost } from "../src/lib/vies/proxy.ts";
import { AnafRequestThrottle } from "../src/lib/cui-anaf/throttle.ts";
import { VIES_CHECK_TEST_URL } from "../src/lib/vies/constants.ts";

test("parseVatInput splits pasted EU codes", () => {
  assert.deepEqual(parseVatInput("RO", "DE123456789"), { countryCode: "DE", vatNumber: "123456789" });
  assert.deepEqual(parseVatInput("DE", "123456789"), { countryCode: "DE", vatNumber: "123456789" });
  assert.equal(parseVatInput("XX", "123"), null);
});

test("interpret valid/invalid test fixtures", () => {
  const valid = interpretViesResponseText(
    readFileSync(join(process.cwd(), "tests/fixtures/vies-test-valid.json"), "utf8"),
    { countryCode: "DE", vatNumber: "100" },
  );
  assert.ok("status" in valid);
  if (!("status" in valid)) return;
  assert.equal(valid.status, "valid");
  assert.equal(valid.valid, true);
  assert.equal(valid.name, "John Doe");

  const invalid = interpretViesResponseText(
    readFileSync(join(process.cwd(), "tests/fixtures/vies-test-invalid.json"), "utf8"),
    { countryCode: "DE", vatNumber: "200" },
  );
  assert.ok("status" in invalid);
  if (!("status" in invalid)) return;
  assert.equal(invalid.status, "invalid");
  assert.match(invalid.detail, /nu apare ca valid/i);
});

test("interpret service unavailable wrapper", () => {
  const out = interpretViesResponseText(
    JSON.stringify({ actionSucceed: false, errorWrappers: [{ error: "MS_UNAVAILABLE" }] }),
    { countryCode: "DE", vatNumber: "100" },
  );
  assert.ok("kind" in out && out.kind === "failure");
});

test("proxy uses EC test service when testService=true (live)", async () => {
  const throttle = new AnafRequestThrottle(0);
  const res = await handleViesCheckPost(
    new Request("http://127.0.0.1/api/vies/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ countryCode: "DE", vatNumber: "100", testService: true }),
    }),
    { fetch: globalThis.fetch.bind(globalThis), throttle, checkUrl: VIES_CHECK_TEST_URL, testCheckUrl: VIES_CHECK_TEST_URL },
  );
  assert.equal(res.status, 200);
  const body = (await res.json()) as { valid: boolean };
  assert.equal(body.valid, true);
});