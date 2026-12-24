import test from "node:test";
import assert from "node:assert/strict";
import {
  getAppointmentConflictWindow,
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

test("getAppointmentConflictWindow creates symmetric conflict bounds", () => {
  const target = new Date("2026-06-15T10:00:00.000Z");
  const window = getAppointmentConflictWindow(target, 60);
  assert.equal(window.start.toISOString(), "2026-06-15T09:00:00.000Z");
  assert.equal(window.end.toISOString(), "2026-06-15T11:00:00.000Z");
  assert.equal(getAppointmentConflictWindow("invalid-date"), null);
  assert.equal(getAppointmentConflictWindow(target, 0), null);
});
