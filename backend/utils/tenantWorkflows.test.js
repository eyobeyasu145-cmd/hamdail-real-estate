import test from "node:test";
import assert from "node:assert/strict";
import {
  getCurrentRentPeriod,
  parseDateOnly,
  parsePositiveAmount,
  parseText,
  rentDueDate,
  TenantWorkflowValidationError,
} from "./tenantWorkflows.js";

test("parseDateOnly accepts real calendar dates only", () => {
  assert.equal(parseDateOnly("2026-02-28").toISOString(), "2026-02-28T00:00:00.000Z");
  assert.equal(parseDateOnly("2026-02-30"), null);
  assert.equal(parseDateOnly("2026-2-03"), null);
});

test("parsePositiveAmount rejects non-positive and non-finite amounts", () => {
  assert.equal(parsePositiveAmount("1250"), 1250);
  assert.equal(parsePositiveAmount(0), null);
  assert.equal(parsePositiveAmount(Infinity), null);
});

test("parseText normalizes optional text and rejects invalid lengths", () => {
  assert.equal(parseText("  Please call  ", { field: "message", max: 30 }), "Please call");
  assert.equal(parseText("  ", { field: "message", max: 30 }), null);
  assert.throws(
    () => parseText("x", { field: "title", min: 3, max: 30 }),
    TenantWorkflowValidationError,
  );
});

test("rent periods and due dates are calculated with UTC calendar dates", () => {
  assert.equal(getCurrentRentPeriod(new Date("2026-03-31T23:59:59.000Z")), "2026-03");
  assert.equal(
    rentDueDate("2026-02", 28).toISOString(),
    "2026-02-28T00:00:00.000Z",
  );
  assert.throws(() => rentDueDate("2026-02", 29), TenantWorkflowValidationError);
});
