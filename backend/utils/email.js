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
    replyTo: transporter.from,
    to,
    subject,
    text,
    html,
  });
}

export async function sendAuthCodeEmail({ email, code, resetUrl }) {
  const safeResetUrl = resetUrl ? resetUrl.replace(/"/g, "&quot;") : "";
  await sendEmail({
    to: email,
    subject: "Reset your Hamdail Real Estate password",
    text: [
      `Use this 6-digit code to reset your password: ${code}`,
      ...(resetUrl ? ["", "Or open this link directly:", resetUrl] : []),
      "",
      "This code expires in 10 minutes and can only be used once.",
      "If you did not request this, you can safely ignore this email.",
    ].join("\n"),
    html: [
      "<div style=\"font-family: Arial, sans-serif; line-height: 1.6; color: #17231f; max-width: 560px; margin: 0 auto;\">",
      "<h2 style=\"color: #145342; margin-bottom: 12px;\">Reset your Hamdail Real Estate password</h2>",
      "<p>Use this 6-digit code to reset your password:</p>",
      `<p style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #0d3b2e; background: #eef2f0; display: inline-block; padding: 10px 20px; border-radius: 8px; margin: 12px 0;">${code}</p>`,
      ...(safeResetUrl
        ? [
            `<p style="margin: 20px 0;"><a href="${safeResetUrl}" style="display:inline-block;padding:12px 20px;background:#145342;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:bold;">Open Reset Password Page</a></p>`,
            `<p style="font-size:13px;color:#475569;">Or copy this link into your browser:<br/><a href="${safeResetUrl}" style="color:#145342;">${resetUrl}</a></p>`,
          ]
        : []),
      "<p style=\"font-size:12px;color:#64748b;margin-top:24px;\">This code expires in 10 minutes and can only be used once. If you did not request a password reset, you can safely ignore this email.</p>",
      "</div>",
    ].join(""),
  });
}

export async function sendVerificationEmail({ email, verificationUrl }) {
  const safeUrl = verificationUrl.replace(/"/g, "&quot;");
  await sendEmail({
    to: email,
    subject: "Verify your Hamdail Real Estate account",
    text: [
      "Welcome to Hamdail Real Estate.",
      "",
      "Please verify your email address by opening this link:",
      verificationUrl,
      "",
      "This link expires in 10 minutes and can only be used once.",
      "If you did not create this account, you can safely ignore this email.",
    ].join("\n"),
    html: [
      "<div style=\"font-family: Arial, sans-serif; line-height: 1.6; color: #17231f; max-width: 560px; margin: 0 auto;\">",
      "<h2 style=\"color: #145342; margin-bottom: 12px;\">Verify your Hamdail Real Estate account</h2>",
      "<p>Welcome to Hamdail Real Estate. Click the button below to confirm your email address:</p>",
      `<p style="margin: 24px 0;"><a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#145342;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:bold;">Verify email address</a></p>`,
      `<p style="font-size:13px;color:#475569;">If the button does not work, copy and paste this link into your browser:<br/><a href="${safeUrl}" style="color:#145342;">${verificationUrl}</a></p>`,
      "<p style=\"font-size:12px;color:#64748b;margin-top:24px;\">This link expires in 10 minutes and can only be used once. If you did not create this account, you can safely ignore this email.</p>",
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
