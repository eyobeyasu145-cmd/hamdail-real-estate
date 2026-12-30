import { Router } from "express";
import path from "node:path";
import { prisma } from "../db.js";
import { optionalAuth, requireAuth, requireRole } from "../middleware/auth.js";
import {
  privateUploadRoot,
  propertyImages,
  propertySubmissionFiles,
  resolveUploadedUrl,
} from "../middleware/uploads.js";
import {
  parseOptionalNumber,
  parseStringArray,
  publicProperty,
} from "../middleware/validation.js";

const router = Router();
const selectableStatuses = new Set(["sale", "rent", "sold", "rented", "active", "pending"]);
const publicStatuses = ["sale", "rent", "active"];
const propertyWithSeller = {
  seller: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      profilePic: true,
      role: true,
    },
  },
};
const serviceCity = "Dire Dawa";

async function uploadedImageUrls(req) {
  return Promise.all(
    (req.files || []).map((file) =>
      resolveUploadedUrl(req, file, { folder: "properties" }),
    ),
  );
}

function parsePropertyBody(body, { create = false } = {}) {
  const data = {};
  const required = ["title", "description", "city", "area", "pincode", "propertyType"];

  for (const field of required) {
    const value = String(body[field] ?? "").trim();
    if ((create || body[field] !== undefined) && !value) {
      throw new Error(`${field} is required.`);
    }
    if (body[field] !== undefined) {
      if (field === "city" && value.toLowerCase() !== serviceCity.toLowerCase()) {
        throw new Error(`Hamdail Real Estate currently serves ${serviceCity} only.`);
      }
      data[field] = field === "city" ? serviceCity : value;
    }
  }

  if (body.price !== undefined) {
    data.price = parseOptionalNumber(body.price, "price");
    if (data.price === null || data.price <= 0) throw new Error("Price must be greater than zero.");
  } else if (create) {
    throw new Error("price is required.");
  }
  for (const field of ["securityDeposit", "maintenance"]) {
    if (body[field] !== undefined) {
      data[field] = parseOptionalNumber(body[field], field);
      if (data[field] !== null && data[field] < 0) {
        throw new Error(`${field} cannot be negative.`);
      }
    }
  }

  if (body.bathrooms !== undefined) {
    data.bathrooms = parseOptionalNumber(body.bathrooms, "bathrooms", { integer: true });
  }
  if (body.areaSize !== undefined || body.areaSqm !== undefined) {
    data.areaSize = parseOptionalNumber(
      body.areaSize !== undefined && String(body.areaSize).trim() !== "" ? body.areaSize : body.areaSqm,
      "areaSize",
    );
  }
  const widthNum = body.width !== undefined ? parseOptionalNumber(body.width, "width") : null;
  const lengthNum = body.length !== undefined ? parseOptionalNumber(body.length, "length") : null;
  if (widthNum && lengthNum && (!data.areaSize || data.areaSize <= 0)) {
    data.areaSize = Number((widthNum * lengthNum).toFixed(2));
  }
  for (const field of ["bhk", "furnishing"]) {
    if (body[field] !== undefined) data[field] = String(body[field]).trim() || null;
  }
  for (const field of ["subcity", "locality", "streetAddress", "fullAddress", "buildingStructure"]) {
    if (body[field] !== undefined) data[field] = String(body[field]).trim() || null;
  }
  for (const field of ["bedrooms", "floors", "yearBuilt"]) {
    if (body[field] !== undefined) {
      data[field] = parseOptionalNumber(body[field], field, { integer: true });
    }
  }
  for (const field of ["latitude", "longitude"]) {
    if (body[field] !== undefined) data[field] = parseOptionalNumber(body[field], field);
  }
  for (const field of ["parking", "garden", "compound", "balcony", "kitchen", "livingRoom", "waterAvailable", "electricityAvailable"]) {
    if (body[field] !== undefined) data[field] = String(body[field]).toLowerCase() === "true";
  }
  if (body.amenities !== undefined) {
    data.amenities = parseStringArray(body.amenities, "amenities");
  }
  const extraAmenities = [];
  for (const [field, label] of [
    ["wifi", "Wi-Fi"],
    ["ac", "Air Conditioning"],
    ["generator", "Backup Generator / Solar"],
    ["roadAccess", "Road Access"],
  ]) {
    if (String(body[field] || "").toLowerCase() === "true") extraAmenities.push(label);
  }
  if (widthNum && lengthNum) {
    extraAmenities.push(`${widthNum}m × ${lengthNum}m`);
  }
  if (extraAmenities.length > 0) {
    const base = Array.isArray(data.amenities) ? data.amenities : [];
    data.amenities = Array.from(new Set([...base, ...extraAmenities]));
  }
  if (body.status !== undefined) {
    const status = String(body.status).toLowerCase();
    if (!selectableStatuses.has(status)) throw new Error("Invalid property status.");
    data.status = status;
    if (["sale", "rent"].includes(status)) data.listingIntent = status;
  }

  return data;
}

