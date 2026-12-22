import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlineArrowRight,
  HiOutlineBuildingOffice2,
  HiOutlineClipboardDocumentList,
  HiOutlineKey,
  HiOutlineMagnifyingGlass,
} from "react-icons/hi2";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { API_URL } from "../../api";
import PropertyCard from "../../components/common/PropertyCard";
import TenantWorkflowPanel from "../../components/TenantWorkflowPanel";

const quickActions = [
  { title: "Find a property", icon: HiOutlineMagnifyingGlass, path: "/properties" },
  { title: "Browse rentals", icon: HiOutlineKey, path: "/properties?status=rent" },
  { title: "Payment requests", icon: HiOutlineClipboardDocumentList, path: "/payment-history" },
  { title: "Contact support", icon: HiOutlineArrowRight, path: "/contact" },
];

const getRentalListings = (properties) =>
  properties.filter((property) => {
    const listingIntent = String(property.listingIntent || property.status || "").toLowerCase();
    return listingIntent === "rent" && property.status !== "rented";
  });

export default function BuyerDashboard() {
  const { user, token } = useAuth();
  const { language } = useLanguage();
  const [properties, setProperties] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [loadingPayments, setLoadingPayments] = useState(true);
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

  const rentals = getRentalListings(properties);
  const copy = amharic
    ? {
        welcome: "እንኳን ደህና መጡ",
        subtitle: "የሚከራዩ ቤቶችን ያስሱ፣ የክፍያ ጥያቄዎችን ይከታተሉ እና ባለቤቶችን ያግኙ።",
        available: "የሚገኙ ንብረቶች",
        rentals: "የሚከራዩ ቤቶች",
        paymentRequests: "የክፍያ ጥያቄዎች",
        viewRentals: "ኪራዮችን ይመልከቱ",
        viewRequests: "ጥያቄዎችን ይመልከቱ",
        quickActions: "ፈጣን እርምጃዎች",
        rentalListings: "የሚከራዩ ንብረቶች",
        browseAll: "ሁሉንም ይመልከቱ",
        noRentals: "በአሁኑ ጊዜ የሚከራዩ ንብረቶች የሉም።",
        loading: "እየጫነ ነው...",
        requestsSuffix: "ጥያቄዎች",
      }
    : {
        welcome: "Welcome back",
        subtitle: "Manage your property search and payment requests in one place.",
        available: "Available properties",
        rentals: "Rental listings",
        paymentRequests: "Payment requests",
        viewRentals: "View rentals",
        viewRequests: "View requests",
        quickActions: "Quick actions",
        rentalListings: "Available rental listings",
        browseAll: "Browse all properties",
        noRentals: "There are no rental listings available right now.",
        loading: "Loading...",
        requestsSuffix: "requests",
      };

  const rentalActionTitles = amharic
    ? ["ንብረት ይፈልጉ", "ኪራይ ያስሱ", "የክፍያ ጥያቄዎች", "ድጋፍ ያግኙ"]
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
          <div className="col-12 col-md-4">
            <article className="card border shadow-sm rounded-4 h-100">
              <div className="card-body d-flex flex-column">
                <span className="text-body-secondary small">{copy.available}</span>
                <strong className="fs-2 fw-bold my-1">{loadingProperties ? "—" : properties.length}</strong>
                <Link to="/properties" className="mt-auto text-success text-decoration-none small fw-semibold d-inline-flex align-items-center gap-1">
                  {copy.browseAll} <HiOutlineArrowRight />
                </Link>
              </div>
            </article>
          </div>
          <div className="col-12 col-md-4">
            <article className="card border shadow-sm rounded-4 h-100">
              <div className="card-body d-flex flex-column">
                <span className="text-body-secondary small">{copy.rentals}</span>
                <strong className="fs-2 fw-bold my-1">{loadingProperties ? "—" : rentals.length}</strong>
                <Link to="/properties?status=rent" className="mt-auto text-success text-decoration-none small fw-semibold d-inline-flex align-items-center gap-1">
                  {copy.viewRentals} <HiOutlineArrowRight />
                </Link>
              </div>
            </article>
          </div>
          <div className="col-12 col-md-4">
            <article className="card border shadow-sm rounded-4 h-100">
              <div className="card-body d-flex flex-column">
                <span className="text-body-secondary small">{copy.paymentRequests}</span>
                <strong className="fs-2 fw-bold text-success my-1">
                  {loadingPayments ? "—" : payments.length}
                  {!loadingPayments && (
                    <small className="fs-6 fw-normal text-body-secondary"> {copy.requestsSuffix}</small>
                  )}
                </strong>
                <Link to="/payment-history" className="mt-auto text-success text-decoration-none small fw-semibold d-inline-flex align-items-center gap-1">
                  {copy.viewRequests} <HiOutlineArrowRight />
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
