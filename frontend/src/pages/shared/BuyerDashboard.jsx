import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlineArrowRight,
  HiOutlineBuildingOffice2,
  HiOutlineKey,
  HiOutlineMagnifyingGlass,
} from "react-icons/hi2";
import { useAuth } from "../../context/AuthContext";
import { API_URL } from "../../api";
import PropertyCard from "../../components/common/PropertyCard";

const discoveryLinks = [
  {
    title: "Browse all properties",
    description: "Explore available homes and properties in Dire Dawa.",
    icon: HiOutlineMagnifyingGlass,
    path: "/properties",
    action: "View all listings",
  },
  {
    title: "Properties for sale",
    description: "Find a property to make your own.",
    icon: HiOutlineBuildingOffice2,
    path: "/properties?status=sale",
    action: "Explore properties for sale",
  },
  {
    title: "Properties for rent",
    description: "Look for a place that fits your next move.",
    icon: HiOutlineKey,
    path: "/properties?status=rent",
    action: "Explore rentals",
  },
];

export default function BuyerDashboard() {
  const { user } = useAuth();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const loadFeatured = async () => {
      try {
        const response = await fetch(`${API_URL}/api/properties`);
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.message || "Unable to load available homes.");
        }
        setProperties((result.properties || []).slice(0, 3));
      } catch (error) {
        setLoadError(error.message || "Unable to load available homes.");
      } finally {
        setLoading(false);
      }
    };

    loadFeatured();
  }, []);

  return (
    <div className="container-fluid min-vh-100 bg-light py-4 py-lg-5 page-enter">
      <div className="container">
        <section className="rounded-4 bg-success text-white p-4 p-lg-5 mb-4 shadow-sm">
          <p className="text-uppercase small fw-semibold mb-2 opacity-75">
            Buyer dashboard
          </p>
          <h1 className="h2 fw-bold mb-2">
            Welcome{user?.name ? `, ${user.name}` : " back"}
          </h1>
          <p className="mb-4 text-white-50">
            Find a home that feels right. Browse listings, compare your options,
            and contact owners or agents to learn more.
          </p>
          <Link
            to="/properties"
            className="btn btn-light text-success fw-semibold"
          >
            Browse properties
            <HiOutlineArrowRight className="ms-2" />
          </Link>
        </section>

        <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
          <div>
            <h2 className="h4 fw-bold mb-1">Start exploring</h2>
            <p className="text-secondary mb-0">
              Choose a listing type or view every available property.
            </p>
          </div>
        </div>

        <div className="row g-3">
          {discoveryLinks.map((item) => {
            const Icon = item.icon;

            return (
              <div className="col-12 col-md-6 col-xl-4" key={item.title}>
                <article className="card h-100 border-0 shadow-sm">
                  <div className="card-body d-flex flex-column p-4">
                    <div className="rounded-3 bg-success-subtle text-success p-3 align-self-start mb-3">
                      <Icon size={24} />
                    </div>
                    <h3 className="h5 fw-bold">{item.title}</h3>
                    <p className="text-secondary flex-grow-1">
                      {item.description}
                    </p>
                    <Link
                      to={item.path}
                      className="text-success fw-semibold text-decoration-none"
                    >
                      {item.action}
                      <HiOutlineArrowRight className="ms-2" />
                    </Link>
                  </div>
                </article>
              </div>
            );
          })}
        </div>

        <section className="buyer-featured mt-5">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
            <div>
              <p className="buyer-section-eyebrow mb-2">Handpicked for you</p>
              <h2 className="h4 fw-bold mb-1">Explore available homes</h2>
              <p className="text-secondary mb-0">
                Start with a few of the latest places listed in Dire Dawa.
              </p>
            </div>
            <Link to="/properties" className="btn btn-outline-success">
              See all properties
              <HiOutlineArrowRight className="ms-2" />
            </Link>
          </div>

          {loadError && <div className="alert alert-warning">{loadError}</div>}
          {loading && (
            <div className="buyer-empty-state" role="status">
              <span className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
              <span>Finding a few homes for you...</span>
            </div>
          )}
          {!loading && !loadError && properties.length > 0 && (
            <div className="row g-4">
              {properties.map((property) => (
                <div className="col-12 col-md-6 col-xl-4" key={property._id || property.id}>
                  <PropertyCard property={property} />
                </div>
              ))}
            </div>
          )}
          {!loading && !loadError && properties.length === 0 && (
            <div className="buyer-empty-state">
              <HiOutlineBuildingOffice2 size={26} />
              <span>New property listings will appear here as they become available.</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
