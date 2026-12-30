import assert from "node:assert/strict";
import { test } from "node:test";
import { pickAmefForms } from "../src/lib/ghid/amef-form-picker.ts";

test("pickAmefForms: incomplete answers return empty", () => {
  assert.deepEqual(pickAmefForms({ issuedZ: true, connected: null, situationChange: false }), []);
});

test("pickAmefForms: unused month → F4109", () => {
  assert.deepEqual(pickAmefForms({ issuedZ: false, connected: true, situationChange: false }), ["F4109"]);
  assert.deepEqual(pickAmefForms({ issuedZ: false, connected: false, situationChange: false }), ["F4109"]);
});

test("pickAmefForms: activity, not connected → A4200", () => {
  assert.deepEqual(pickAmefForms({ issuedZ: true, connected: false, situationChange: false }), ["A4200"]);
});

test("pickAmefForms: activity, connected → none", () => {
  assert.deepEqual(pickAmefForms({ issuedZ: true, connected: true, situationChange: false }), ["none"]);
});

test("pickAmefForms: situation change adds F4105", () => {
  assert.deepEqual(pickAmefForms({ issuedZ: false, connected: true, situationChange: true }), ["F4105", "F4109"]);
  assert.deepEqual(pickAmefForms({ issuedZ: true, connected: false, situationChange: true }), ["F4105", "A4200"]);
});