import { useNavigate } from "react-router-dom";
import { HiLocationMarker, HiHome, HiArrowsExpand } from "react-icons/hi";

const formatPrice = (price, status) => {
  const amount = Number(price);
  if (!Number.isFinite(amount)) return "Price on request";

  const formatted = new Intl.NumberFormat("en-ET", {
    maximumFractionDigits: 2,
  }).format(amount);

  return status === "rent" ? `${formatted} ETB/month` : `${formatted} ETB`;
};

const PropertyCard = ({ property }) => {
  const navigate = useNavigate();
  if (!property) return null;

  const {
    _id,
    id,
    title = "Property listing",
    images = [],
    status = "sale",
    listingIntent,
    propertyType = "property",
    locality = "",
    city = "Dire Dawa",
    bhk,
    bathrooms,
    areaSize,
    price,
  } = property;

  const propertyId = _id || id;
  const type = String(propertyType || "property").toLowerCase();
  const listingStatus = String(status || "sale").toLowerCase();
  const listingType = ["sold", "rented"].includes(listingStatus)
    ? listingStatus
    : String(listingIntent || listingStatus).toLowerCase();

  const statusOptions = {
    rent: { className: "bg-info-subtle text-info-emphasis border border-info-subtle", label: "For Rent" },
    sale: { className: "bg-success-subtle text-success-emphasis border border-success-subtle", label: "For Sale" },
    sold: { className: "bg-secondary-subtle text-secondary-emphasis", label: "Sold" },
    rented: { className: "bg-secondary-subtle text-secondary-emphasis", label: "Rented" },
  };

  const currentStatus = statusOptions[listingType] || {
    className: "bg-secondary-subtle text-secondary-emphasis",
    label: "Other",
  };

  const location = [locality, city].filter(Boolean).join(", ");

  return (
    <article className="card card-hover h-100 overflow-hidden rounded-4 shadow-sm border">
      <div className="ratio ratio-4x3 bg-body-secondary">
        <img
          src={images?.[0] || "/real-estate/Real-estate.png"}
          alt={title}
          className="object-fit-cover w-100 h-100"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = "/real-estate/Real-estate.png";
          }}
        />
      </div>

      <div className="card-body d-flex flex-column p-3 p-md-4">
        <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
          <span className="badge rounded-pill bg-success-subtle text-success-emphasis text-capitalize fw-semibold px-3 py-2">
            {type}
          </span>
          <span className={`badge rounded-pill fw-semibold px-3 py-2 ${currentStatus.className}`}>
            {currentStatus.label}
          </span>
        </div>

        <h5 className="card-title fw-bold mb-2">{title}</h5>

        <p className="text-body-secondary small mb-3 d-flex align-items-center gap-1">
          <HiLocationMarker className="text-success flex-shrink-0" />
          <span className="text-truncate">{location || "Location available on request"}</span>
        </p>

        <div className="d-flex flex-wrap justify-content-between gap-2 border-top border-bottom py-2 mb-3 text-body-secondary small">
          {type !== "commercial" && (
            <>
              {bhk != null && (
                <span className="d-inline-flex align-items-center gap-1">
                  <HiHome className="text-success" />
                  {bhk} Beds
                </span>
              )}
              {bathrooms != null && <span>{bathrooms} Baths</span>}
            </>
          )}
          {areaSize != null && (
            <span className="d-inline-flex align-items-center gap-1">
              <HiArrowsExpand className="text-success" />
              {areaSize} m²
            </span>
          )}
        </div>

        <div className="mt-auto d-flex justify-content-between align-items-center gap-2">
          <strong className="text-success fs-6 text-break">
            {formatPrice(price, listingType)}
          </strong>
          <button
            type="button"
            className="btn btn-success btn-sm rounded-3 px-3 flex-shrink-0"
            disabled={!propertyId}
            onClick={() => navigate(`/property/${propertyId}`)}
          >
            Details
          </button>
        </div>
      </div>
    </article>
  );
};

export default PropertyCard;