async function requirePropertyOwner(req, res, next) {
  const property = await prisma.property.findUnique({
    where: { id: req.params.id },
    select: { id: true, sellerId: true, images: true, status: true },
  });
  if (!property) return res.status(404).json({ message: "Property not found." });
  if (req.user.role !== "admin" && property.sellerId !== req.user.id) {
    return res.status(403).json({ message: "You may only edit your own listings." });
  }
  req.property = property;
  return next();
}

router.get("/", optionalAuth, async (req, res) => {
  const where = { city: { equals: serviceCity, mode: "insensitive" } };
  if (["seller", "agent"].includes(req.user?.role)) {
    where.sellerId = req.user.id;
  } else if (req.user?.role !== "admin") {
    where.status = { in: publicStatuses };
    where.isVerified = true;
  }

  for (const field of ["city", "area", "propertyType", "bhk", "furnishing"]) {
    if (!req.query[field]) continue;
    if (["propertyType", "bhk", "furnishing"].includes(field)) {
      const filters = String(req.query[field]).split(",").map((item) => item.trim()).filter(Boolean);
      if (filters.length) where[field] = { in: filters };
    } else if (field === "city") {
      where.AND = [
        { city: { contains: String(req.query.city), mode: "insensitive" } },
      ];
    } else {
      where[field] = {
        contains: String(req.query[field]),
        mode: "insensitive",
      };
    }
  }

  if (req.query.status && req.query.status !== "all") {
    const status = String(req.query.status).toLowerCase();
    if (!selectableStatuses.has(status)) {
      return res.status(400).json({ message: "Invalid property status." });
    }
    if (where.status && !publicStatuses.includes(status)) {
      return res.json({ success: true, count: 0, properties: [] });
    }
    if (["sale", "rent"].includes(status)) {
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { status },
            { status: "active", listingIntent: status },
          ],
        },
      ];
    } else {
      where.status = status;
    }
  }
  if (req.query.minPrice !== undefined) {
    let minPrice;
    try {
      minPrice = parseOptionalNumber(req.query.minPrice, "minPrice");
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
    if (minPrice === null || minPrice < 0) {
      return res.status(400).json({ message: "minPrice must be zero or more." });
    }
    where.price = { ...where.price, gte: minPrice };
  }
  if (req.query.maxPrice !== undefined) {
    let maxPrice;
    try {
      maxPrice = parseOptionalNumber(req.query.maxPrice, "maxPrice");
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
    if (maxPrice === null || maxPrice < 0) {
      return res.status(400).json({ message: "maxPrice must be zero or more." });
    }
    where.price = { ...where.price, lte: maxPrice };
  }
  if (req.query.amenities) {
    const amenities = String(req.query.amenities).split(",").map((item) => item.trim()).filter(Boolean);
    if (amenities.length) where.amenities = { hasEvery: amenities };
  }

  const orderBy = {
    priceLow: [{ price: "asc" }, { createdAt: "desc" }],
    priceHigh: [{ price: "desc" }, { createdAt: "desc" }],
    latest: { createdAt: "desc" },
  }[req.query.sort] || { createdAt: "desc" };
  const rows = await prisma.property.findMany({
    where,
    include: propertyWithSeller,
    orderBy,
    take: 200,
  });
  const properties = rows.map(publicProperty);
  return res.json({ success: true, count: properties.length, properties });
});

