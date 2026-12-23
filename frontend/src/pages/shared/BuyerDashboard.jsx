import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlineArrowRight,
  HiOutlineBuildingOffice2,
  HiOutlineCalendarDays,
  HiOutlineClipboardDocumentList,
  HiOutlineDocumentText,
  HiOutlineKey,
  HiOutlineMagnifyingGlass,
  HiOutlineWrenchScrewdriver,
} from "react-icons/hi2";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { API_URL } from "../../api";
import PropertyCard from "../../components/common/PropertyCard";
import TenantWorkflowPanel from "../../components/TenantWorkflowPanel";

const quickActions = [
  { title: "Find a property", icon: HiOutlineMagnifyingGlass, path: "/properties" },
  { title: "Browse rentals", icon: HiOutlineKey, path: "/properties?status=rent" },
  { title: "Payment history", icon: HiOutlineClipboardDocumentList, path: "/payment-history" },
  { title: "Contact support", icon: HiOutlineArrowRight, path: "/contact" },
];

const getRentalListings = (properties) =>
  properties.filter((property) => {
    const listingIntent = String(property.listingIntent || property.status || "").toLowerCase();
    return listingIntent === "rent" && property.status !== "rented";
  });

function getNextRentDueDate(lease) {
  if (!lease?.paymentDueDay) return null;
  const now = new Date();
  const due = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), lease.paymentDueDay));
  if (due < now) {
    due.setUTCMonth(due.getUTCMonth() + 1);
  }
  return due.toLocaleDateString();
}

