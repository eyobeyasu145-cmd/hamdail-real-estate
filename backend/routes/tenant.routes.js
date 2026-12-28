import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  getAppointmentConflictWindow,
  getCurrentRentPeriod,
  parseDateOnly,
  parsePositiveAmount,
  parseText,
  rentDueDate,
} from "../utils/tenantWorkflows.js";

const router = Router();
const uuidPattern = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const activeLeaseWhere = { status: "active" };

function isUuid(value) {
  return typeof value === "string" && uuidPattern.test(value);
}

function includeProperty() {
  return {
    id: true,
    title: true,
    city: true,
    area: true,
    images: true,
    price: true,
    monthlyRent: true,
  };
}

router.get(
  "/dashboard",
  requireAuth,
  requireRole("buyer"),
  async (req, res) => {
    const [applications, leases, maintenanceRequests, appointments] =
      await Promise.all([
        prisma.rentalApplication.findMany({
          where: { tenantId: req.user.id },
          include: { property: { select: includeProperty() } },
          orderBy: { updatedAt: "desc" },
          take: 100,
        }),
        prisma.lease.findMany({
          where: { tenantId: req.user.id },
          include: {
            property: { select: includeProperty() },
            renewalRequests: { orderBy: { createdAt: "desc" } },
            rentRequests: { orderBy: { dueDate: "desc" } },
            maintenanceRequests: { orderBy: { createdAt: "desc" } },
            appointments: { orderBy: { scheduledAt: "asc" } },
          },
          orderBy: { endDate: "asc" },
          take: 100,
        }),
        prisma.maintenanceRequest.findMany({
          where: { tenantId: req.user.id },
          include: { lease: { include: { property: { select: includeProperty() } } } },
          orderBy: { createdAt: "desc" },
          take: 100,
        }),
        prisma.tenantAppointment.findMany({
          where: { tenantId: req.user.id },
          include: {
            property: { select: includeProperty() },
            lease: { include: { property: { select: includeProperty() } } },
          },
          orderBy: { scheduledAt: "asc" },
          take: 100,
        }),
      ]);

    return res.json({
      applications,
      leases,
      maintenanceRequests,
      appointments,
    });
  },
);

router.post(
  "/applications",
  requireAuth,
  requireRole("buyer"),
  async (req, res) => {
    const propertyId = String(req.body?.propertyId || "").trim();
    if (!isUuid(propertyId)) {
      return res.status(400).json({ message: "A valid property ID is required." });
    }

    const message = parseText(req.body?.message, { field: "message", max: 2000 });
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: {
        id: true,
        title: true,
        listingIntent: true,
        status: true,
        isVerified: true,
        sellerId: true,
      },
    });
    if (!property) return res.status(404).json({ message: "Property not found." });
    if (
      !property.isVerified ||
      property.listingIntent !== "rent" ||
      !["rent", "active"].includes(property.status)
    ) {
      return res.status(409).json({ message: "This rental listing is not available." });
    }
    if (property.sellerId === req.user.id) {
      return res.status(403).json({ message: "You cannot apply to your own listing." });
    }

    const existing = await prisma.rentalApplication.findUnique({
      where: {
        tenantId_propertyId: { tenantId: req.user.id, propertyId },
      },
    });
    if (existing && existing.status !== "rejected") {
      return res.status(409).json({
        message: "You already have an application for this rental.",
        application: existing,
      });
    }

    const application = existing
      ? await prisma.rentalApplication.update({
          where: { id: existing.id },
          data: {
            message,
            status: "pending",
            reviewerId: null,
            reviewNote: null,
            reviewedAt: null,
          },
          include: { property: { select: includeProperty() } },
        })
      : await prisma.rentalApplication.create({
          data: { tenantId: req.user.id, propertyId, message },
          include: { property: { select: includeProperty() } },
        });
    return res.status(201).json({ application });
  },
);

