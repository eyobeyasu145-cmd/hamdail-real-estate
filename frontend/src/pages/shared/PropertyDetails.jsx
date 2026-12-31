import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { HiArrowLeft, HiLocationMarker } from "react-icons/hi";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";
import PropertyMap from "../../components/common/PropertyMap";

const formatPrice = (price) =>
  `ETB ${Number(price || 0).toLocaleString("en-ET")}`;

const PropertyDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applicationMessage, setApplicationMessage] = useState("");
  const [applicationError, setApplicationError] = useState("");
  const [showBooking, setShowBooking] = useState(false);
  const [bookingDate, setBookingDate] = useState("");
  const [bookingPurpose, setBookingPurpose] = useState("Property viewing");
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingMessage, setBookingMessage] = useState("");
  const [bookingError, setBookingError] = useState("");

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

  useEffect(() => {
    if (!property?.title) return;
    const locationText = [property.area, property.city].filter(Boolean).join(", ");
    document.title = locationText
      ? `${property.title} — ${locationText} | Hamdail Real Estate`
      : `${property.title} | Hamdail Real Estate`;
  }, [property?.title, property?.area, property?.city]);

  if (loading) {
    return (
      <div className="container py-5 text-center text-body-secondary">
        <div className="spinner-border text-success mb-2" role="status" />
        <div>Loading property...</div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="container py-5 text-center">
        <h2 className="fw-bold">Property Not Found</h2>
        <p className="text-body-secondary">{error || "This property could not be found."}</p>
        <button className="btn btn-success" onClick={() => navigate("/properties")}>
          Browse Properties
        </button>
      </div>
    );
  }

  const area = Number(property.areaSize || 0);
  const listingIntent = property.listingIntent || property.status;
  const pricePerSquareMeter =
    area > 0 ? Math.round(Number(property.price || 0) / area) : null;
  const contactLabel = property.seller?.role === "agent" ? "Agent" : "Owner";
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

  async function applyForRental() {
    setApplicationError("");
    setApplicationMessage("");
    try {
      const response = await fetch(`${API_URL}/api/tenants/applications`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ propertyId: property.id || property._id }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Unable to submit your rental application.");
      }
      setApplicationMessage("Rental application submitted. You can track its status from your tenant dashboard.");
    } catch (applicationSubmitError) {
      setApplicationError(applicationSubmitError.message || "Unable to submit your rental application.");
    }
  }

  async function bookViewing(event) {
    event.preventDefault();
    setBookingError("");
    setBookingMessage("");
    setBookingBusy(true);
    try {
      const response = await fetch(`${API_URL}/api/tenants/appointments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          propertyId: property.id || property._id,
          scheduledAt: new Date(bookingDate).toISOString(),
          purpose: bookingPurpose,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Unable to book viewing appointment.");
      }
      setBookingMessage(result.message || "Viewing appointment requested. Track it in your dashboard.");
      setBookingDate("");
      setShowBooking(false);
    } catch (err) {
      setBookingError(err.message || "Unable to book viewing appointment.");
    } finally {
      setBookingBusy(false);
    }
  }

  return (
    <div className="bg-body-tertiary min-vh-100">
      <div className="bg-body border-bottom py-3">
        <div className="container d-flex flex-wrap align-items-center gap-2">
          <Link to="/properties" className="text-success text-decoration-none fw-semibold d-inline-flex align-items-center gap-1">
            <HiArrowLeft />
            Back to Properties
          </Link>
          <span className="text-body-secondary">
            · {property.city}
            {property.locality ? ` › ${property.locality}` : ""}
          </span>
        </div>
      </div>

      <div className="container py-4">
        {property.images?.[0] ? (
          <div className="ratio ratio-21x9 rounded-4 overflow-hidden shadow-sm mb-4 bg-body-secondary">
            <img
              src={property.images[0]}
              alt={property.title}
              className="object-fit-cover w-100 h-100"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = "/real-estate/Real-estate.png";
              }}
            />
          </div>
        ) : (
          <div className="bg-body-secondary rounded-4 p-5 text-center text-body-secondary mb-4 border">
            No image available
          </div>
        )}

        {property.isVerified && (
          <div className="alert alert-success border rounded-3 py-2 mb-4">
            <strong>Verified Property</strong>
            <span className="ms-2 small">
              Hamdail Real Estate has reviewed the submitted property information and verification documents.
            </span>
          </div>
        )}

        {property.media?.length > 0 && (
          <div className="card border shadow-sm rounded-4 mb-4">
            <div className="card-body p-4 d-flex flex-column gap-4">
              {["EXTERIOR", "INTERIOR", "FLOOR_PLAN", "ADDITIONAL"].map((category) => {
                const items = property.media.filter((item) => item.category === category);
                if (!items.length) return null;
                return (
                  <section key={category}>
                    <h2 className="h5 fw-bold mb-3">
                      {category === "FLOOR_PLAN"
                        ? "Floor Plans"
                        : category.charAt(0) + category.slice(1).toLowerCase()}
                    </h2>
                    <div className="row g-3">
                      {items.map((item) => (
                        <div className="col-6 col-md-3" key={item.id}>
                          {item.mediaType === "VIDEO" ? (
                            <video src={item.fileUrl} controls className="w-100 rounded-3" />
                          ) : (
                            <div className="ratio ratio-4x3 rounded-3 overflow-hidden bg-body-secondary">
                              <img
                                src={item.fileUrl}
                                alt={`${item.floor || ""} ${item.room || category}`}
                                className="object-fit-cover w-100 h-100"
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = "/real-estate/Real-estate.png";
                                }}
                              />
                            </div>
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
            <section className="card border shadow-sm rounded-4">
              <div className="card-body p-4">
                <div className="d-flex flex-wrap gap-2 mb-3">
                  <span className="badge rounded-pill bg-success-subtle text-success-emphasis px-3 py-2">
                    For {listingIntent || "sale"}
                  </span>
                  {property.propertyType && (
                    <span className="badge rounded-pill bg-secondary-subtle text-secondary-emphasis text-capitalize px-3 py-2">
                      {property.propertyType}
                    </span>
                  )}
                </div>

                <h1 className="h3 fw-bold mb-2">{property.title}</h1>
                <p className="text-body-secondary d-flex align-items-center gap-1">
                  <HiLocationMarker className="text-success" />
                  <a href="#property-map-section" className="text-decoration-none text-body-secondary">
                    {[property.locality || property.area, property.city].filter(Boolean).join(", ")}
                  </a>
                </p>

                <hr />

                <div className="row text-center g-3">
                  <div className="col">
                    <div className="fw-bold fs-5">{property.bhk ?? "—"}</div>
                    <div className="text-body-secondary small">Bedrooms</div>
                  </div>
                  <div className="col border-start">
                    <div className="fw-bold fs-5">{property.bathrooms ?? "—"}</div>
                    <div className="text-body-secondary small">Bathrooms</div>
                  </div>
                  <div className="col border-start">
                    <div className="fw-bold fs-5">{area.toLocaleString()}</div>
                    <div className="text-body-secondary small">m²</div>
                  </div>
                </div>

                <hr />

                <h2 className="h5 fw-bold">Description</h2>
                <p className="text-body-secondary mb-0">
                  {property.description || "No description available."}
                </p>

                {property.amenities?.length > 0 && (
                  <>
                    <hr />
                    <h2 className="h5 fw-bold mb-3">Amenities</h2>
                    <div className="d-flex flex-wrap gap-2">
                      {property.amenities.map((amenity, index) => (
                        <span
                          className="badge rounded-pill bg-body-secondary text-body px-3 py-2 fw-normal border"
                          key={`${amenity}-${index}`}
                        >
                          {amenity}
                        </span>
                      ))}
                    </div>
                  </>
                )}

                <hr id="property-map-section" />
                <h2 className="h5 fw-bold mb-3">Location on Map</h2>
                <PropertyMap
                  latitude={property.latitude}
                  longitude={property.longitude}
                  area={property.area || property.locality}
                  city={property.city}
                  label={property.title}
                  height={280}
                />
              </div>
            </section>
          </div>

          <aside className="col-lg-4">
            <div className="card border shadow-sm rounded-4">
              <div className="card-body p-4">
                <div className="text-body-secondary small mb-1">
                  {listingIntent === "rent" ? "Monthly Rent" : "Price"}
                </div>
                <div className="h3 fw-bold text-success mb-2">
                  {formatPrice(property.price)}
                </div>

                {pricePerSquareMeter !== null && (
                  <p className="text-body-secondary small mb-3">
                    ETB {pricePerSquareMeter.toLocaleString("en-ET")} / m²
                    {listingIntent === "rent" ? " / month" : ""}
                  </p>
                )}

                {["sale", "rent"].includes(listingIntent) &&
                  ["sale", "rent", "active"].includes(property.status) && (
                    <div className="mb-3">
                      <p className="text-body-secondary small">
                        {listingIntent === "rent"
                          ? "Apply for this rental. The admin will review your application."
                          : "Proceed to checkout to pay with Chapa or submit an offline payment request."}
                      </p>
                      {applicationMessage && (
                        <div className="alert alert-success py-2 small" role="status">{applicationMessage}</div>
                      )}
                      {applicationError && (
                        <div className="alert alert-warning py-2 small" role="alert">{applicationError}</div>
                      )}
                      {user?.role === "buyer" ? (
                        listingIntent === "rent" ? (
                          <button
                            type="button"
                            className="btn btn-success w-100 fw-semibold"
                            onClick={applyForRental}
                          >
                            Apply for rental
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-success w-100 fw-semibold"
                            onClick={() => navigate(`/payment/checkout/${encodeURIComponent(id)}`)}
                          >
                            Request approval
                          </button>
                        )
                      ) : user ? (
                        <p className="text-body-secondary small mb-0">
                          Only buyer accounts can request this listing.
                        </p>
                      ) : (
                        <Link to="/login" className="btn btn-success w-100 fw-semibold">
                          Sign in to request approval
                        </Link>
                      )}
                    </div>
                  )}

                <hr />

                <h2 className="h6 fw-bold">Contact {contactLabel}</h2>
                <p className="mb-3 text-body-secondary">
                  {property.seller?.name || "Property representative"}
                </p>
                <div className="d-grid gap-2">
                  {property.seller?.phone && (
                    <a className="btn btn-success" href={`tel:${property.seller.phone}`}>
                      Call {contactLabel}
                    </a>
                  )}
                  {questionEmail && (
                    <a className="btn btn-outline-success" href={questionEmail}>
                      Ask a Question
                    </a>
                  )}
                  {user?.role === "buyer" &&
                    ["sale", "rent", "active"].includes(property.status) && (
                      <>
                        <button
                          type="button"
                          className="btn btn-outline-success"
                          onClick={() => {
                            setBookingError("");
                            setShowBooking((open) => !open);
                          }}
                        >
                          {showBooking ? "Close Booking Form" : "Book a Viewing"}
                        </button>
                        {bookingMessage && (
                          <div className="alert alert-success py-2 small mb-0" role="status">
                            {bookingMessage}
                          </div>
                        )}
                        {showBooking && (
                          <form className="border rounded-3 p-3 bg-body-tertiary d-grid gap-2" onSubmit={bookViewing}>
                            {bookingError && (
                              <div className="alert alert-warning py-2 small mb-0" role="alert">
                                {bookingError}
                              </div>
                            )}
                            <div>
                              <label className="form-label small fw-semibold mb-1" htmlFor="booking-datetime">
                                Preferred date &amp; time
                              </label>
                              <input
                                id="booking-datetime"
                                type="datetime-local"
                                className="form-control form-control-sm"
                                value={bookingDate}
                                min={new Date().toISOString().slice(0, 16)}
                                onChange={(e) => setBookingDate(e.target.value)}
                                required
                              />
                            </div>
                            <div>
                              <label className="form-label small fw-semibold mb-1" htmlFor="booking-purpose">
                                Purpose / note
                              </label>
                              <textarea
                                id="booking-purpose"
                                className="form-control form-control-sm"
                                rows="2"
                                minLength={5}
                                maxLength={2000}
                                value={bookingPurpose}
                                onChange={(e) => setBookingPurpose(e.target.value)}
                                required
                              />
                            </div>
                            <button
                              type="submit"
                              className="btn btn-success btn-sm fw-semibold"
                              disabled={bookingBusy}
                            >
                              {bookingBusy ? "Booking..." : "Confirm Viewing Request"}
                            </button>
                          </form>
                        )}
                      </>
                    )}
                  {viewingEmail && user?.role !== "buyer" && (
                    <a className="btn btn-outline-success" href={viewingEmail}>
                      Schedule a Viewing
                    </a>
                  )}
                  {!property.seller?.phone && !property.seller?.email && (
                    <p className="text-body-secondary small mb-0">
                      Contact details are not available for this listing.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default PropertyDetails;
