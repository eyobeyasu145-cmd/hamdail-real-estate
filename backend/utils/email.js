import nodemailer from "nodemailer";

const RESEND_EMAIL_API_URL = "https://api.resend.com/emails";
const DEFAULT_RESEND_SENDER = "Hamdail Real Estate <onboarding@resend.dev>";

let transporter;

function createTransporter() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD?.replace(/\s/g, "");
  const from = process.env.EMAIL_FROM?.trim();
  const secure = process.env.SMTP_SECURE === "true";

  if (!host || !from || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_HOST, SMTP_PORT, and EMAIL_FROM must be configured.");
  }
  if (Boolean(user) !== Boolean(password)) {
    throw new Error("Configure both SMTP_USER and SMTP_PASSWORD, or neither.");
  }

  if (host.includes("gmail") && user && !from.toLowerCase().includes(user.toLowerCase())) {
    console.warn(
      `EMAIL_FROM (${from}) does not match SMTP_USER (${user}). Gmail may reject or drop emails unless configured as a verified alias.`,
    );
  }

  return {
    client: nodemailer.createTransport({
      host,
      port,
      secure,
      requireTLS: !secure,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
      ...(user ? { auth: { user, pass: password } } : {}),
    }),
    from,
  };
}

async function sendEmail({ to, subject, text, html }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (apiKey) {
    const response = await fetch(RESEND_EMAIL_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM?.trim() || DEFAULT_RESEND_SENDER,
        to,
        subject,
        text,
        html,
      }),
    });

    if (!response.ok) {
      let detail = "";
      try {
        const body = await response.json();
        detail = typeof body.message === "string" ? body.message : "";
      } catch {
        detail = "";
      }
      const error = new Error(
        `Resend rejected the email (HTTP ${response.status})${detail ? `: ${detail}` : "."}`,
      );
      error.code = "RESEND_API_ERROR";
      error.responseCode = response.status;
      throw error;
    }
    return;
  }

  if (!transporter) transporter = createTransporter();
  await transporter.client.sendMail({
    from: transporter.from,
    to,
    subject,
    text,
    html,
  });
}

export async function sendAuthCodeEmail({ email, code }) {
  await sendEmail({
    to: email,
    subject: "Your Hamdail Real Estate password reset code",
    text: [
      `Use this code to reset your password: ${code}`,
      "",
      "This code expires in 10 minutes and can only be used once.",
      "If you did not request this, you can ignore this email.",
    ].join("\n"),
  });
}

export async function sendVerificationEmail({ email, verificationUrl }) {
  const safeUrl = verificationUrl.replace(/"/g, "&quot;");
  await sendEmail({
    to: email,
    subject: "Verify your Hamdail Real Estate email",
    text: [
      "Verify your email address by opening this link:",
      verificationUrl,
      "",
      "This link expires in 10 minutes and can only be used once.",
      "If you did not create this account, you can ignore this email.",
    ].join("\n"),
    html: [
      "<div style=\"font-family: Arial, sans-serif; line-height: 1.6; color: #17231f;\">",
      "<h2>Verify your Hamdail Real Estate email</h2>",
      "<p>Click the button below to verify your email address:</p>",
      `<p><a href="${safeUrl}" style="display:inline-block;padding:10px 18px;background:#145342;color:#fff;text-decoration:none;border-radius:6px;font-weight:bold;">Verify Email</a></p>`,
      `<p style="font-size:13px;color:#555;">Or open this link directly:<br/><a href="${safeUrl}">${verificationUrl}</a></p>`,
      "<p style=\"font-size:12px;color:#777;\">This link expires in 10 minutes and can only be used once. If you did not create this account, you can ignore this email.</p>",
      "</div>",
    ].join(""),
  });
}

export async function sendPaymentRequestEmail({
  recipients,
  buyerName,
  buyerEmail,
  propertyTitle,
  propertyIntent,
  amount,
  txRef,
  reviewUrl,
}) {
  await sendEmail({
    to: recipients,
    subject: `Demo payment request for ${propertyTitle}`,
    text: [
      `${buyerName} (${buyerEmail}) submitted a demo ${propertyIntent} request for "${propertyTitle}".`,
      `Amount shown: ETB ${Number(amount).toFixed(2)}.`,
      `Reference: ${txRef}`,
      "",
      "This is a demo request only. No money was collected or verified.",
      "Review the request in the admin dashboard:",
      reviewUrl,
    ].join("\n"),
  });
}