router.post("/", requireAuth, requireRole("seller", "agent", "admin"), propertyImages, async (req, res) => {
  let data;
  try {
    data = parsePropertyBody(req.body, { create: true });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }

  const images = await uploadedImageUrls(req);
  if (images.length === 0) return res.status(400).json({ message: "Upload at least one property image." });

  const isAdmin = req.user.role === "admin";
  const property = await prisma.property.create({
    data: {
      ...data,
      listingIntent: data.listingIntent || "sale",
      images,
      sellerId: req.user.id,
      isVerified: isAdmin,
      verificationStatus: isAdmin ? "PUBLISHED" : "SUBMITTED",
    },
    include: propertyWithSeller,
  });
  return res.status(201).json({ success: true, property: publicProperty(property) });
});

router.post("/:id/submit", requireAuth, requireRole("seller", "agent", "admin"), requirePropertyOwner, propertySubmissionFiles, async (req, res) => {
  const declarations = [
    req.body.declarationAccurate,
    req.body.declarationAuthorized,
    req.body.declarationDocuments,
    req.body.declarationReview,
  ].every((value) => String(value).toLowerCase() === "true");
  if (!declarations) {
    return res.status(400).json({ message: "All ownership declarations are required." });
  }

  const ownershipInfo = req.body.ownershipInfo
    ? (() => {
        try { return JSON.parse(req.body.ownershipInfo); } catch { return null; }
      })()
    : null;
  if (!ownershipInfo || !String(ownershipInfo.fullName || "").trim()) {
    return res.status(400).json({ message: "Owner full name is required." });
  }
  if (!req.files?.ownershipDocument) {
    return res.status(400).json({ message: "An ownership document is required." });
  }

  let floorPhotosMeta = [];
  try {
    floorPhotosMeta = req.body.floorPhotosMeta ? JSON.parse(req.body.floorPhotosMeta) : [];
  } catch {
    return res.status(400).json({ message: "Invalid floor photo metadata." });
  }

  try {
    const mediaRows = [];
    const addMedia = async (file, mediaType, category, floor = null, room = null, isPrimary = false) => {
      if (!file) return;
      const uploadedUrl = await resolveUploadedUrl(req, file, { folder: "properties" });
      mediaRows.push({
        propertyId: req.params.id,
        uploadedById: req.user.id,
        mediaType,
        category,
        floor,
        room,
        fileUrl: uploadedUrl,
        fileName: file.originalname,
        displayOrder: mediaRows.length,
        isPrimary,
      });
    };

    await addMedia(req.files.mainPhoto?.[0], "IMAGE", "MAIN", null, null, true);
    for (const file of req.files.exteriorPhotos || []) await addMedia(file, "IMAGE", "EXTERIOR");
    for (const file of req.files.additionalPhotos || []) await addMedia(file, "IMAGE", "ADDITIONAL");
    for (const [index, file] of (req.files.floorPlans || []).entries()) {
      await addMedia(file, "FLOOR_PLAN", "FLOOR_PLAN", floorPhotosMeta.floorPlans?.[index]?.floor || null);
    }
    await addMedia(req.files.propertyVideo?.[0], "VIDEO", "ADDITIONAL");

    const floorFiles = req.files.floorPhotos || [];
    for (const [index, file] of floorFiles.entries()) {
      const meta = floorPhotosMeta[index] || {};
      await addMedia(file, "IMAGE", "INTERIOR", meta.floor || null, meta.room || null);
    }

    const documentRows = [];
    const addDocument = async (file, documentType, referenceNumber = null) => {
      if (!file) return;
      const uploadedUrl = await resolveUploadedUrl(req, file, { isPrivate: true });
      documentRows.push({
        propertyId: req.params.id,
        uploadedById: req.user.id,
        documentType,
        fileUrl: uploadedUrl,
        fileName: file.originalname,
        referenceNumber,
      });
    };
    await addDocument(req.files.identityDocument?.[0], "IDENTITY", ownershipInfo.idNumber || null);
    await addDocument(req.files.ownershipDocument?.[0], "OWNERSHIP", ownershipInfo.propertyReferenceNumber || ownershipInfo.documentReferenceNumber || null);
    await addDocument(req.files.authorizationDocument?.[0], "AUTHORIZATION");
    await addDocument(req.files.companyDocument?.[0], "COMPANY", ownershipInfo.companyRegistrationNumber || null);

    const result = await prisma.$transaction(async (transaction) => {
      await transaction.property.update({
        where: { id: req.params.id },
        data: {
          verificationStatus: "SUBMITTED",
          isVerified: false,
          declarationsAccepted: true,
          ownershipInfo,
        },
      });

      await transaction.propertyVerification.upsert({
        where: { propertyId: req.params.id },
        create: { propertyId: req.params.id, status: "SUBMITTED", submittedAt: new Date() },
        update: { status: "SUBMITTED", reason: null, decision: null, reviewerId: null, decidedAt: null, submittedAt: new Date() },
      });

      if (mediaRows.length) await transaction.propertyMedia.createMany({ data: mediaRows });
      if (documentRows.length) await transaction.propertyDocument.createMany({ data: documentRows });

      return transaction.property.findUnique({
        where: { id: req.params.id },
        include: {
          ...propertyWithSeller,
          media: true,
          rooms: true,
          documents: true,
          verification: true,
        },
      });
    });

    return res.json({ success: true, property: publicProperty(result) });
  } catch (error) {
    console.error("Property submission failed:", error);
    return res.status(500).json({ message: "Could not submit the property for verification." });
  }
});

