import { randomUUID } from "node:crypto";
import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  ChapaApiError,
  initializeChapaPayment,
  isChapaConfigured,
  isChapaWebhookConfigured,
  verifyChapaPayment,
  verifyChapaWebhookSignature,
} from "../services/chapa.js";
import { sendPaymentRequestEmail } from "../utils/email.js";
import {
  calculatePaymentAmounts,
  VAT_RATE_PERCENT,
} from "../utils/paymentPricing.js";

const router = Router();
const transactionReferencePattern = /^property-[\da-f-]{36}$/i;

function paymentResponse(payment) {
  return {
    txRef: payment.txRef,
    propertyId: payment.propertyId,
    propertyTitle: payment.property.title,
    subtotal: Number(payment.subtotal),
    vatAmount: Number(payment.vatAmount),
    amount: Number(payment.amount),
    currency: payment.currency,
    status: payment.status,
    paymentMethod: payment.paymentMethod,
    intent: payment.intent,
  };
}

function moneyInCents(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0
    ? Math.round(amount * 100)
    : null;
}

async function reconcileChapaPayment(payment) {
  const verified = await verifyChapaPayment(payment.txRef);
  if (verified.tx_ref !== payment.txRef) {
    throw new ChapaApiError("Chapa could not verify this transaction.", 502);
  }

  const providerStatus = String(verified.status || "").toLowerCase();
  const amountMatches =
    moneyInCents(verified.amount) === moneyInCents(payment.amount);
  const currencyMatches =
    String(verified.currency || "").toUpperCase() === payment.currency;

  if (providerStatus === "success" && (!amountMatches || !currencyMatches)) {
    throw new ChapaApiError(
      "The verified payment does not match this listing.",
      502,
    );
  }

  const nextStatus =
    providerStatus === "success"
      ? "succeeded"
      : ["failed", "cancelled", "canceled"].includes(providerStatus)
        ? "failed"
        : "pending";

  if (nextStatus !== payment.status) {
    await prisma.$transaction(async (transaction) => {
      const updated = await transaction.payment.updateMany({
        where: { txRef: payment.txRef, status: "pending" },
        data: { status: nextStatus },
      });
      if (updated.count !== 1) return;

      if (nextStatus === "succeeded") {
        await transaction.property.updateMany({
          where: { id: payment.propertyId, status: { in: ["pending", "sale", "rent", "active"] } },
          data: { status: payment.intent === "rent" ? "rented" : "sold" },
        });
      } else if (nextStatus === "failed") {
        await transaction.property.updateMany({
          where: { id: payment.propertyId, status: "pending" },
          data: { status: payment.previousPropertyStatus || payment.intent },
        });
      }
    });
  }

  return prisma.payment.findUnique({
    where: { txRef: payment.txRef },
    include: { property: { select: { title: true } } },
  });
}

router.get("/config", (req, res) => {
  res.json({
    chapaEnabled: isChapaConfigured(),
    vatRatePercent: VAT_RATE_PERCENT,
    currency: "ETB",
  });
});

router.post("/webhook", async (req, res) => {
  if (!isChapaConfigured() || !isChapaWebhookConfigured()) {
    return res.status(503).json({ message: "Chapa webhook is not configured." });
  }

  const signature =
    req.get("Chapa-Signature") || req.get("x-chapa-signature") || "";
  if (!verifyChapaWebhookSignature(req.rawBody, signature)) {
    return res.status(401).json({ message: "Invalid webhook signature." });
  }

  const txRef = String(req.body?.tx_ref || req.body?.trx_ref || "").trim();
  if (!transactionReferencePattern.test(txRef)) {
    return res.status(400).json({ message: "Invalid transaction reference." });
  }

  const payment = await prisma.payment.findFirst({
    where: { txRef, paymentMethod: "chapa" },
    include: { property: { select: { title: true } } },
  });
  if (!payment) {
    return res.status(404).json({ message: "Payment not found." });
  }
  if (payment.status !== "pending") {
    return res.json({ received: true, status: payment.status });
  }

  try {
    const updated = await reconcileChapaPayment(payment);
    return res.json({ received: true, status: updated?.status || payment.status });
  } catch (error) {
    if (error instanceof ChapaApiError) {
      return res.status(error.status).json({ message: error.message });
    }
    throw error;
  }
});