router.post(
  "/leases/:id/renewal-requests",
  requireAuth,
  requireRole("buyer"),
  async (req, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ message: "A valid lease ID is required." });
    }
    const requestedEndDate = parseDateOnly(req.body?.requestedEndDate);
    if (!requestedEndDate) {
      return res.status(400).json({ message: "Enter a valid requested lease end date." });
    }
    const message = parseText(req.body?.message, { field: "message", max: 2000 });
    const lease = await prisma.lease.findFirst({
      where: { id: req.params.id, tenantId: req.user.id, ...activeLeaseWhere },
      select: { id: true, endDate: true },
    });
    if (!lease) return res.status(404).json({ message: "Active lease not found." });
    if (requestedEndDate <= lease.endDate) {
      return res.status(400).json({
        message: "The requested end date must be later than the current lease end date.",
      });
    }

    const pending = await prisma.leaseRenewalRequest.findFirst({
      where: { leaseId: lease.id, status: "pending" },
      select: { id: true },
    });
    if (pending) {
      return res.status(409).json({ message: "A renewal request is already awaiting review." });
    }

    const renewalRequest = await prisma.leaseRenewalRequest.create({
      data: { leaseId: lease.id, requestedEndDate, message },
    });
    return res.status(201).json({ renewalRequest });
  },
);

router.post(
  "/leases/:id/rent-payment-requests",
  requireAuth,
  requireRole("buyer"),
  async (req, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ message: "A valid lease ID is required." });
    }
    const lease = await prisma.lease.findFirst({
      where: { id: req.params.id, tenantId: req.user.id, ...activeLeaseWhere },
      select: {
        id: true,
        startDate: true,
        endDate: true,
        monthlyRent: true,
        paymentDueDay: true,
      },
    });
    if (!lease) return res.status(404).json({ message: "Active lease not found." });

    const now = new Date();
    const today = parseDateOnly(now.toISOString().slice(0, 10));
    if (today < lease.startDate || today > lease.endDate) {
      return res.status(409).json({ message: "This lease is not active today." });
    }

    const periodKey = getCurrentRentPeriod(now);
    const periodStart = parseDateOnly(`${periodKey}-01`);
    const lastDay = new Date(`${periodKey}-01T00:00:00.000Z`);
    lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0);
    const periodEnd = parseDateOnly(lastDay.toISOString().slice(0, 10));
    if (periodEnd < lease.startDate || periodStart > lease.endDate) {
      return res.status(409).json({ message: "This lease is not active for the current rent period." });
    }

    const existing = await prisma.rentPaymentRequest.findUnique({
      where: { leaseId_periodKey: { leaseId: lease.id, periodKey } },
    });
    if (existing) {
      return res.status(409).json({
        message: "A rent request already exists for the current month.",
        rentRequest: existing,
      });
    }

    const calculatedDueDate = rentDueDate(periodKey, lease.paymentDueDay);
    const dueDate = calculatedDueDate < lease.startDate
      ? lease.startDate
      : calculatedDueDate;
    const rentRequest = await prisma.rentPaymentRequest.create({
      data: {
        leaseId: lease.id,
        tenantId: req.user.id,
        periodKey,
        amount: lease.monthlyRent,
        dueDate,
      },
    });
    return res.status(201).json({
      rentRequest,
      message: "Rent request submitted for admin review. No funds were collected.",
    });
  },
);

router.post(
  "/leases/:id/maintenance-requests",
  requireAuth,
  requireRole("buyer"),
  async (req, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ message: "A valid lease ID is required." });
    }
    const title = parseText(req.body?.title, {
      field: "title",
      min: 3,
      max: 160,
    });
    const description = parseText(req.body?.description, {
      field: "description",
      min: 5,
      max: 4000,
    });
    if (!title || !description) {
      return res.status(400).json({ message: "Enter a title and description for the maintenance request." });
    }
    const lease = await prisma.lease.findFirst({
      where: { id: req.params.id, tenantId: req.user.id, ...activeLeaseWhere },
      select: { id: true },
    });
    if (!lease) return res.status(404).json({ message: "Active lease not found." });

    const maintenanceRequest = await prisma.maintenanceRequest.create({
      data: { leaseId: lease.id, tenantId: req.user.id, title, description },
    });
    return res.status(201).json({ maintenanceRequest });
  },
);

