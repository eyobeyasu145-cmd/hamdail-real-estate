import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  ChapaApiError,
  hasValidChapaKeyFormat,
  initializeChapaPayment,
  isChapaConfigured,
  verifyChapaPayment,
  verifyChapaWebhookSignature,
} from "../services/chapa.js";

function mockChapaResponse(t, responseBody, checkRequest) {
  const originalFetch = globalThis.fetch;
  const originalSecret = process.env.CHAPA_SECRET_KEY;
  process.env.CHAPA_SECRET_KEY = "test-chapa-secret";
  globalThis.fetch = async (url, options) => {
    checkRequest(url, options);
    return {
      ok: true,
      json: async () => responseBody,
    };
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalSecret === undefined) {
      delete process.env.CHAPA_SECRET_KEY;
    } else {
      process.env.CHAPA_SECRET_KEY = originalSecret;
    }
  });
}

test("initializes Chapa checkout with the server-side secret", async (t) => {
  mockChapaResponse(
    t,
    {
      status: "success",
      data: { checkout_url: "https://checkout.chapa.co/checkout/test" },
    },
    (url, options) => {
      assert.equal(url, "https://api.chapa.co/v1/transaction/initialize");
      assert.equal(options.method, "POST");
      assert.equal(options.headers.Authorization, "Bearer test-chapa-secret");
      assert.deepEqual(JSON.parse(options.body), {
        amount: "500.00",
        currency: "ETB",
        tx_ref: "property-test-reference",
      });
    },
  );

  const checkoutUrl = await initializeChapaPayment({
    amount: "500.00",
    currency: "ETB",
    tx_ref: "property-test-reference",
  });
  assert.equal(checkoutUrl, "https://checkout.chapa.co/checkout/test");
});

test("rejects checkout links outside Chapa's HTTPS domain", async (t) => {
  mockChapaResponse(
    t,
    { status: "success", data: { checkout_url: "https://attacker.example/pay" } },
    () => {},
  );

  await assert.rejects(
    initializeChapaPayment({ amount: "500.00", currency: "ETB" }),
    (error) =>
      error instanceof ChapaApiError &&
      error.message === "Chapa returned an invalid checkout link.",
  );
});

test("verifies the transaction using the server-side secret", async (t) => {
  mockChapaResponse(
    t,
    {
      status: "success",
      data: {
        tx_ref: "property-test-reference",
        status: "success",
        amount: "500.00",
        currency: "ETB",
      },
    },
    (url, options) => {
      assert.equal(
        url,
        "https://api.chapa.co/v1/transaction/verify/property-test-reference",
      );
      assert.equal(options.headers.Authorization, "Bearer test-chapa-secret");
      assert.equal(options.method, undefined);
    },
  );

  const verified = await verifyChapaPayment("property-test-reference");
  assert.equal(verified.status, "success");
  assert.equal(verified.tx_ref, "property-test-reference");
});

test("returns an actionable error for a rejected Chapa API key", async (t) => {
  const originalFetch = globalThis.fetch;
  const originalSecret = process.env.CHAPA_SECRET_KEY;
  process.env.CHAPA_SECRET_KEY = "invalid-chapa-secret";
  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({
      message: "Invalid API Key",
      status: "failed",
      data: null,
    }),
  });
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalSecret === undefined) {
      delete process.env.CHAPA_SECRET_KEY;
    } else {
      process.env.CHAPA_SECRET_KEY = originalSecret;
    }
  });

  await assert.rejects(
    initializeChapaPayment({ amount: "500.00", currency: "ETB" }),
    (error) =>
      error instanceof ChapaApiError &&
      error.status === 502 &&
      error.message.includes("CHASECK_TEST-"),
  );
});

test("detects invalid or placeholder CHAPA_SECRET_KEY formats", (t) => {
  const originalSecret = process.env.CHAPA_SECRET_KEY;
  t.after(() => {
    if (originalSecret === undefined) {
      delete process.env.CHAPA_SECRET_KEY;
    } else {
      process.env.CHAPA_SECRET_KEY = originalSecret;
    }
  });

  assert.equal(hasValidChapaKeyFormat("CHAPA_TEST_PLACEHOLDER12345"), false);
  assert.equal(hasValidChapaKeyFormat("CHASECK_TEST-abc123456789"), true);
  assert.equal(hasValidChapaKeyFormat("CHASECK-abc123456789"), true);
  assert.equal(hasValidChapaKeyFormat("CHAPA_TEST_PRIV_abc123456789"), true);
  assert.equal(hasValidChapaKeyFormat("CHAPA_LIVE_PRIV_abc123456789"), true);

  process.env.CHAPA_SECRET_KEY = "CHAPA_TEST_PLACEHOLDER12345";
  assert.equal(isChapaConfigured(), false);
  process.env.CHAPA_SECRET_KEY = "CHASECK_TEST-validFormat12345";
  assert.equal(isChapaConfigured(), true);
  process.env.CHAPA_SECRET_KEY = "CHAPA_TEST_PRIV_validFormat12345";
  assert.equal(isChapaConfigured(), true);
});

test("returns a service-unavailable error when the secret is not configured", async (t) => {
  const originalSecret = process.env.CHAPA_SECRET_KEY;
  delete process.env.CHAPA_SECRET_KEY;
  t.after(() => {
    if (originalSecret !== undefined) {
      process.env.CHAPA_SECRET_KEY = originalSecret;
    }
  });

  await assert.rejects(
    verifyChapaPayment("property-test-reference"),
    (error) => error instanceof ChapaApiError && error.status === 503,
  );
});

test("verifies valid Chapa webhook HMAC-SHA256 signatures and rejects invalid ones", (t) => {
  const originalSecret = process.env.CHAPA_WEBHOOK_SECRET;
  process.env.CHAPA_WEBHOOK_SECRET = "test-webhook-secret";
  t.after(() => {
    if (originalSecret === undefined) {
      delete process.env.CHAPA_WEBHOOK_SECRET;
    } else {
      process.env.CHAPA_WEBHOOK_SECRET = originalSecret;
    }
  });

  const payload = Buffer.from(JSON.stringify({ tx_ref: "property-test-reference", status: "success" }));
  const validSig = createHmac("sha256", "test-webhook-secret").update(payload).digest("hex");

  assert.equal(verifyChapaWebhookSignature(payload, validSig), true);
  assert.equal(verifyChapaWebhookSignature(payload, validSig.toUpperCase()), true);
  assert.equal(verifyChapaWebhookSignature(payload, "0".repeat(validSig.length)), false);
  assert.equal(verifyChapaWebhookSignature(payload, ""), false);
});

test("rejects webhook signatures when CHAPA_WEBHOOK_SECRET is missing", (t) => {
  const originalSecret = process.env.CHAPA_WEBHOOK_SECRET;
  delete process.env.CHAPA_WEBHOOK_SECRET;
  t.after(() => {
    if (originalSecret !== undefined) {
      process.env.CHAPA_WEBHOOK_SECRET = originalSecret;
    }
  });

  assert.equal(verifyChapaWebhookSignature(Buffer.from("{}"), "abc"), false);
});