export default function BuyerDashboard() {
  const { user, token } = useAuth();
  const { language } = useLanguage();
  const [properties, setProperties] = useState([]);
  const [payments, setPayments] = useState([]);
  const [tenancy, setTenancy] = useState(null);
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [loadingTenancy, setLoadingTenancy] = useState(true);
  const [propertyError, setPropertyError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const amharic = language === "am";

  useEffect(() => {
    const controller = new AbortController();
    async function loadProperties() {
      try {
        const response = await fetch(`${API_URL}/api/properties`, { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Unable to load available homes.");
        setProperties(result.properties || []);
      } catch (error) {
        if (error.name !== "AbortError") setPropertyError(error.message || "Unable to load available homes.");
      } finally {
        if (!controller.signal.aborted) setLoadingProperties(false);
      }
    }
    loadProperties();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadPaymentRequests() {
      try {
        const response = await fetch(`${API_URL}/api/payments/history`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Unable to load payment requests.");
        setPayments(result.payments || []);
      } catch (error) {
        if (error.name !== "AbortError") setPaymentError(error.message || "Unable to load payment requests.");
      } finally {
        if (!controller.signal.aborted) setLoadingPayments(false);
      }
    }
    loadPaymentRequests();
    return () => controller.abort();
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadTenancy() {
      try {
        const response = await fetch(`${API_URL}/api/tenants/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (response.ok) {
          setTenancy(await response.json());
        }
      } catch {
        // Handled cleanly inside TenantWorkflowPanel.
      } finally {
        if (!controller.signal.aborted) setLoadingTenancy(false);
      }
    }
    loadTenancy();
    return () => controller.abort();
  }, [token]);

  const rentals = getRentalListings(properties);
  const activeLeases = (tenancy?.leases || []).filter((l) => l.status === "active");
  const primaryLease = activeLeases[0] || null;
  const nextDue = primaryLease ? getNextRentDueDate(primaryLease) : null;
  const pendingApps = (tenancy?.applications || []).filter((a) => a.status === "pending").length;
  const openMaintenance = (tenancy?.maintenanceRequests || []).filter((m) =>
    ["pending", "in_progress"].includes(m.status),
  ).length;
  const upcomingAppointments = (tenancy?.appointments || []).filter(
    (a) => ["pending", "confirmed"].includes(a.status) && new Date(a.scheduledAt) >= new Date(),
  ).length;

  const copy = amharic
    ? {
        welcome: "እንኳን ደህና መጡ",
        subtitle: "የሚከራዩ ቤቶችን ያስሱ፣ የክፍያ ጥያቄዎችን ይከታተሉ እና ባለቤቶችን ያግኙ።",
        activeLease: "ንቁ ኪራይ",
        noLease: "ንቁ ኪራይ የለም",
        nextDue: "ቀጣይ የክፍያ ቀን",
        pendingApps: "በመጠባበቅ ያሉ ማመልከቻዎች",
        openTickets: "ክፍት የጥገና ጥያቄዎች",
        upcomingAppts: "የሚመጡ ቀጠሮዎች",
        paymentRequests: "የክፍያ ታሪክ",
        viewPayments: "ታሪክ ይመልከቱ",
        quickActions: "ፈጣን እርምጃዎች",
        rentalListings: "የሚከራዩ ንብረቶች",
        browseAll: "ሁሉንም ይመልከቱ",
        noRentals: "በአሁኑ ጊዜ የሚከራዩ ንብረቶች የሉም።",
        loading: "እየጫነ ነው...",
      }
    : {
        welcome: "Welcome back",
        subtitle: "Manage your property search, leases, appointments, and payments in one place.",
        activeLease: "Active lease",
        noLease: "No active lease",
        nextDue: "Next rent due",
        pendingApps: "Pending applications",
        openTickets: "Open maintenance",
        upcomingAppts: "Upcoming appointments",
        paymentRequests: "Payments & requests",
        viewPayments: "View history",
        quickActions: "Quick actions",
        rentalListings: "Available rental listings",
        browseAll: "Browse all properties",
        noRentals: "There are no rental listings available right now.",
        loading: "Loading...",
      };

  const rentalActionTitles = amharic
    ? ["ንብረት ይፈልጉ", "ኪራይ ያስሱ", "የክፍያ ታሪክ", "ድጋፍ ያግኙ"]
    : quickActions.map((action) => action.title);

  return (
    <div className="container-fluid py-4 px-3 px-lg-4">
      <div className="mx-auto" style={{ maxWidth: 1200 }}>
        <header className="brand-surface text-white rounded-4 p-4 mb-4 shadow-sm">
          <h1 className="h3 fw-bold mb-1">
            {copy.welcome}{user?.name ? `, ${user.name}` : ""}
          </h1>
          <p className="text-white-50 mb-0">{copy.subtitle}</p>
        </header>

        <section className="row g-3 mb-4" aria-label="Account overview">
          <div className="col-12 col-md-6 col-lg-4">
            <article className="card border shadow-sm rounded-4 h-100 overflow-hidden">
              <div className="card-body d-flex flex-column min-w-0">
                <span className="text-body-secondary small">{copy.activeLease}</span>
                {loadingTenancy ? (
                  <strong className="fs-4 my-1">—</strong>
                ) : primaryLease ? (
                  <>
                    <strong className="fs-6 fw-bold my-1 text-truncate">
                      {primaryLease.property?.title || "Active Rental"}
                    </strong>
                    <span className="small text-success fw-semibold">
                      ETB {Number(primaryLease.monthlyRent).toLocaleString("en-ET")} / month
                    </span>
                    <span className="small text-body-secondary mt-1">
                      {copy.nextDue}: <strong>{nextDue || "—"}</strong>
                    </span>
                  </>
                ) : (
                  <strong className="fs-6 text-body-secondary my-1">{copy.noLease}</strong>
                )}
                <Link
                  to="/buyer-dashboard#payments"
                  className="mt-auto pt-2 text-success text-decoration-none small fw-semibold d-inline-flex align-items-center gap-1"
                >
                  {primaryLease ? "Manage lease" : copy.browseAll} <HiOutlineArrowRight />
                </Link>
              </div>
            </article>
          </div>

          <div className="col-12 col-sm-6 col-lg-4">
            <article className="card border shadow-sm rounded-4 h-100 overflow-hidden">
              <div className="card-body d-flex flex-column min-w-0">
                <span className="text-body-secondary small d-flex align-items-center gap-1">
                  <HiOutlineDocumentText className="text-success flex-shrink-0" />
                  <span className="text-truncate">{copy.pendingApps}</span>
                </span>
                <strong className="fs-2 fw-bold my-1">{loadingTenancy ? "—" : pendingApps}</strong>
                <Link to="/buyer-dashboard#applications" className="mt-auto text-success text-decoration-none small fw-semibold">
                  View →
                </Link>
              </div>
            </article>
          </div>

          <div className="col-12 col-sm-6 col-lg-4">
            <article className="card border shadow-sm rounded-4 h-100 overflow-hidden">
              <div className="card-body d-flex flex-column min-w-0">
                <span className="text-body-secondary small d-flex align-items-center gap-1">
                  <HiOutlineWrenchScrewdriver className="text-success flex-shrink-0" />
                  <span className="text-truncate">{copy.openTickets}</span>
                </span>
                <strong className="fs-2 fw-bold my-1">{loadingTenancy ? "—" : openMaintenance}</strong>
                <Link to="/buyer-dashboard#maintenance" className="mt-auto text-success text-decoration-none small fw-semibold">
                  Track →
                </Link>
              </div>
            </article>
          </div>

          <div className="col-12 col-sm-6 col-lg-6">
            <article className="card border shadow-sm rounded-4 h-100 overflow-hidden">
              <div className="card-body d-flex flex-column min-w-0">
                <span className="text-body-secondary small d-flex align-items-center gap-1">
                  <HiOutlineCalendarDays className="text-success flex-shrink-0" />
                  <span className="text-truncate">{copy.upcomingAppts}</span>
                </span>
                <strong className="fs-2 fw-bold my-1">{loadingTenancy ? "—" : upcomingAppointments}</strong>
                <Link to="/buyer-dashboard#appointments" className="mt-auto text-success text-decoration-none small fw-semibold">
                  View →
                </Link>
              </div>
            </article>
          </div>

          <div className="col-12 col-sm-6 col-lg-6">
            <article className="card border shadow-sm rounded-4 h-100 overflow-hidden">
              <div className="card-body d-flex flex-column min-w-0">
                <span className="text-body-secondary small text-truncate">{copy.paymentRequests}</span>
                <strong className="fs-2 fw-bold text-success my-1">
                  {loadingPayments ? "—" : payments.length}
                </strong>
                <Link to="/payment-history" className="mt-auto text-success text-decoration-none small fw-semibold">
                  {copy.viewPayments} →
                </Link>
              </div>
            </article>
          </div>
        </section>

        {paymentError && <div className="alert alert-warning" role="alert">{paymentError}</div>}

        <section className="mb-4">
          <h2 className="h5 fw-bold mb-3">{copy.quickActions}</h2>
          <div className="row g-2">
            {quickActions.map((action, index) => {
              const Icon = action.icon;
              return (
                <div className="col-12 col-sm-6 col-lg-3" key={action.path}>
                  <Link
                    className="btn btn-outline-success w-100 d-flex align-items-center gap-2 justify-content-start py-2 px-3 rounded-3 fw-semibold"
                    to={action.path}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{rentalActionTitles[index]}</span>
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

        <TenantWorkflowPanel properties={rentals} />

        <section className="card border shadow-sm rounded-4 mt-4">
          <div className="card-body p-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h2 className="h5 fw-bold mb-1">{copy.rentalListings}</h2>
                <p className="text-body-secondary small mb-0">{copy.subtitle}</p>
              </div>
              <Link to="/properties?status=rent" className="btn btn-outline-success btn-sm d-inline-flex align-items-center gap-1">
                {copy.browseAll} <HiOutlineArrowRight />
              </Link>
            </div>

            {propertyError && <div className="alert alert-warning" role="alert">{propertyError}</div>}
            {loadingProperties && (
              <div className="d-flex align-items-center gap-2 text-body-secondary p-3 border rounded-3" role="status">
                <span className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
                {copy.loading}
              </div>
            )}
            {!loadingProperties && !propertyError && rentals.length === 0 && (
              <div className="d-flex align-items-center gap-2 text-body-secondary p-3 border rounded-3 bg-body-tertiary">
                <HiOutlineBuildingOffice2 size={22} aria-hidden="true" />
                <span>{copy.noRentals}</span>
              </div>
            )}
            {!loadingProperties && rentals.length > 0 && (
              <div className="row g-3">
                {rentals.slice(0, 3).map((property) => (
                  <div className="col-12 col-md-6 col-xl-4" key={property._id || property.id}>
                    <PropertyCard property={property} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