router.post(
  "/appointments",
  requireAuth,
  requireRole("buyer"),
  async (req, res) => {
    const propertyId = String(req.body?.propertyId || "").trim() || null;
    const leaseId = String(req.body?.leaseId || "").trim() || null;
    if ((propertyId && !isUuid(propertyId)) || (leaseId && !isUuid(leaseId))) {
      return res.status(400).json({ message: "Enter a valid property or lease ID." });
    }
    if (Boolean(propertyId) === Boolean(leaseId)) {
      return res.status(400).json({ message: "Choose one rental property or active lease for the appointment." });
    }
    const scheduledAt = new Date(req.body?.scheduledAt);
    if (!req.body?.scheduledAt || !Number.isFinite(scheduledAt.getTime()) || scheduledAt <= new Date()) {
      return res.status(400).json({ message: "Choose an appointment time in the future." });
    }
    const purpose = parseText(req.body?.purpose, {
      field: "purpose",
      min: 5,
      max: 2000,
    });
    if (!purpose) return res.status(400).json({ message: "Describe the appointment purpose." });

    if (propertyId) {
      const property = await prisma.property.findFirst({
        where: {
          id: propertyId,
          isVerified: true,
          status: { in: ["sale", "rent", "active"] },
        },
        select: { id: true, sellerId: true },
      });
      if (!property) return res.status(404).json({ message: "Available property not found." });
      if (property.sellerId === req.user.id) {
        return res.status(403).json({ message: "You cannot book a viewing for your own listing." });
      }
    } else {
      const lease = await prisma.lease.findFirst({
        where: { id: leaseId, tenantId: req.user.id, ...activeLeaseWhere },
        select: { id: true },
      });
      if (!lease) return res.status(404).json({ message: "Active lease not found." });
    }

    const window = getAppointmentConflictWindow(scheduledAt);
    const conflict = await prisma.tenantAppointment.findFirst({
      where: {
        ...(propertyId ? { propertyId } : { leaseId }),
        status: { in: ["pending", "confirmed"] },
        scheduledAt: {
          gt: window.start,
          lt: window.end,
        },
      },
      select: { id: true, scheduledAt: true },
    });
    if (conflict) {
      return res.status(409).json({
        message: "This time slot conflicts with an existing appointment. Please choose a time at least 1 hour earlier or later.",
      });
    }

    const appointment = await prisma.tenantAppointment.create({
      data: {
        tenantId: req.user.id,
        propertyId,
        leaseId,
        scheduledAt,
        purpose,
      },
      include: { property: { select: includeProperty() } },
    });
    return res.status(201).json({
      appointment,
      message: "Viewing appointment requested. We will confirm it shortly.",
    });
  },
);

router.patch(
  "/appointments/:id/cancel",
  requireAuth,
  requireRole("buyer"),
  async (req, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ message: "Invalid appointment ID." });
    }
    const updated = await prisma.tenantAppointment.updateMany({
      where: {
        id: req.params.id,
        tenantId: req.user.id,
        status: { in: ["pending", "confirmed"] },
      },
      data: { status: "canceled" },
    });
    if (!updated.count) {
      return res.status(409).json({ message: "Appointment not found or cannot be canceled." });
    }
    return res.json({ message: "Appointment canceled." });
  },
);

router.get(
  "/owner/maintenance-requests",
  requireAuth,
  requireRole("seller", "agent", "admin"),
  async (req, res) => {
    const statusFilter = String(req.query.status || "all").toLowerCase();
    const allowedStatuses = ["pending", "in_progress", "resolved", "rejected"];
    const where = {
      ...(req.user.role === "admin" ? {} : { lease: { property: { sellerId: req.user.id } } }),
      ...(allowedStatuses.includes(statusFilter) ? { status: statusFilter } : {}),
    };

    const maintenanceRequests = await prisma.maintenanceRequest.findMany({
      where,
      include: {
        tenant: { select: { id: true, name: true, email: true, phone: true } },
        lease: { include: { property: { select: includeProperty() } } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return res.json({ maintenanceRequests });
  },
);

router.patch(
  "/owner/maintenance-requests/:id",
  requireAuth,
  requireRole("seller", "agent", "admin"),
  async (req, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ message: "Invalid maintenance request ID." });
    }
    const status = String(req.body?.status || "");
    if (!["in_progress", "resolved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Maintenance status is invalid." });
    }
    const reviewNote = parseText(req.body?.reviewNote, { field: "reviewNote", max: 2000 });

    const existing = await prisma.maintenanceRequest.findUnique({
      where: { id: req.params.id },
      include: { lease: { include: { property: { select: { sellerId: true } } } } },
    });
    if (!existing) {
      return res.status(404).json({ message: "Maintenance request not found." });
    }
    if (req.user.role !== "admin" && existing.lease?.property?.sellerId !== req.user.id) {
      return res.status(403).json({ message: "You may only manage maintenance requests for your own properties." });
    }

    const maintenanceRequest = await prisma.maintenanceRequest.update({
      where: { id: existing.id },
      data: {
        status,
        ...(reviewNote !== null ? { reviewNote } : {}),
        reviewerId: req.user.id,
        reviewedAt: new Date(),
      },
      include: {
        tenant: { select: { id: true, name: true, email: true, phone: true } },
        lease: { include: { property: { select: includeProperty() } } },
      },
    });
    return res.json({ maintenanceRequest, message: "Maintenance request updated." });
  },
);

