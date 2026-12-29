import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  const { id: userId, role } = req.user;
  const items = [];

  if (role === "admin") {
    const [pendingProps, payments, apps, maintenance, appointments, contacts] =
      await Promise.all([
        prisma.property.findMany({
          where: { isVerified: false },
          select: { id: true, title: true, city: true, createdAt: true, updatedAt: true },
          orderBy: { updatedAt: "desc" },
          take: 10,
        }),
        prisma.payment.findMany({
          where: { status: { in: ["awaiting_approval", "succeeded", "pending"] } },
          select: {
            id: true,
            txRef: true,
            status: true,
            amount: true,
            createdAt: true,
            property: { select: { title: true } },
            user: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
        prisma.rentalApplication.findMany({
          where: { status: "pending" },
          select: {
            id: true,
            createdAt: true,
            tenant: { select: { name: true } },
            property: { select: { title: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
        prisma.maintenanceRequest.findMany({
          where: { status: { in: ["pending", "in_progress"] } },
          select: {
            id: true,
            title: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            lease: { select: { property: { select: { title: true } } } },
          },
          orderBy: { updatedAt: "desc" },
          take: 10,
        }),
        prisma.tenantAppointment.findMany({
          where: { status: "pending" },
          select: {
            id: true,
            scheduledAt: true,
            createdAt: true,
            tenant: { select: { name: true } },
            property: { select: { title: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
        prisma.contactMessage.findMany({
          select: { id: true, name: true, email: true, createdAt: true },
          orderBy: { createdAt: "desc" },
          take: 5,
        }),
      ]);

    pendingProps.forEach((p) =>
      items.push({
        id: `prop-pending-${p.id}`,
        type: "property",
        title: "Property awaiting review",
        message: `${p.title} (${p.city}) needs approval.`,
        link: "/admin/properties",
        createdAt: p.updatedAt || p.createdAt,
      }),
    );
    payments.forEach((p) =>
      items.push({
        id: `pay-${p.id}-${p.status}`,
        type: "payment",
        title: p.status === "awaiting_approval" ? "Payment approval needed" : `Payment ${p.status}`,
        message: `${p.user?.name || "Client"} · ${p.property?.title || "Property"} · ETB ${Number(p.amount).toLocaleString("en-ET")}`,
        link: "/admin/payments",
        createdAt: p.createdAt,
      }),
    );
    apps.forEach((a) =>
      items.push({
        id: `app-${a.id}`,
        type: "application",
        title: "New rental application",
        message: `${a.tenant?.name || "Tenant"} applied for ${a.property?.title || "a property"}.`,
        link: "/admin/tenant-requests",
        createdAt: a.createdAt,
      }),
    );
    maintenance.forEach((m) =>
      items.push({
        id: `maint-${m.id}-${m.status}`,
        type: "maintenance",
        title: `Maintenance ${m.status.replaceAll("_", " ")}`,
        message: `${m.title} (${m.lease?.property?.title || "Rental"})`,
        link: "/admin/tenant-requests",
        createdAt: m.updatedAt || m.createdAt,
      }),
    );
    appointments.forEach((a) =>
      items.push({
        id: `appt-${a.id}`,
        type: "appointment",
        title: "Viewing requested",
        message: `${a.tenant?.name || "Client"} · ${a.property?.title || "Property"}`,
        link: "/admin/tenant-requests",
        createdAt: a.createdAt,
      }),
    );
    contacts.forEach((c) =>
      items.push({
        id: `contact-${c.id}`,
        type: "contact",
        title: "New contact message",
        message: `${c.name} (${c.email})`,
        link: "/admin/contacts",
        createdAt: c.createdAt,
      }),
    );
  } else if (role === "seller" || role === "agent") {
    const [props, payments, maintenance, appointments] = await Promise.all([
      prisma.property.findMany({
        where: { sellerId: userId },
        select: {
          id: true,
          title: true,
          isVerified: true,
          verificationStatus: true,
          updatedAt: true,
        },
        orderBy: { updatedAt: "desc" },
        take: 10,
      }),
      prisma.payment.findMany({
        where: { property: { sellerId: userId } },
        select: {
          id: true,
          status: true,
          amount: true,
          createdAt: true,
          property: { select: { title: true } },
          user: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.maintenanceRequest.findMany({
        where: { lease: { property: { sellerId: userId } } },
        select: {
          id: true,
          title: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          lease: { select: { property: { select: { title: true } } } },
        },
        orderBy: { updatedAt: "desc" },
        take: 10,
      }),
      prisma.tenantAppointment.findMany({
        where: { property: { sellerId: userId } },
        select: {
          id: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          tenant: { select: { name: true } },
          property: { select: { title: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 10,
      }),
    ]);

    props.forEach((p) =>
      items.push({
        id: `owner-prop-${p.id}-${p.isVerified ? "ok" : p.verificationStatus}`,
        type: "property",
        title: p.isVerified ? "Listing approved" : `Listing ${String(p.verificationStatus || "pending").toLowerCase()}`,
        message: p.title,
        link: "/my-properties",
        createdAt: p.updatedAt,
      }),
    );
    payments.forEach((p) =>
      items.push({
        id: `owner-pay-${p.id}-${p.status}`,
        type: "payment",
        title: `Payment ${p.status.replaceAll("_", " ")}`,
        message: `${p.user?.name || "Client"} · ${p.property?.title || "Property"} · ETB ${Number(p.amount).toLocaleString("en-ET")}`,
        link: "/payment-history",
        createdAt: p.createdAt,
      }),
    );
    maintenance.forEach((m) =>
      items.push({
        id: `owner-maint-${m.id}-${m.status}`,
        type: "maintenance",
        title: `Maintenance ${m.status.replaceAll("_", " ")}`,
        message: `${m.title} (${m.lease?.property?.title || "Property"})`,
        link: "/owner/maintenance",
        createdAt: m.updatedAt || m.createdAt,
      }),
    );
    appointments.forEach((a) =>
      items.push({
        id: `owner-appt-${a.id}-${a.status}`,
        type: "appointment",
        title: `Viewing ${a.status}`,
        message: `${a.tenant?.name || "Client"} · ${a.property?.title || "Property"}`,
        link: "/my-properties",
        createdAt: a.updatedAt || a.createdAt,
      }),
    );
  } else {
    const [apps, payments, maintenance, appointments] = await Promise.all([
      prisma.rentalApplication.findMany({
        where: { tenantId: userId },
        select: {
          id: true,
          status: true,
          updatedAt: true,
          property: { select: { title: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 10,
      }),
      prisma.payment.findMany({
        where: { userId },
        select: {
          id: true,
          status: true,
          amount: true,
          createdAt: true,
          property: { select: { title: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.maintenanceRequest.findMany({
        where: { tenantId: userId },
        select: {
          id: true,
          title: true,
          status: true,
          updatedAt: true,
          lease: { select: { property: { select: { title: true } } } },
        },
        orderBy: { updatedAt: "desc" },
        take: 10,
      }),
      prisma.tenantAppointment.findMany({
        where: { tenantId: userId },
        select: {
          id: true,
          status: true,
          updatedAt: true,
          property: { select: { title: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 10,
      }),
    ]);

    apps.forEach((a) =>
      items.push({
        id: `application-${a.id}`,
        type: "application",
        title: `Application ${a.status}`,
        message: a.property?.title || "Rental application",
        link: "/buyer-dashboard#applications",
        createdAt: a.updatedAt,
      }),
    );
    payments.forEach((p) =>
      items.push({
        id: `tenant-pay-${p.id}-${p.status}`,
        type: "payment",
        title: `Payment ${p.status.replaceAll("_", " ")}`,
        message: `${p.property?.title || "Property"} · ETB ${Number(p.amount).toLocaleString("en-ET")}`,
        link: "/payment-history",
        createdAt: p.createdAt,
      }),
    );
    maintenance.forEach((m) =>
      items.push({
        id: `maintenance-${m.id}`,
        type: "maintenance",
        title: `Maintenance ${m.status.replaceAll("_", " ")}`,
        message: `${m.title} (${m.lease?.property?.title || "Rental"})`,
        link: "/buyer-dashboard#maintenance",
        createdAt: m.updatedAt,
      }),
    );
    appointments.forEach((a) =>
      items.push({
        id: `appointment-${a.id}`,
        type: "appointment",
        title: `Appointment ${a.status}`,
        message: a.property?.title || "Property viewing",
        link: "/buyer-dashboard#appointments",
        createdAt: a.updatedAt,
      }),
    );
  }

  items.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  return res.json({ success: true, notifications: items.slice(0, 20) });
});

router.patch("/read-all", requireAuth, (_req, res) => {
  return res.json({ success: true });
});

router.patch("/:id/read", requireAuth, (_req, res) => {
  return res.json({ success: true });
});

export default router;
