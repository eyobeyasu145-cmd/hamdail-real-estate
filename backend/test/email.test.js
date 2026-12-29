import test from "node:test";
import assert from "node:assert/strict";
import nodemailer from "nodemailer";
import { sendAuthCodeEmail, sendVerificationEmail } from "../utils/email.js";

function restoreEnvironment(t, keys) {
  const previous = Object.fromEntries(
    keys.map((key) => [key, process.env[key]]),
  );
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

test("sends verification email through Resend with the default sender", async (t) => {
  restoreEnvironment(t, ["RESEND_API_KEY", "EMAIL_FROM"]);
  process.env.RESEND_API_KEY = "test-resend-key";
  delete process.env.EMAIL_FROM;

  const originalFetch = globalThis.fetch;
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true, status: 200 };
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  await sendVerificationEmail({
    email: "buyer@example.com",
    verificationUrl: "https://example.com/verify-email?token=test-token",
  });

  assert.equal(request.url, "https://api.resend.com/emails");
  assert.equal(request.options.method, "POST");
  assert.equal(request.options.headers.Authorization, "Bearer test-resend-key");
  const payload = JSON.parse(request.options.body);
  assert.equal(payload.from, "Hamdail Real Estate <onboarding@resend.dev>");
  assert.equal(payload.to, "buyer@example.com");
  assert.equal(payload.subject, "Verify your Hamdail Real Estate account");
  assert.match(payload.text, /https:\/\/example\.com\/verify-email/);
  assert.match(payload.html, /Verify email address/);
});

test("uses SMTP when the Resend API key is absent", async (t) => {
  restoreEnvironment(t, [
    "RESEND_API_KEY",
    "EMAIL_FROM",
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_SECURE",
    "SMTP_USER",
    "SMTP_PASSWORD",
  ]);
  delete process.env.RESEND_API_KEY;
  process.env.EMAIL_FROM = "Hamdail Real Estate <test@example.com>";
  process.env.SMTP_HOST = "smtp.example.com";
  process.env.SMTP_PORT = "587";
  process.env.SMTP_SECURE = "false";
  process.env.SMTP_USER = "";
  process.env.SMTP_PASSWORD = "";

  const sendMail = async () => {};
  const createTransport = t.mock.method(nodemailer, "createTransport", () => ({
    sendMail,
  }));
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error("Resend should not be called without an API key.");
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  await sendAuthCodeEmail({ email: "buyer@example.com", code: "123456" });

  assert.equal(createTransport.mock.callCount(), 1);
});

test("reports Resend API failures to the caller", async (t) => {
  restoreEnvironment(t, ["RESEND_API_KEY", "EMAIL_FROM"]);
  process.env.RESEND_API_KEY = "test-resend-key";
  process.env.EMAIL_FROM = "Hamdail Real Estate <verified@example.com>";

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ message: "Invalid API key" }),
  });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  await assert.rejects(
    sendVerificationEmail({
      email: "buyer@example.com",
      verificationUrl: "https://example.com/verify-email?token=test-token",
    }),
    (error) =>
      error.code === "RESEND_API_ERROR" &&
      error.responseCode === 401 &&
      error.message.includes("Invalid API key"),
  );
});