router.post("/request", requireAuth, requireRole("buyer"), async (req, res) => {
  const propertyId = String(req.body?.propertyId || "").trim();
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(propertyId)) {
    return res.status(400).json({ message: "A valid property ID is required." });
  }

  const recipients = await prisma.user.findMany({
    where: { role: "admin", status: "active" },
    select: { email: true },
  });
  if (recipients.length === 0) {
    return res.status(503).json({
      message: "No active admin is available to review payment requests.",
    });
  }

  const outcome = await prisma.$transaction(async (transaction) => {
    const property = await transaction.property.findUnique({
      where: { id: propertyId },
      select: {
        id: true,
        title: true,
        price: true,
        status: true,
        listingIntent: true,
        isVerified: true,
        sellerId: true,
      },
    });
    if (!property) return { error: "not-found" };
    if (
      !property.isVerified ||
      !["sale", "rent", "active"].includes(property.status)
    ) {
      return { error: "unavailable" };
    }
    if (property.sellerId === req.user.id) return { error: "own-listing" };
    const intent = property.listingIntent;
    if (!["sale", "rent"].includes(intent)) {
      return { error: "unavailable" };
    }

    const amounts = calculatePaymentAmounts(property.price);
    if (!amounts || moneyInCents(amounts.amount) === null) {
      return { error: "invalid-amount" };
    }

    const reserved = await transaction.property.updateMany({
      where: {
        id: property.id,
        status: property.status,
        isVerified: true,
      },
      data: { status: "pending" },
    });
    if (reserved.count !== 1) return { error: "unavailable" };

    const payment = await transaction.payment.create({
      data: {
        txRef: `demo-${randomUUID()}`,
        userId: req.user.id,
        propertyId: property.id,
        ...amounts,
        currency: "ETB",
        status: "awaiting_approval",
        paymentMethod: "demo_manual",
        intent,
        previousPropertyStatus: property.status,
      },
      include: { property: { select: { title: true } } },
    });
    return { payment };
  });

  if (outcome.error === "not-found") {
    return res.status(404).json({ message: "Property not found." });
  }
  if (outcome.error === "own-listing") {
    return res.status(403).json({ message: "You cannot request payment for your own listing." });
  }
  if (outcome.error === "invalid-amount") {
    return res.status(400).json({ message: "This property has an invalid payment amount." });
  }
  if (outcome.error === "unavailable") {
    return res.status(409).json({ message: "This property is not available for a payment request." });
  }

  const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")[0]
    .trim();
  try {
    await sendPaymentRequestEmail({
      recipients: recipients.map(({ email }) => email),
      buyerName: req.user.name,
      buyerEmail: req.user.email,
      propertyTitle: outcome.payment.property.title,
      propertyIntent: outcome.payment.intent,
      amount: outcome.payment.amount,
      txRef: outcome.payment.txRef,
      reviewUrl: new URL("/admin/payments", frontendUrl).toString(),
    });
  } catch (error) {
    console.error("Payment request email failed:", error);
    await prisma.$transaction([
      prisma.payment.update({
        where: { id: outcome.payment.id },
        data: { status: "failed" },
      }),
      prisma.property.updateMany({
        where: { id: outcome.payment.propertyId, status: "pending" },
        data: { status: outcome.payment.intent },
      }),
    ]);
    return res.status(503).json({
      message: "The admin could not be notified, so the demo request was not submitted. Please try again later.",
    });
  }

  return res.status(201).json({ payment: paymentResponse(outcome.payment) });
});

