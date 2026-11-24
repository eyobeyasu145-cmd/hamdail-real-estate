import test from "node:test";
import assert from "node:assert/strict";
import {
  calculatePaymentAmounts,
  VAT_RATE_PERCENT,
} from "../utils/paymentPricing.js";

test("calculates the 15 percent VAT total in cents", () => {
  assert.equal(VAT_RATE_PERCENT, 15);
  assert.deepEqual(calculatePaymentAmounts(1200), {
    subtotal: 1200,
    vatAmount: 180,
    amount: 1380,
  });
});

test("rounds VAT to the nearest cent", () => {
  assert.deepEqual(calculatePaymentAmounts(0.1), {
    subtotal: 0.1,
    vatAmount: 0.02,
    amount: 0.12,
  });
});

test("rejects invalid and unsafe payment amounts", () => {
  assert.equal(calculatePaymentAmounts(0), null);
  assert.equal(calculatePaymentAmounts(-1), null);
  assert.equal(calculatePaymentAmounts(Number.NaN), null);
  assert.equal(calculatePaymentAmounts(Number.MAX_SAFE_INTEGER), null);
  assert.equal(calculatePaymentAmounts(9_000_000_000_000), null);
});
