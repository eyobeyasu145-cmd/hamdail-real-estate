import { Router } from "express";
import { prisma } from "../db.js";
import { optionalAuth } from "../middleware/auth.js";
import { normalizePhoneNumber } from "../middleware/validation.js";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post("/", optionalAuth, async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const message = String(req.body.message || "").trim();

  if (!name || name.length > 120) {
    return res.status(400).json({ message: "Enter your name (up to 120 characters)." });
  }
  if (!emailPattern.test(email) || email.length > 254) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  let phone;
  try {
    phone = normalizePhoneNumber(req.body.phone);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
  if (!message || message.length > 5000) {
    return res.status(400).json({ message: "Message is required and must be under 5000 characters." });
  }

  await prisma.contactMessage.create({
    data: { name, email, phone, message, role: req.user?.role || null },
  });
  return res.status(201).json({ success: true, message: "Message submitted successfully." });
});

export default router;
