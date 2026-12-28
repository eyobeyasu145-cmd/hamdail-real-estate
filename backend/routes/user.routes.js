import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { profileImage, resolveUploadedUrl } from "../middleware/uploads.js";
import { normalizePhoneNumber, publicUser } from "../middleware/validation.js";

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

export default router;