router.get("/verification/queue", requireAuth, requireRole("admin"), async (req, res) => {
  const status = String(req.query.status || "").toUpperCase();
  const statuses = ["SUBMITTED", "UNDER_REVIEW", "NEEDS_REVISION", "VERIFIED", "REJECTED", "PUBLISHED"];
  const where = status && statuses.includes(status) ? { verificationStatus: status } : {
    verificationStatus: { in: ["SUBMITTED", "UNDER_REVIEW", "NEEDS_REVISION", "VERIFIED", "REJECTED", "PUBLISHED"] },
  };
  const rows = await prisma.property.findMany({
    where,
    include: { ...propertyWithSeller, media: true, rooms: true, documents: true, verification: true },
    orderBy: { updatedAt: "desc" },
    take: 500,
  });
  return res.json({ success: true, properties: rows.map(publicProperty) });
});

router.get("/:id/documents/:documentId", requireAuth, requireRole("admin"), async (req, res) => {
  const document = await prisma.propertyDocument.findFirst({
    where: { id: req.params.documentId, propertyId: req.params.id },
  });
  if (!document) return res.status(404).json({ message: "Verification document not found." });
  const storedUrl = String(document.fileUrl || "");
  if (storedUrl.startsWith("https://")) {
    return res.redirect(storedUrl);
  }
  const filename = storedUrl.replace(/^private:/, "");
  if (!filename || filename.includes("/") || filename.includes("\\")) {
    return res.status(404).json({ message: "Verification document not found." });
  }
  return res.sendFile(path.join(privateUploadRoot, filename));
});

router.patch("/:id/verification", requireAuth, requireRole("admin"), async (req, res) => {
  const decision = String(req.body.decision || "").toLowerCase();
  if (!["approve", "verify", "request-more-information", "needs_revision", "reject", "publish"].includes(decision)) {
    return res.status(400).json({ message: "A valid verification decision is required." });
  }
  const reason = String(req.body.reason || "").trim();
  if (["request-more-information", "needs_revision", "reject"].includes(decision) && !reason) {
    return res.status(400).json({ message: "A reason is required for this decision." });
  }
  const existing = await prisma.property.findUnique({
    where: { id: req.params.id },
    select: { id: true },
  });
  if (!existing) return res.status(404).json({ message: "Property not found." });

  const updates = {
    approve: { isVerified: true, verificationStatus: "VERIFIED" },
    verify: { isVerified: true, verificationStatus: "VERIFIED" },
    publish: { isVerified: true, verificationStatus: "PUBLISHED", status: "active" },
    "request-more-information": { isVerified: false, verificationStatus: "NEEDS_REVISION" },
    needs_revision: { isVerified: false, verificationStatus: "NEEDS_REVISION" },
    reject: { isVerified: false, verificationStatus: "REJECTED" },
  }[decision];
  const [property] = await prisma.$transaction([
    prisma.property.update({
      where: { id: existing.id },
      data: updates,
    }),
    prisma.propertyVerification.upsert({
      where: { propertyId: existing.id },
      create: {
        propertyId: existing.id,
        status: updates.verificationStatus,
        reviewerId: req.user.id,
        decision,
        reason: reason || null,
        decidedAt: new Date(),
      },
      update: {
        status: updates.verificationStatus,
        reviewerId: req.user.id,
        decision,
        reason: reason || null,
        decidedAt: new Date(),
      },
    }),
  ]);
  const updated = await prisma.property.findUnique({
    where: { id: property.id },
    include: { ...propertyWithSeller, media: true, rooms: true, documents: true, verification: true },
  });
  return res.json({ success: true, property: publicProperty(updated) });
});