router.get(
  "/admin/dashboard",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    const maintenanceStatus = String(req.query.maintenanceStatus || "").toLowerCase();
    const allowedMaintStatuses = ["pending", "in_progress", "resolved", "rejected"];
    const maintenanceWhere = allowedMaintStatuses.includes(maintenanceStatus)
      ? { status: maintenanceStatus }
      : maintenanceStatus === "all"
        ? {}
        : { status: { in: ["pending", "in_progress"] } };

    const [applications, renewals, rentRequests, maintenanceRequests, appointments] =
      await Promise.all([
        prisma.rentalApplication.findMany({
          where: { status: "pending" },
          include: {
            tenant: { select: { id: true, name: true, email: true, phone: true } },
            property: { select: includeProperty() },
          },
          orderBy: { createdAt: "asc" },
          take: 100,
        }),
        prisma.leaseRenewalRequest.findMany({
          where: { status: "pending" },
          include: {
            lease: {
              include: {
                tenant: { select: { id: true, name: true, email: true } },
                property: { select: includeProperty() },
              },
            },
          },
          orderBy: { createdAt: "asc" },
          take: 100,
        }),
        prisma.rentPaymentRequest.findMany({
          where: { status: "pending" },
          include: {
            tenant: { select: { id: true, name: true, email: true } },
            lease: { include: { property: { select: includeProperty() } } },
          },
          orderBy: { dueDate: "asc" },
          take: 100,
        }),
        prisma.maintenanceRequest.findMany({
          where: maintenanceWhere,
          include: {
            tenant: { select: { id: true, name: true, email: true, phone: true } },
            lease: { include: { property: { select: includeProperty() } } },
          },
          orderBy: { createdAt: "desc" },
          take: 100,
        }),
        prisma.tenantAppointment.findMany({
          where: { status: { in: ["pending", "confirmed"] } },
          include: {
            tenant: { select: { id: true, name: true, email: true } },
            property: { select: includeProperty() },
            lease: { include: { property: { select: includeProperty() } } },
          },
          orderBy: { scheduledAt: "asc" },
          take: 100,
        }),
      ]);

    return res.json({
      applications,
      renewals,
      rentRequests,
      maintenanceRequests,
      appointments,
    });
  },
);

