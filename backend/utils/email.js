import nodemailer from "nodemailer";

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

export async function sendAuthCodeEmail({ email, code }) {
  if (!transporter) transporter = createTransporter();

  await transporter.client.sendMail({
    from: transporter.from,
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
  if (!transporter) transporter = createTransporter();

  await transporter.client.sendMail({
    from: transporter.from,
    to: email,
    subject: "Verify your Hamdail Real Estate email",
    text: [
      "Verify your email address by opening this link:",
      verificationUrl,
      "",
      "This link expires in 10 minutes and can only be used once.",
      "If you did not create this account, you can ignore this email.",
    ].join("\n"),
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
  if (!transporter) transporter = createTransporter();

  await transporter.client.sendMail({
    from: transporter.from,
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
