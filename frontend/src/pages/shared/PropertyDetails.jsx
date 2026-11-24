import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { HiArrowLeft, HiLocationMarker } from "react-icons/hi";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";

const formatPrice = (price) =>
  `ETB ${Number(price || 0).toLocaleString("en-ET")}`;

const PropertyDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProperty = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`${API_URL}/api/properties/${encodeURIComponent(id)}`);
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.message || "This property could not be found.");
        }
        setProperty(result.property || null);
      } catch (loadError) {
        setError(loadError.message || "Unable to connect to the property service.");
        setProperty(null);
      } finally {
        setLoading(false);
      }
    };
    loadProperty();
    window.scrollTo(0, 0);
  }, [id]);

  if (loading) {
    return <div className="container py-5 text-center">Loading property...</div>;
  }

  if (!property) {
    return (
      <div className="container py-5 text-center">
        <h2>Property Not Found</h2>
        <p className="text-secondary">
          {error || "This property could not be found."}
        </p>
        <button
          className="btn btn-success"
          onClick={() => navigate("/properties")}
        >
          Browse Properties
        </button>
      </div>
    );
  }

  const area = Number(property.areaSize || 0);
  const pricePerSquareMeter =
    area > 0 ? Math.round(Number(property.price || 0) / area) : null;
  const contactLabel =
    property.seller?.role === "agent" ? "Agent" : "Owner";
  const propertyUrl = `${window.location.origin}/property/${encodeURIComponent(id)}`;
  const questionEmail = property.seller?.email
    ? `mailto:${property.seller.email}?subject=${encodeURIComponent(
        `Question about ${property.title}`,
      )}&body=${encodeURIComponent(
        `Hello ${property.seller.name || contactLabel},\n\nI have a question about ${property.title}.\n\nProperty: ${propertyUrl}\n\n`,
      )}`
    : null;
  const viewingEmail = property.seller?.email
    ? `mailto:${property.seller.email}?subject=${encodeURIComponent(
        `Viewing request: ${property.title}`,
      )}&body=${encodeURIComponent(
        `Hello ${property.seller.name || contactLabel},\n\nI would like to schedule a viewing for ${property.title}.\n\nProperty: ${propertyUrl}\nPreferred date:\nPreferred time:\nMy name:\nMy phone number:\n\n`,
      )}`
    : null;

  return (
    <div className="bg-light min-vh-100">
      <div className="bg-white border-bottom py-3">
        <div className="container">
          <Link to="/properties" className="text-success text-decoration-none">
            <HiArrowLeft className="me-1" />
            Back to Properties
          </Link>
          <span className="text-secondary ms-3">
            {property.city}
            {property.locality ? ` › ${property.locality}` : ""}
          </span>
        </div>
      </div>

      <main className="container py-4">
        {property.images?.[0] ? (
          <img
            src={property.images[0]}
            alt={property.title}
            className="img-fluid w-100 rounded mb-4"
            style={{ maxHeight: "420px", objectFit: "cover" }}
          />
        ) : (
          <div className="bg-secondary-subtle rounded p-5 text-center mb-4">
            No image available
          </div>
        )}

        {property.isVerified && (
          <div className="alert alert-success py-2">
            <strong>Verified Property</strong>
            <span className="ms-2 small">Hamdail Real Estate has reviewed the submitted property information and verification documents.</span>
          </div>
        )}

        {property.media?.length > 0 && (
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body">
              {["EXTERIOR", "INTERIOR", "FLOOR_PLAN", "ADDITIONAL"].map((category) => {
                const items = property.media.filter((item) => item.category === category);
                if (!items.length) return null;
                return (
                  <section className="mb-4" key={category}>
                    <h2 className="h5 fw-bold">{category === "FLOOR_PLAN" ? "Floor Plans" : category.charAt(0) + category.slice(1).toLowerCase()}</h2>
                    <div className="row g-3">
                      {items.map((item) => (
                        <div className="col-6 col-md-3" key={item.id}>
                          {item.mediaType === "VIDEO" ? (
                            <video src={item.fileUrl} controls className="w-100 rounded" />
                          ) : (
                            <img src={item.fileUrl} alt={`${item.floor || ""} ${item.room || category}`} className="img-fluid rounded w-100" style={{ height: 160, objectFit: "cover" }} />
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}

        <div className="row g-4">
          <div className="col-lg-8">
            <section className="card border-0 shadow-sm">
              <div className="card-body p-4">
                <div className="d-flex flex-wrap gap-2 mb-3">
                  <span className="badge text-bg-success">
                    For {property.status || "sale"}
                  </span>
                  {property.propertyType && (
                    <span className="badge text-bg-secondary text-capitalize">
                      {property.propertyType}
                    </span>
                  )}
                </div>

                <h1 className="h3 fw-bold">{property.title}</h1>
                <p className="text-secondary">
                  <HiLocationMarker className="text-success me-1" />
                  {property.locality}, {property.city}
                </p>

                <hr />

                <div className="row text-center g-3">
                  <div className="col">
                    <div className="fw-bold fs-5">{property.bhk ?? "—"}</div>
                    <div className="text-secondary small">Bedrooms</div>
                  </div>
                  <div className="col border-start">
                    <div className="fw-bold fs-5">
                      {property.bathrooms ?? "—"}
                    </div>
                    <div className="text-secondary small">Bathrooms</div>
                  </div>
                  <div className="col border-start">
                    <div className="fw-bold fs-5">{area.toLocaleString()}</div>
                    <div className="text-secondary small">m²</div>
                  </div>
                </div>

                <hr />

                <h2 className="h5 fw-bold">Description</h2>
                <p className="text-secondary mb-0">
                  {property.description || "No description available."}
                </p>

                {property.amenities?.length > 0 && (
                  <>
                    <hr />
                    <h2 className="h5 fw-bold">Amenities</h2>
                    <ul className="list-group list-group-flush">
                      {property.amenities.map((amenity, index) => (
                        <li
                          className="list-group-item px-0"
                          key={`${amenity}-${index}`}
                        >
                          {amenity}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </section>
          </div>

          <aside className="col-lg-4">
            <div className="card border-0 shadow-sm">
              <div className="card-body p-4">
                <div className="text-secondary small mb-2">
                  {property.status === "rent" ? "Monthly Rent" : "Price"}
                </div>
                <div className="h3 fw-bold text-success">
                  {formatPrice(property.price)}
                </div>

                {["sale", "rent"].includes(property.status) && (
                  <>
                    <p className="text-secondary small">
                      Secure {property.status === "rent" ? "monthly rent" : "payment"} with Chapa. 15% VAT applies.
                    </p>
                    {user?.role === "buyer" ? (
                      <button
                        type="button"
                        className="btn btn-success w-100"
                        onClick={() =>
                          navigate(`/payment/checkout/${encodeURIComponent(id)}`)
                        }
                      >
                        Continue to payment
                      </button>
                    ) : user ? (
                      <p className="text-secondary small mb-0">
                        Only buyer accounts can pay for this listing.
                      </p>
                    ) : (
                      <Link
                        to="/login"
                        className="btn btn-success w-100"
                      >
                        Sign in to pay with Chapa
                      </Link>
                    )}
                  </>
                )}

                {pricePerSquareMeter !== null && (
                  <p className="text-secondary small mb-0">
                    ETB {pricePerSquareMeter.toLocaleString("en-ET")} / m²
                    {property.status === "rent" ? " / month" : ""}
                  </p>
                )}

                <hr />

                <h2 className="h6 fw-bold">Contact {contactLabel}</h2>
                <p className="mb-2">
                  {property.seller?.name || "Property representative"}
                </p>
                {property.seller?.phone && (
                  <a
                    className="btn btn-success w-100 mb-2"
                    href={`tel:${property.seller.phone}`}
                  >
                    Call {contactLabel}
                  </a>
                )}
                {questionEmail && (
                  <a
                    className="btn btn-outline-success w-100 mb-2"
                    href={questionEmail}
                  >
                    Ask a Question
                  </a>
                )}
                {viewingEmail && (
                  <a
                    className="btn btn-outline-success w-100"
                    href={viewingEmail}
                  >
                    Schedule a Viewing
                  </a>
                )}
                {!property.seller?.phone && !property.seller?.email && (
                  <p className="text-secondary small mb-0">
                    Contact details are not available for this listing.
                  </p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default PropertyDetails;