router.get("/history", requireAuth, requireRole("buyer", "seller", "agent"), async (req, res) => {
  const where =
    req.user.role === "buyer"
      ? { userId: req.user.id }
      : { property: { sellerId: req.user.id } };
  const payments = await prisma.payment.findMany({
    where,
    include: {
      user: { select: { name: true } },
      property: {
        select: {
          id: true,
          title: true,
          city: true,
          area: true,
          status: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return res.json({
    payments: payments.map((payment) => ({
      ...paymentResponse(payment),
      id: payment.id,
      createdAt: payment.createdAt,
      property: payment.property,
      buyerName: req.user.role === "buyer" ? undefined : payment.user.name,
    })),
  });
});

router.get("/admin/requests", requireAuth, requireRole("admin"), async (req, res) => {
  const status = String(req.query.status || "awaiting_approval");
  const allowedStatuses = ["awaiting_approval", "approved", "rejected", "all"];
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ message: "Invalid payment request status." });
  }

  const payments = await prisma.payment.findMany({
    where: {
      paymentMethod: "demo_manual",
      ...(status === "all" ? {} : { status }),
    },
    include: {
      user: { select: { name: true, email: true } },
      property: {
        select: {
          id: true,
          title: true,
          city: true,
          area: true,
          status: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return res.json({
    payments: payments.map((payment) => ({
      ...paymentResponse(payment),
      id: payment.id,
      createdAt: payment.createdAt,
      buyer: payment.user,
      property: payment.property,
    })),
  });
});

router.patch("/admin/:txRef/review", requireAuth, requireRole("admin"), async (req, res) => {
  const decision = String(req.body?.decision || "").toLowerCase();
  if (!["approve", "reject"].includes(decision)) {
    return res.status(400).json({ message: "Decision must be approve or reject." });
  }

  const outcome = await prisma.$transaction(async (transaction) => {
    const payment = await transaction.payment.findFirst({
      where: {
        txRef: req.params.txRef,
        paymentMethod: "demo_manual",
        status: "awaiting_approval",
      },
      include: { property: { select: { id: true, status: true } } },
    });
    if (!payment) return { error: "not-pending" };

    const propertyStatus =
      decision === "approve"
        ? payment.intent === "rent" ? "rented" : "sold"
        : payment.previousPropertyStatus || payment.intent;
    const propertyUpdate = await transaction.property.updateMany({
      where: { id: payment.propertyId, status: "pending" },
      data: { status: propertyStatus },
    });
    if (propertyUpdate.count !== 1) return { error: "property-changed" };

    const paymentUpdate = await transaction.payment.updateMany({
      where: {
        id: payment.id,
        paymentMethod: "demo_manual",
        status: "awaiting_approval",
      },
      data: { status: decision === "approve" ? "approved" : "rejected" },
    });
    if (paymentUpdate.count !== 1) throw new Error("Payment request review lost its pending state.");

    return {
      payment: await transaction.payment.findUnique({
        where: { id: payment.id },
        include: { property: { select: { title: true } } },
      }),
    };
  });

  if (outcome.error === "not-pending") {
    return res.status(404).json({ message: "Pending demo payment request not found." });
  }
  if (outcome.error === "property-changed") {
    return res.status(409).json({ message: "The listing changed and this request cannot be reviewed." });
  }
  return res.json({ payment: paymentResponse(outcome.payment) });
});

router.get("/:txRef", requireAuth, requireRole("buyer"), async (req, res) => {
  const payment = await prisma.payment.findFirst({
    where: {
      txRef: req.params.txRef,
      userId: req.user.id,
      paymentMethod: "demo_manual",
    },
    include: { property: { select: { title: true } } },
  });
  if (!payment) return res.status(404).json({ message: "Payment request not found." });
  return res.json({ payment: paymentResponse(payment) });
});

router.post(
  "/initialize",
  requireAuth,
  requireRole("buyer"),
  async (req, res) => {
    if (!isChapaConfigured()) {
      return res.status(503).json({
        message:
          "Chapa is not configured. Set CHAPA_SECRET_KEY in backend/.env, then restart the backend.",
      });
    }

    const propertyId = String(req.body?.propertyId || "").trim();
    if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(propertyId)) {
      return res
        .status(400)
        .json({ message: "A valid property ID is required." });
    }

    const outcome = await prisma.$transaction(async (transaction) => {
      const property = await transaction.property.findUnique({
        where: { id: propertyId },
        select: {
          id: true,
          title: true,
          price: true,
          status: true,
          listingIntent: true,
          isVerified: true,
          sellerId: true,
        },
      });
      if (!property) return { error: "not-found" };
      if (
        !property.isVerified ||
        !["sale", "rent", "active"].includes(property.status) ||
        !["sale", "rent"].includes(property.listingIntent)
      ) {
        return { error: "unavailable" };
      }
      if (property.sellerId === req.user.id) return { error: "own-listing" };

      const amounts = calculatePaymentAmounts(property.price);
      if (!amounts || moneyInCents(amounts.amount) === null) {
        return { error: "invalid-amount" };
      }

      const txRef = `property-${randomUUID()}`;
      const payment = await transaction.payment.create({
        data: {
          txRef,
          userId: req.user.id,
          propertyId: property.id,
          ...amounts,
          currency: "ETB",
          paymentMethod: "chapa",
          intent: property.listingIntent,
          previousPropertyStatus: property.status,
        },
        include: { property: { select: { title: true } } },
      });

      return { property, payment };
    });

    if (outcome.error === "not-found") {
      return res.status(404).json({ message: "Property not found." });
    }
    if (outcome.error === "own-listing") {
      return res.status(403).json({ message: "You cannot pay for your own listing." });
    }
    if (outcome.error === "invalid-amount") {
      return res.status(400).json({ message: "This property has an invalid payment amount." });
    }
    if (outcome.error === "unavailable") {
      return res.status(409).json({ message: "This property is not available for payment." });
    }

    const { property, payment } = outcome;
    const nameParts = req.user.name.trim().split(/\s+/).filter(Boolean);
    const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173")
      .split(",")[0]
      .trim();
    const returnUrl = new URL("/payment/return", frontendUrl);
    returnUrl.searchParams.set("tx_ref", payment.txRef);

    const payload = {
      amount: Number(payment.amount).toFixed(2),
      currency: payment.currency,
      email: req.user.email,
      first_name: nameParts[0] || req.user.email,
      last_name: nameParts.slice(1).join(" ") || nameParts[0] || "Buyer",
      tx_ref: payment.txRef,
      return_url: returnUrl.toString(),
      customization: {
        title: "Hamdail Property",
        description: property.title.slice(0, 100),
      },
    };

    const backendUrl = process.env.BACKEND_URL?.trim();
    if (backendUrl) {
      payload.callback_url = new URL("/api/payments/webhook", backendUrl).toString();
    }

    let checkoutUrl;
    try {
      checkoutUrl = await initializeChapaPayment(payload);
    } catch (error) {
      await prisma.payment.update({
        where: { txRef: payment.txRef },
        data: { status: "failed" },
      });
      if (error instanceof ChapaApiError) {
        return res.status(error.status).json({ message: error.message });
      }
      throw error;
    }

    return res.status(201).json({ checkoutUrl, txRef: payment.txRef });
  },
);

router.post("/verify", requireAuth, requireRole("buyer"), async (req, res) => {
  const txRef = String(req.body?.tx_ref || "").trim();
  if (!transactionReferencePattern.test(txRef)) {
    return res
      .status(400)
      .json({ message: "A valid transaction reference is required." });
  }

  const payment = await prisma.payment.findFirst({
    where: { txRef, userId: req.user.id },
    include: { property: { select: { title: true } } },
  });
  if (!payment) {
    return res.status(404).json({ message: "Payment not found." });
  }
  if (payment.paymentMethod !== "chapa") {
    return res.status(409).json({
      message: "Demo requests are reviewed by an admin, not Chapa.",
    });
  }
  if (payment.status !== "pending") {
    return res.json({ payment: paymentResponse(payment) });
  }

  try {
    const updatedPayment = await reconcileChapaPayment(payment);
    return res.json({ payment: paymentResponse(updatedPayment) });
  } catch (error) {
    if (error instanceof ChapaApiError) {
      return res.status(error.status).json({ message: error.message });
    }
    throw error;
  }
});

export default router;
