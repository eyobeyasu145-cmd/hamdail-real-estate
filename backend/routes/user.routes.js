import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { profileImage, resolveUploadedUrl } from "../middleware/uploads.js";
import { normalizePhoneNumber, publicUser } from "../middleware/validation.js";
import { passwordPolicyError } from "../utils/authSecurity.js";

const router = Router();

router.get("/profile", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.put("/profile", requireAuth, profileImage, async (req, res) => {
  const name = String(req.body.name ?? "").trim();
  if (!name || name.length > 120) {
    return res.status(400).json({ message: "Enter a name up to 120 characters." });
  }

  const rawPhone = String(req.body.phone || "").trim();
  let phone = null;
  if (rawPhone) {
    try {
      phone = normalizePhoneNumber(rawPhone);
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
  }

  const profilePic = req.file
    ? await resolveUploadedUrl(req, req.file, { folder: "profiles" })
    : req.body.removeProfilePic === "true"
      ? null
      : req.user.profilePic;
  const address = String(req.body.address || "").trim() || null;

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: { name, phone, address, profilePic },
  });
  return res.json({ success: true, user: publicUser(user) });
});

router.post("/change-password", requireAuth, async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || "");
  const newPassword = String(req.body?.newPassword || "");

  if (!currentPassword) {
    return res.status(400).json({ message: "Enter your current password." });
  }
  const policyError = passwordPolicyError(newPassword);
  if (policyError) {
    return res.status(400).json({ message: policyError });
  }

  const record = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, passwordHash: true, role: true, tokenVersion: true },
  });
  if (!record) {
    return res.status(404).json({ message: "Account not found." });
  }

  const matches = await bcrypt.compare(currentPassword, record.passwordHash);
  if (!matches) {
    return res.status(400).json({ message: "Your current password is incorrect." });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const updated = await prisma.user.update({
    where: { id: record.id },
    data: { passwordHash, tokenVersion: { increment: 1 } },
  });
  const token = jwt.sign(
    { sub: updated.id, ver: updated.tokenVersion },
    process.env.JWT_SECRET?.trim(),
    { expiresIn: "7d" },
  );

  return res.json({
    success: true,
    token,
    user: publicUser(updated),
    message: "Your password has been updated.",
  });
});

export default router;
