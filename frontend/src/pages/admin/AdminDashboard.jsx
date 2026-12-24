import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlineArrowPath,
  HiOutlineBanknotes,
  HiOutlineBuildingLibrary,
  HiOutlineCheckCircle,
  HiOutlineCircleStack,
  HiOutlineClock,
  HiOutlineDocumentText,
  HiOutlineEnvelope,
  HiOutlineShieldCheck,
  HiOutlineUserGroup,
} from "react-icons/hi2";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";

const formatEtb = (amount) =>
  `ETB ${Number(amount || 0).toLocaleString("en-ET", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;

export default function AdminDashboard() {
  const { token } = useAuth();
  const { language } = useLanguage();
  const am = language === "am";

  const copy = am
    ? {
        title: "የአስተዳዳሪ ዳሽቦርድ",
        subtitle: "የሃምዳይል ሪል እስቴት አጠቃላይ እይታ።",
        refresh: "አድስ",
        refreshing: "በማደስ ላይ…",
        errorTitle: "መረጃ ማግኘት አልተቻለም።",
        totalUsers: "ጠቅላላ ተጠቃሚዎች",
        properties: "ንብረቶች",
        activeLabel: "ንቁ",
        pendingLabel: "በመጠባበቅ ላይ",
        approvedRevenue: "የተፈቀዱ ክፍያዎች",
        pendingPayments: "በመጠባበቅ ላይ ያሉ ክፍያዎች",
        openRequests: "ክፍት የተከራይ ጥያቄዎች",
        contactMessages: "የመገናኛ መልዕክቶች",
        quickActions: "ፈጣን እርምጃዎች",
        manageUsers: "ተጠቃሚዎችን አስተዳድር",
        reviewProperties: "ንብረቶችን ገምግም",
        reviewPayments: "ክፍያዎችን ገምግም",
        tenantRequests: "የተከራይ ጥያቄዎች",
        openInbox: "መልዕክቶችን ክፈት",
        recentActivity: "የቅርብ ጊዜ እንቅስቃሴ",
        noActivity: "እስካሁን የተመዘገበ እንቅስቃሴ የለም።",
        systemHealth: "የሲስተም ጤና",
        healthy: "ይሰራል",
        unavailable: "አልተገኘም",
        checking: "በመፈተሽ ላይ…",
        tenants: "ተከራይ",
        owners: "ባለቤት",
        agents: "ወኪል",
        admins: "አስተዳዳሪ",
        soldRented: "የተሸጡ / የተከራዩ",
        paymentActivity: "የክፍያ ጥያቄ",
        contactActivity: "የመገናኛ መልዕክት",
        propertyActivity: "ንብረት",
        serviceApi: "የአስተዳዳሪ ስታቲስቲክስ API",
        serviceUsers: "የተጠቃሚ አገልግሎት",
        servicePayments: "የክፍያ አገልግሎት",
        serviceTenants: "የተከራይ ጥያቄ አገልግሎት",
        serviceContacts: "የመገናኛ መልዕክት አገልግሎት",
        noteDemo: "ማሳሰቢያ፡ የክፍያ ድምሩ የተፈቀዱ የማኑዋል/ዴሞ ጥያቄዎችን ብቻ ያካትታል።",
      }
    : {
        title: "Admin Dashboard",
        subtitle: "Live overview of Hamdail Real Estate.",
        refresh: "Refresh",
        refreshing: "Refreshing...",
        errorTitle: "Statistics unavailable.",
        totalUsers: "Total Users",
        properties: "Properties",
        activeLabel: "Active",
        pendingLabel: "Pending",
        approvedRevenue: "Approved Payments",
        pendingPayments: "Pending Payment Approvals",
        openRequests: "Open Tenant Requests",
        contactMessages: "Contact Messages",
        quickActions: "Quick Actions",
        manageUsers: "Manage Users",
        reviewProperties: "Review Properties",
        reviewPayments: "Review Payments",
        tenantRequests: "Tenant Requests",
        openInbox: "Open Contact Inbox",
        recentActivity: "Recent Activity",
        noActivity: "No recent activity yet.",
        systemHealth: "System Health",
        healthy: "Online",
        unavailable: "Unavailable",
        checking: "Checking...",
        tenants: "Tenants",
        owners: "Owners",
        agents: "Agents",
        admins: "Admins",
        soldRented: "Sold / Rented",
        paymentActivity: "Payment request",
        contactActivity: "Contact message",
        propertyActivity: "Property",
        serviceApi: "Admin Stats API",
        serviceUsers: "Users Service",
        servicePayments: "Payments Service",
        serviceTenants: "Tenant Workflows API",
        serviceContacts: "Contact Inbox API",
        noteDemo: "Note: Approved Payments total reflects approved manual/demo payment requests in the admin queue.",
      };

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalProperties: 0,
    activeListings: 0,
    soldProperties: 0,
    pendingProperties: 0,
    roles: { buyer: 0, seller: 0, agent: 0, admin: 0 },
    approvedAmount: 0,
    pendingPayments: 0,
    openTenantRequests: 0,
    contactMessages: 0,
  });
  const [activities, setActivities] = useState([]);
  const [health, setHealth] = useState({});

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

    try {
      const [statsRes, usersRes, paymentsRes, tenantsRes, contactsRes, propsRes] =
        await Promise.allSettled([
          fetch(`${API_URL}/api/admin/stats`, { headers: authHeaders }),
          fetch(`${API_URL}/api/admin/users`, { headers: authHeaders }),
          fetch(`${API_URL}/api/payments/admin/requests?status=all`, { headers: authHeaders }),
          fetch(`${API_URL}/api/tenants/admin/dashboard`, { headers: authHeaders }),
          fetch(`${API_URL}/api/admin/contacts`, { headers: authHeaders }),
          fetch(`${API_URL}/api/properties`, { headers: authHeaders }),
        ]);

      const serviceOk = {
        api: statsRes.status === "fulfilled" && statsRes.value.ok,
        users: usersRes.status === "fulfilled" && usersRes.value.ok,
        payments: paymentsRes.status === "fulfilled" && paymentsRes.value.ok,
        tenants: tenantsRes.status === "fulfilled" && tenantsRes.value.ok,
        contacts: contactsRes.status === "fulfilled" && contactsRes.value.ok,
      };
      setHealth(serviceOk);

      const nextStats = {
        totalUsers: 0,
        totalProperties: 0,
        activeListings: 0,
        soldProperties: 0,
        pendingProperties: 0,
        roles: { buyer: 0, seller: 0, agent: 0, admin: 0 },
        approvedAmount: 0,
        pendingPayments: 0,
        openTenantRequests: 0,
        contactMessages: 0,
      };
      const feed = [];

      if (serviceOk.api) {
        const data = await statsRes.value.json();
        const result = data.stats || data.data || data;
        nextStats.totalUsers = Number(result.totalUsers) || 0;
        nextStats.totalProperties = Number(result.totalProperties) || 0;
        nextStats.activeListings = Number(result.activeListings) || 0;
        nextStats.soldProperties = Number(result.soldProperties) || 0;
      }

      if (serviceOk.users) {
        const data = await usersRes.value.json();
        const users = data.users || [];
        if (!nextStats.totalUsers) nextStats.totalUsers = users.length;
        users.forEach((u) => {
          if (u.role in nextStats.roles) nextStats.roles[u.role] += 1;
        });
      }

      if (propsRes.status === "fulfilled" && propsRes.value.ok) {
        const data = await propsRes.value.json();
        const list = Array.isArray(data) ? data : data.properties || data.data || [];
        nextStats.pendingProperties = list.filter((p) => !p.isVerified || p.status === "pending").length;
        list.slice(0, 3).forEach((p) => {
          feed.push({
            id: `prop-${p.id || p._id}`,
            type: "property",
            title: p.title || "Property listing",
            meta: `${p.city || ""} · ${p.status || ""}`,
            date: p.createdAt,
            to: "/admin/properties",
          });
        });
      }

      if (serviceOk.payments) {
        const data = await paymentsRes.value.json();
        const payments = data.payments || [];
        nextStats.pendingPayments = payments.filter((p) => p.status === "awaiting_approval").length;
        nextStats.approvedAmount = payments
          .filter((p) => p.status === "approved")
          .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        payments.slice(0, 4).forEach((p) => {
          feed.push({
            id: `pay-${p.id}`,
            type: "payment",
            title: `${p.propertyTitle} (${p.status.replaceAll("_", " ")})`,
            meta: `${p.buyer?.name || "Client"} · ${formatEtb(p.amount)}`,
            date: p.createdAt,
            to: "/admin/payments",
          });
        });
      }

      if (serviceOk.tenants) {
        const data = await tenantsRes.value.json();
        nextStats.openTenantRequests =
          (data.applications || []).length +
          (data.renewals || []).length +
          (data.rentRequests || []).length +
          (data.maintenanceRequests || []).length +
          (data.appointments || []).length;
      }

      if (serviceOk.contacts) {
        const data = await contactsRes.value.json();
        const messages = data.messages || [];
        nextStats.contactMessages = messages.length;
        messages.slice(0, 3).forEach((m) => {
          feed.push({
            id: `contact-${m.id || m._id}`,
            type: "contact",
            title: m.name || "Visitor",
            meta: m.email || "",
            date: m.createdAt,
            to: "/admin/contacts",
          });
        });
      }

      feed.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
      setActivities(feed.slice(0, 8));
      setStats(nextStats);

      if (!Object.values(serviceOk).some(Boolean)) {
        setError("Could not reach backend admin services.");
      }
    } catch (err) {
      setError(err.message || "Unable to load dashboard statistics.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const kpiCards = [
    {
      title: copy.totalUsers,
      value: stats.totalUsers.toLocaleString(),
      sub: `${copy.tenants}: ${stats.roles.buyer} · ${copy.owners}: ${stats.roles.seller} · ${copy.agents}: ${stats.roles.agent}`,
      icon: HiOutlineUserGroup,
      badgeClass: "bg-success-subtle text-success",
      to: "/admin/users",
    },
    {
      title: copy.properties,
      value: stats.totalProperties.toLocaleString(),
      sub: `${copy.activeLabel}: ${stats.activeListings} · ${copy.pendingLabel}: ${stats.pendingProperties} · ${copy.soldRented}: ${stats.soldProperties}`,
      icon: HiOutlineBuildingLibrary,
      badgeClass: "bg-warning-subtle text-warning-emphasis",
      to: "/admin/properties",
    },
    {
      title: copy.approvedRevenue,
      value: formatEtb(stats.approvedAmount),
      sub: `${copy.pendingPayments}: ${stats.pendingPayments}`,
      icon: HiOutlineBanknotes,
      badgeClass: "bg-primary-subtle text-primary-emphasis",
      to: "/admin/payments",
    },
    {
      title: copy.pendingPayments,
      value: stats.pendingPayments.toLocaleString(),
      sub: copy.reviewPayments,
      icon: HiOutlineClock,
      badgeClass: "bg-danger-subtle text-danger-emphasis",
      to: "/admin/payments",
    },
    {
      title: copy.openRequests,
      value: stats.openTenantRequests.toLocaleString(),
      sub: copy.tenantRequests,
      icon: HiOutlineDocumentText,
      badgeClass: "bg-info-subtle text-info-emphasis",
      to: "/admin/tenant-requests",
    },
    {
      title: copy.contactMessages,
      value: stats.contactMessages.toLocaleString(),
      sub: copy.openInbox,
      icon: HiOutlineEnvelope,
      badgeClass: "bg-secondary-subtle text-secondary-emphasis",
      to: "/admin/contacts",
    },
  ];

  const services = [
    { key: "api", label: copy.serviceApi, icon: HiOutlineShieldCheck },
    { key: "users", label: copy.serviceUsers, icon: HiOutlineUserGroup },
    { key: "payments", label: copy.servicePayments, icon: HiOutlineBanknotes },
    { key: "tenants", label: copy.serviceTenants, icon: HiOutlineCircleStack },
    { key: "contacts", label: copy.serviceContacts, icon: HiOutlineEnvelope },
  ];

  const quickLinks = [
    { label: copy.manageUsers, to: "/admin/users" },
    { label: copy.reviewProperties, to: "/admin/properties" },
    { label: copy.reviewPayments, to: "/admin/payments" },
    { label: copy.tenantRequests, to: "/admin/tenant-requests" },
    { label: copy.openInbox, to: "/admin/contacts" },
  ];

  return (
    <div className="container-fluid py-4 px-3 px-lg-4">
      <div className="mx-auto" style={{ maxWidth: 1320 }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-1">{copy.title}</h1>
            <p className="text-body-secondary mb-0">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            className="btn btn-outline-success"
            onClick={loadDashboard}
            disabled={loading}
          >
            <HiOutlineArrowPath className="me-1" aria-hidden="true" />
            {loading ? copy.refreshing : copy.refresh}
          </button>
        </div>

        {error && (
          <div className="alert alert-warning" role="alert">
            <strong>{copy.errorTitle}</strong> {error}
          </div>
        )}

        <div className="row g-3 mb-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <div className="col-12 col-sm-6 col-xl-4" key={card.title}>
                <Link
                  to={card.to}
                  className="card border shadow-sm rounded-4 h-100 text-decoration-none text-body card-hover"
                >
                  <div className="card-body d-flex align-items-start justify-content-between gap-2">
                    <div className="min-w-0">
                      <p className="text-body-secondary small mb-1">{card.title}</p>
                      <h2 className="h3 fw-bold mb-1">{loading ? "—" : card.value}</h2>
                      <p className="small text-body-secondary mb-0 text-truncate">{card.sub}</p>
                    </div>
                    <div className={`rounded-3 p-3 flex-shrink-0 ${card.badgeClass}`}>
                      <Icon size={24} aria-hidden="true" />
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>

        <div className="card border shadow-sm rounded-4 mb-4">
          <div className="card-body p-3 px-4 d-flex flex-wrap align-items-center gap-2">
            <span className="small fw-bold text-body-secondary me-2">{copy.quickActions}:</span>
            {quickLinks.map((link) => (
              <Link key={link.to} to={link.to} className="btn btn-sm btn-outline-success rounded-pill">
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="row g-4">
          <div className="col-12 col-lg-7">
            <div className="card border shadow-sm rounded-4 h-100">
              <div className="card-header bg-transparent px-4 pt-4 pb-3 border-bottom">
                <h2 className="h5 fw-bold mb-0">{copy.recentActivity}</h2>
              </div>
              <div className="card-body px-4">
                {activities.length === 0 ? (
                  <p className="text-body-secondary small mb-0 py-3">
                    {loading ? copy.checking : copy.noActivity}
                  </p>
                ) : (
                  <div className="list-group list-group-flush">
                    {activities.map((item) => (
                      <Link
                        key={item.id}
                        to={item.to}
                        className="list-group-item list-group-item-action px-0 d-flex justify-content-between align-items-start gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <div className="d-flex align-items-center gap-2 mb-1">
                            <span className="badge rounded-pill bg-success-subtle text-success-emphasis">
                              {item.type === "payment"
                                ? copy.paymentActivity
                                : item.type === "contact"
                                  ? copy.contactActivity
                                  : copy.propertyActivity}
                            </span>
                            <strong className="small text-truncate">{item.title}</strong>
                          </div>
                          <div className="small text-body-secondary text-truncate">{item.meta}</div>
                        </div>
                        <small className="text-body-secondary text-nowrap">
                          {item.date ? new Date(item.date).toLocaleDateString() : ""}
                        </small>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-5">
            <div className="card border shadow-sm rounded-4 h-100">
              <div className="card-header bg-transparent px-4 pt-4 pb-3 border-bottom">
                <h2 className="h5 fw-bold mb-0">{copy.systemHealth}</h2>
              </div>
              <div className="card-body px-4">
                <div className="list-group list-group-flush">
                  {services.map((service) => {
                    const Icon = service.icon;
                    const ok = health[service.key];
                    return (
                      <div key={service.key} className="list-group-item px-0 d-flex align-items-center gap-3 py-3">
                        <div className="rounded-3 bg-body-secondary p-2 text-success">
                          <Icon size={20} aria-hidden="true" />
                        </div>
                        <div className="flex-grow-1 small fw-semibold">{service.label}</div>
                        <span
                          className={`badge rounded-pill ${
                            loading
                              ? "bg-secondary-subtle text-secondary-emphasis"
                              : ok
                                ? "bg-success-subtle text-success-emphasis"
                                : "bg-danger-subtle text-danger-emphasis"
                          }`}
                        >
                          <HiOutlineCheckCircle className="me-1" aria-hidden="true" />
                          {loading ? copy.checking : ok ? copy.healthy : copy.unavailable}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="small text-body-secondary mt-3 mb-0">{copy.noteDemo}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