router.get("/:id", optionalAuth, async (req, res) => {
  const row = await prisma.property.findUnique({
    where: { id: req.params.id },
    include: { ...propertyWithSeller, media: true, rooms: true, documents: true, verification: true },
  });
  if (!row) return res.status(404).json({ message: "Property not found." });

  const isOwner = req.user?.id === row.sellerId;
  const canViewPrivate = isOwner || req.user?.role === "admin";
  if (!canViewPrivate && (!row.isVerified || !publicStatuses.includes(row.status))) {
    return res.status(404).json({ message: "Property not found." });
  }
  if (!canViewPrivate) {
    const updated = await prisma.property.update({
      where: { id: row.id },
      data: { views: { increment: 1 } },
      include: { ...propertyWithSeller, media: true, rooms: true, verification: true },
    });
    return res.json({ success: true, property: publicProperty(updated) });
  }

  return res.json({ success: true, property: publicProperty(row) });
});

router.put(
  "/:id",
  requireAuth,
  requireRole("seller", "agent", "admin"),
  requirePropertyOwner,
  propertyImages,
  async (req, res) => {
    if (["sold", "rented"].includes(req.property.status)) {
      return res.status(409).json({
        message: "Closed properties are kept as history and cannot be edited.",
      });
    }
    const pendingRequest = await prisma.payment.findFirst({
      where: {
        propertyId: req.property.id,
        paymentMethod: "demo_manual",
        status: "awaiting_approval",
      },
      select: { id: true },
    });
    if (pendingRequest) {
      return res.status(409).json({
        message: "This property cannot be edited while a payment request is under review.",
      });
    }

    let data;
    try {
      data = parsePropertyBody(req.body);
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }

    let images = req.property.images;
    if (req.body.existingImages !== undefined) {
      try {
        const requestedImages = JSON.parse(req.body.existingImages);
        if (!Array.isArray(requestedImages)) throw new Error();
        images = req.property.images.filter((image) => requestedImages.includes(image));
      } catch {
        return res.status(400).json({ message: "existingImages must be a valid JSON array." });
      }
    }
    images = [...images, ...(await uploadedImageUrls(req))];
    if (images.length > 10) return res.status(400).json({ message: "A listing can have at most 10 images." });
    if (images.length === 0) return res.status(400).json({ message: "A listing must have at least one image." });

    const property = await prisma.property.update({
      where: { id: req.property.id },
      data: {
        ...data,
        images,
        ...(req.user.role === "admin" ? {} : { isVerified: false }),
      },
      include: propertyWithSeller,
    });
    return res.json({ success: true, property: publicProperty(property) });
  },
);

router.delete("/:id", requireAuth, requireRole("seller", "agent", "admin"), async (req, res) => {
  const property = await prisma.property.findUnique({
    where: { id: req.params.id },
    select: {
      id: true,
      sellerId: true,
      status: true,
      _count: { select: { payments: true } },
    },
  });
  if (!property) return res.status(404).json({ message: "Property not found." });
  if (req.user.role !== "admin" && property.sellerId !== req.user.id) {
    return res.status(403).json({ message: "You may only delete your own listings." });
  }
  if (
    ["sold", "rented"].includes(property.status) ||
    property._count.payments > 0
  ) {
    return res.status(409).json({
      message: "Properties with closed status or payment history cannot be deleted.",
    });
  }

  await prisma.property.delete({ where: { id: property.id } });
  return res.json({ success: true, message: "Property deleted." });
});

export default router;
