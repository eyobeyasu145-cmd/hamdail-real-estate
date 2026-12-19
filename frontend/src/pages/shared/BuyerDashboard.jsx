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
import "./BuyerDashboard.css";

const quickActions = [
  {
    title: "Find a property",
    icon: HiOutlineMagnifyingGlass,
    path: "/properties",
  },
  {
    title: "Browse rentals",
    icon: HiOutlineKey,
    path: "/properties?status=rent",
  },
  {
    title: "Payment requests",
    icon: HiOutlineClipboardDocumentList,
    path: "/payment-history",
  },
  {
    title: "Contact support",
    icon: HiOutlineArrowRight,
    path: "/contact",
  },
];

const getRentalListings = (properties) =>
  properties.filter((property) => {
    const listingIntent = String(
      property.listingIntent || property.status || "",
    ).toLowerCase();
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
        const response = await fetch(`${API_URL}/api/properties`, {
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.message || "Unable to load available homes.");
        }
        setProperties(result.properties || []);
      } catch (error) {
        if (error.name !== "AbortError") {
          setPropertyError(error.message || "Unable to load available homes.");
        }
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
        if (!response.ok) {
          throw new Error(result.message || "Unable to load payment requests.");
        }
        setPayments(result.payments || []);
      } catch (error) {
        if (error.name !== "AbortError") {
          setPaymentError(error.message || "Unable to load payment requests.");
        }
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
        availableSuffix: "የሚገኙ",
        requestsSuffix: "ጥያቄዎች",
      }
    : {
        welcome: "Welcome back",
        subtitle:
          "Manage your property search and payment requests in one place.",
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
        availableSuffix: "available",
        requestsSuffix: "requests",
      };

  const rentalActionTitles = amharic
    ? ["ንብረት ይፈልጉ", "ኪራይ ያስሱ", "የክፍያ ጥያቄዎች", "ድጋፍ ያግኙ"]
    : quickActions.map((action) => action.title);

  return (
    <main className="tenant-dashboard page-enter">
      <div className="tenant-dashboard-content">
        <header className="tenant-welcome">
          <div>
            <h1>
              {copy.welcome}
              {user?.name ? `, ${user.name}` : ""}
            </h1>
            <p>{copy.subtitle}</p>
          </div>
        </header>

        <section className="tenant-summary-grid" aria-label="Account overview">
          <article className="tenant-summary-card">
            <span>{copy.available}</span>
            <strong>{loadingProperties ? "—" : properties.length}</strong>
            <Link to="/properties">
              {copy.browseAll} <HiOutlineArrowRight />
            </Link>
          </article>
          <article className="tenant-summary-card">
            <span>{copy.rentals}</span>
            <strong>{loadingProperties ? "—" : rentals.length}</strong>
            <Link to="/properties?status=rent">
              {copy.viewRentals} <HiOutlineArrowRight />
            </Link>
          </article>
          <article className="tenant-summary-card">
            <span>{copy.paymentRequests}</span>
            <strong>
              {loadingPayments ? "—" : payments.length}
              {!loadingPayments && (
                <small>
                  {" "}
                  {copy.requestsSuffix}
                </small>
              )}
            </strong>
            <Link to="/payment-history">
              {copy.viewRequests} <HiOutlineArrowRight />
            </Link>
          </article>
        </section>

        {paymentError && (
          <div className="alert alert-warning" role="alert">
            {paymentError}
          </div>
        )}

        <section className="tenant-quick-actions">
          <h2>{copy.quickActions}</h2>
          <div className="tenant-action-grid">
            {quickActions.map((action, index) => {
              const Icon = action.icon;
              return (
                <Link
                  className="tenant-action-link"
                  key={action.path}
                  to={action.path}
                >
                  <Icon aria-hidden="true" />
                  <span>{rentalActionTitles[index]}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <TenantWorkflowPanel properties={rentals} />

        <section className="tenant-rentals">
          <div className="tenant-section-heading">
            <div>
              <h2>{copy.rentalListings}</h2>
              <p>{copy.subtitle}</p>
            </div>
            <Link to="/properties?status=rent">
              {copy.browseAll} <HiOutlineArrowRight />
            </Link>
          </div>

          {propertyError && (
            <div className="alert alert-warning" role="alert">
              {propertyError}
            </div>
          )}
          {loadingProperties && (
            <div className="tenant-empty-state" role="status">
              <span
                className="spinner-border spinner-border-sm"
                aria-hidden="true"
              />
              {copy.loading}
            </div>
          )}
          {!loadingProperties && !propertyError && rentals.length === 0 && (
            <div className="tenant-empty-state">
              <HiOutlineBuildingOffice2 size={24} aria-hidden="true" />
              <span>{copy.noRentals}</span>
            </div>
          )}
          {!loadingProperties && rentals.length > 0 && (
            <div className="row g-3">
              {rentals.slice(0, 3).map((property) => (
                <div
                  className="col-12 col-md-6 col-xl-4"
                  key={property._id || property.id}
                >
                  <PropertyCard property={property} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
