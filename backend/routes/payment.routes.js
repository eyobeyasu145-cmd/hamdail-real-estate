import { randomUUID } from "node:crypto";
import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  ChapaApiError,
  initializeChapaPayment,
  isChapaConfigured,
  verifyChapaPayment,
} from "../services/chapa.js";
import { calculatePaymentAmounts } from "../utils/paymentPricing.js";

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
  };
}

function moneyInCents(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0
    ? Math.round(amount * 100)
    : null;
}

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

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: {
        id: true,
        title: true,
        price: true,
        status: true,
        sellerId: true,
      },
    });
    if (!property) {
      return res.status(404).json({ message: "Property not found." });
    }
    if (!["sale", "rent"].includes(property.status)) {
      return res
        .status(409)
        .json({ message: "This property is not available for payment." });
    }
    if (property.sellerId === req.user.id) {
      return res
        .status(403)
        .json({ message: "You cannot pay for your own listing." });
    }

    const amounts = calculatePaymentAmounts(property.price);
    if (!amounts || moneyInCents(amounts.amount) === null) {
      return res
        .status(400)
        .json({ message: "This property has an invalid payment amount." });
    }

    const txRef = `property-${randomUUID()}`;
    const payment = await prisma.payment.create({
      data: {
        txRef,
        userId: req.user.id,
        propertyId: property.id,
        ...amounts,
        currency: "ETB",
      },
      include: { property: { select: { title: true } } },
    });

    const nameParts = req.user.name.trim().split(/\s+/).filter(Boolean);
    const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173")
      .split(",")[0]
      .trim();
    const returnUrl = new URL("/payment/return", frontendUrl);
    returnUrl.searchParams.set("tx_ref", txRef);

    let checkoutUrl;
    try {
      checkoutUrl = await initializeChapaPayment({
        amount: Number(payment.amount).toFixed(2),
        currency: payment.currency,
        email: req.user.email,
        first_name: nameParts[0] || req.user.email,
        last_name: nameParts.slice(1).join(" ") || nameParts[0] || "Buyer",
        tx_ref: txRef,
        return_url: returnUrl.toString(),
        customization: {
          title: "Property payment",
          description: property.title.slice(0, 100),
        },
      });
    } catch (error) {
      await prisma.payment.update({
        where: { txRef },
        data: { status: "failed" },
      });
      if (error instanceof ChapaApiError) {
        return res.status(error.status).json({ message: error.message });
      }
      throw error;
    }

    return res.status(201).json({ checkoutUrl, txRef });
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
  if (payment.status !== "pending") {
    return res.json({ payment: paymentResponse(payment) });
  }

  let verified;
  try {
    verified = await verifyChapaPayment(txRef);
  } catch (error) {
    if (error instanceof ChapaApiError) {
      return res.status(error.status).json({ message: error.message });
    }
    throw error;
  }

  if (verified.tx_ref !== txRef) {
    return res
      .status(502)
      .json({ message: "Chapa could not verify this transaction." });
  }

  const providerStatus = String(verified.status || "").toLowerCase();
  const amountMatches =
    moneyInCents(verified.amount) === moneyInCents(payment.amount);
  const currencyMatches =
    String(verified.currency || "").toUpperCase() === payment.currency;

  if (providerStatus === "success" && (!amountMatches || !currencyMatches)) {
    return res
      .status(502)
      .json({ message: "The verified payment does not match this listing." });
  }

  const status =
    providerStatus === "success"
      ? "succeeded"
      : ["failed", "cancelled", "canceled"].includes(providerStatus)
        ? "failed"
        : "pending";
  if (status !== payment.status) {
    await prisma.payment.updateMany({
      where: { txRef, status: "pending" },
      data: { status },
    });
  }
  const updatedPayment = await prisma.payment.findUnique({
    where: { txRef },
    include: { property: { select: { title: true } } },
  });

  return res.json({ payment: paymentResponse(updatedPayment) });
});

export default router;