router.patch(
  "/admin/applications/:id/review",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    if (!isUuid(req.params.id)) return res.status(400).json({ message: "Invalid application ID." });
    const decision = String(req.body?.decision || "");
    if (!["approve", "reject"].includes(decision)) {
      return res.status(400).json({ message: "Decision must be approve or reject." });
    }
    const reviewNote = parseText(req.body?.reviewNote, { field: "reviewNote", max: 2000 });

    if (decision === "reject") {
      const result = await prisma.rentalApplication.updateMany({
        where: { id: req.params.id, status: "pending" },
        data: {
          status: "rejected",
          reviewerId: req.user.id,
          reviewNote,
          reviewedAt: new Date(),
        },
      });
      if (!result.count) return res.status(409).json({ message: "Application not found or already reviewed." });
      return res.json({ message: "Rental application rejected." });
    }

    const startDate = parseDateOnly(req.body?.startDate);
    const endDate = parseDateOnly(req.body?.endDate);
    const monthlyRent = parsePositiveAmount(req.body?.monthlyRent);
    const paymentDueDay = Number(req.body?.paymentDueDay);
    if (!startDate || !endDate || endDate <= startDate) {
      return res.status(400).json({ message: "Enter valid lease start and end dates." });
    }
    if (!monthlyRent) return res.status(400).json({ message: "Monthly rent must be a positive amount." });
    if (!Number.isInteger(paymentDueDay) || paymentDueDay < 1 || paymentDueDay > 28) {
      return res.status(400).json({ message: "Rent due day must be between 1 and 28." });
    }

    const outcome = await prisma.$transaction(async (transaction) => {
      const application = await transaction.rentalApplication.findUnique({
        where: { id: req.params.id },
        include: { property: true },
      });
      if (!application) return { error: "not-found" };
      if (application.status !== "pending") return { error: "reviewed" };
      if (
        !application.property.isVerified ||
        application.property.listingIntent !== "rent" ||
        !["rent", "active"].includes(application.property.status)
      ) {
        return { error: "unavailable" };
      }

      const reserved = await transaction.property.updateMany({
        where: {
          id: application.propertyId,
          listingIntent: "rent",
          isVerified: true,
          status: { in: ["rent", "active"] },
        },
        data: { status: "rented" },
      });
      if (reserved.count !== 1) return { error: "unavailable" };

      const lease = await transaction.lease.create({
        data: {
          tenantId: application.tenantId,
          propertyId: application.propertyId,
          applicationId: application.id,
          createdById: req.user.id,
          startDate,
          endDate,
          monthlyRent,
          paymentDueDay,
        },
      });
      const updatedApplication = await transaction.rentalApplication.update({
        where: { id: application.id },
        data: {
          status: "approved",
          reviewerId: req.user.id,
          reviewNote,
          reviewedAt: new Date(),
        },
      });
      return { application: updatedApplication, lease };
    });

    if (outcome.error === "not-found") return res.status(404).json({ message: "Application not found." });
    if (outcome.error === "reviewed") return res.status(409).json({ message: "Application has already been reviewed." });
    if (outcome.error === "unavailable") return res.status(409).json({ message: "Rental property is no longer available." });
    return res.json({ ...outcome, message: "Application approved and lease created." });
  },
);

router.patch(
  "/admin/renewals/:id/review",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    if (!isUuid(req.params.id)) return res.status(400).json({ message: "Invalid renewal request ID." });
    const decision = String(req.body?.decision || "");
    if (!["approve", "reject"].includes(decision)) {
      return res.status(400).json({ message: "Decision must be approve or reject." });
    }
    const reviewNote = parseText(req.body?.reviewNote, { field: "reviewNote", max: 2000 });
    const request = await prisma.leaseRenewalRequest.findUnique({
      where: { id: req.params.id },
      include: { lease: true },
    });
    if (!request || request.status !== "pending") {
      return res.status(409).json({ message: "Renewal request not found or already reviewed." });
    }
    const updatedEndDate =
      decision === "approve"
        ? parseDateOnly(req.body?.endDate || request.requestedEndDate.toISOString().slice(0, 10))
        : null;
    if (decision === "approve" && (!updatedEndDate || updatedEndDate <= request.lease.endDate)) {
      return res.status(400).json({ message: "The approved lease end date must extend the current lease." });
    }

    const result = await prisma.$transaction(async (transaction) => {
      const updated = await transaction.leaseRenewalRequest.updateMany({
        where: { id: request.id, status: "pending" },
        data: {
          status: decision === "approve" ? "approved" : "rejected",
          reviewerId: req.user.id,
          reviewNote,
          reviewedAt: new Date(),
        },
      });
      if (!updated.count) return false;
      if (decision === "approve") {
        await transaction.lease.update({
          where: { id: request.leaseId },
          data: { endDate: updatedEndDate },
        });
      }
      return true;
    });
    if (!result) return res.status(409).json({ message: "Renewal request was reviewed by another administrator." });
    return res.json({ message: `Renewal request ${decision}d.` });
  },
);

router.patch(
  "/admin/rent-requests/:id/review",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    if (!isUuid(req.params.id)) return res.status(400).json({ message: "Invalid rent request ID." });
    const decision = String(req.body?.decision || "");
    if (!["approve", "reject"].includes(decision)) {
      return res.status(400).json({ message: "Decision must be approve or reject." });
    }
    const reviewNote = parseText(req.body?.reviewNote, { field: "reviewNote", max: 2000 });
    const updated = await prisma.rentPaymentRequest.updateMany({
      where: { id: req.params.id, status: "pending" },
      data: {
        status: decision === "approve" ? "approved" : "rejected",
        reviewerId: req.user.id,
        reviewNote,
        reviewedAt: new Date(),
      },
    });
    if (!updated.count) return res.status(409).json({ message: "Rent request not found or already reviewed." });
    return res.json({ message: `Demo rent request ${decision}d. No funds were collected.` });
  },
);

router.patch(
  "/admin/maintenance-requests/:id",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    if (!isUuid(req.params.id)) return res.status(400).json({ message: "Invalid maintenance request ID." });
    const status = String(req.body?.status || "");
    if (!["in_progress", "resolved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Maintenance status is invalid." });
    }
    const reviewNote = parseText(req.body?.reviewNote, { field: "reviewNote", max: 2000 });
    const updated = await prisma.maintenanceRequest.updateMany({
      where: {
        id: req.params.id,
        status: { in: ["pending", "in_progress"] },
      },
      data: {
        status,
        reviewerId: req.user.id,
        reviewNote,
        reviewedAt: new Date(),
      },
    });
    if (!updated.count) return res.status(409).json({ message: "Maintenance request not found or already closed." });
    return res.json({ message: "Maintenance request updated." });
  },
);

router.patch(
  "/admin/appointments/:id",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    if (!isUuid(req.params.id)) return res.status(400).json({ message: "Invalid appointment ID." });
    const status = String(req.body?.status || "");
    if (!["confirmed", "rejected", "completed", "canceled"].includes(status)) {
      return res.status(400).json({ message: "Appointment status is invalid." });
    }
    const reviewNote = parseText(req.body?.reviewNote, { field: "reviewNote", max: 2000 });
    const scheduledAt = req.body?.scheduledAt ? new Date(req.body.scheduledAt) : null;
    if (scheduledAt && (!Number.isFinite(scheduledAt.getTime()) || scheduledAt <= new Date())) {
      return res.status(400).json({ message: "Rescheduled appointment time must be in the future." });
    }

    const existing = await prisma.tenantAppointment.findUnique({
      where: { id: req.params.id },
      select: { id: true, status: true, propertyId: true, leaseId: true },
    });
    if (!existing) {
      return res.status(404).json({ message: "Appointment not found." });
    }
    const allowedFrom = status === "confirmed" || status === "rejected"
      ? ["pending", "confirmed"]
      : ["confirmed"];
    if (!allowedFrom.includes(existing.status)) {
      return res.status(409).json({ message: "Appointment cannot be updated from its current status." });
    }

    if (scheduledAt && status === "confirmed") {
      const window = getAppointmentConflictWindow(scheduledAt);
      const conflict = await prisma.tenantAppointment.findFirst({
        where: {
          id: { not: existing.id },
          ...(existing.propertyId ? { propertyId: existing.propertyId } : { leaseId: existing.leaseId }),
          status: { in: ["pending", "confirmed"] },
          scheduledAt: {
            gt: window.start,
            lt: window.end,
          },
        },
        select: { id: true },
      });
      if (conflict) {
        return res.status(409).json({
          message: "That rescheduled time conflicts with another appointment on this property.",
        });
      }
    }

    const updated = await prisma.tenantAppointment.updateMany({
      where: {
        id: existing.id,
        status: existing.status,
      },
      data: {
        status,
        ...(scheduledAt ? { scheduledAt } : {}),
        ...(reviewNote !== null ? { reviewNote } : {}),
        reviewerId: req.user.id,
        reviewedAt: new Date(),
      },
    });
    if (!updated.count) return res.status(409).json({ message: "Appointment was updated by another administrator." });
    return res.json({ message: "Appointment updated." });
  },
);

export default router;
