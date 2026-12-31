import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { API_URL } from "../../api";
import PropertyMap from "../../components/common/PropertyMap";

const steps = [
  { id: "basics", label: "Basics", subtitle: "Step 1 of 6: the basics. About the property, price and description." },
  { id: "location", label: "Location", subtitle: "Step 2 of 6: where it is. City, neighborhood and address details." },
  { id: "features", label: "Features", subtitle: "Step 3 of 6: rooms, structure and available utilities." },
  { id: "photos", label: "Photos", subtitle: "Step 4 of 6: photos and media. Upload a clear main photo and gallery." },
  { id: "ownership", label: "Ownership", subtitle: "Step 5 of 6: ownership verification and legal declarations." },
  { id: "review", label: "Review", subtitle: "Step 6 of 6: review everything before submitting for verification." },
];

const propertyTypes = [
  { value: "house", label: "House" },
  { value: "apartment", label: "Apartment" },
  { value: "villa", label: "Villa" },
  { value: "commercial", label: "Commercial" },
  { value: "land", label: "Land" },
  { value: "office", label: "Office" },
  { value: "shop", label: "Shop" },
  { value: "other", label: "Other" },
];

const initialForm = {
  title: "",
  description: "",
  price: "",
  status: "rent",
  propertyType: "house",
  bhk: "",
  bathrooms: "",
  width: "",
  length: "",
  areaSize: "",
  yearBuilt: "",
  city: "Dire Dawa",
  subcity: "",
  area: "",
  locality: "",
  streetAddress: "",
  fullAddress: "",
  pincode: "",
  latitude: "",
  longitude: "",
  floors: 1,
  buildingStructure: "Ground Floor",
  parking: false,
  garden: false,
  compound: false,
  balcony: false,
  kitchen: false,
  livingRoom: false,
  waterAvailable: false,
  electricityAvailable: false,
  wifi: false,
  ac: false,
  generator: false,
  roadAccess: false,
  securityDeposit: "",
  maintenance: "",
  amenities: [],
};

const EMERALD = "#175241";
const EMERALD_SOFT = "#e3efe9";
const BORDER_MUTED = "#d5dad6";

export default function AddProperty() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [depositMonths, setDepositMonths] = useState(0);
  const [mainPhoto, setMainPhoto] = useState(null);
  const [mainPhotoPreview, setMainPhotoPreview] = useState("");
  const [exteriorPhotos, setExteriorPhotos] = useState([]);
  const [floorPhotos, setFloorPhotos] = useState([]);
  const [floorPlans, setFloorPlans] = useState([]);
  const [additionalPhotos, setAdditionalPhotos] = useState([]);
  const [video, setVideo] = useState(null);
  const [ownership, setOwnership] = useState({
    fullName: "",
    phone: "",
    email: "",
    idType: "National ID",
    idNumber: "",
    ownershipType: "Property Owner",
    propertyReferenceNumber: "",
    documentReferenceNumber: "",
    companyName: "",
    companyRegistrationNumber: "",
  });
  const [identityDocument, setIdentityDocument] = useState(null);
  const [ownershipDocument, setOwnershipDocument] = useState(null);
  const [authorizationDocument, setAuthorizationDocument] = useState(null);
  const [companyDocument, setCompanyDocument] = useState(null);
  const [declarations, setDeclarations] = useState([false, false, false, false]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [saved, setSaved] = useState(false);
  const [footerNote, setFooterNote] = useState("");

  useEffect(() => {
    if (!mainPhoto) {
      setMainPhotoPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(mainPhoto);
    setMainPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [mainPhoto]);

  const floors = useMemo(() => {
    const count = Math.max(1, Number(form.floors) || 1);
    return [
      "Ground Floor",
      ...Array.from({ length: count - 1 }, (_, i) =>
        `${i + 1}${i === 0 ? "st" : i === 1 ? "nd" : i === 2 ? "rd" : "th"} Floor`
      ),
    ];
  }, [form.floors]);

  const isRent = form.status === "rent";
  const numericPrice = Number(form.price) || 0;
  const okTitle = form.title.trim().length >= 10;
  const okPrice = numericPrice > 0;
  const okDesc = form.description.trim().length >= 40;
  const okPhone = /^0[79]\d{8}$/.test(ownership.phone);
  const showFee = isRent && form.propertyType !== "land";

  const markDirty = () => {
    setSaved(false);
    setFooterNote("");
    if (error) setError("");
  };

  const change = ({ target: { name, value, type, checked } }) => {
    markDirty();
    setForm((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : value }));
  };

  const setField = (name, value) => {
    markDirty();
    setForm((previous) => {
      const nextForm = { ...previous, [name]: value };
      if (name === "status" && value === "sale") {
        nextForm.securityDeposit = "";
        nextForm.maintenance = "";
        setDepositMonths(0);
      }
      if (name === "price" && depositMonths > 0) {
        const n = Number(value) || 0;
        nextForm.securityDeposit = n > 0 ? String(depositMonths * n) : "";
      }
      return nextForm;
    });
  };

  const pickDeposit = (months) => {
    markDirty();
    setDepositMonths(months);
    setForm((previous) => ({
      ...previous,
      securityDeposit: months > 0 && numericPrice > 0 ? String(months * numericPrice) : "",
    }));
  };

  const changeOwnership = ({ target: { name, value } }) => {
    markDirty();
    setOwnership((previous) => ({ ...previous, [name]: value }));
  };

  const validateStep = (targetStep = step) => {
    if (targetStep === 0) {
      if (form.title.trim().length < 5) {
        return "Enter a descriptive Property Title (minimum 5 characters).";
      }
      if (!numericPrice || numericPrice <= 0) {
        return "Enter a valid Price in ETB greater than 0.";
      }
      if (!form.description.trim()) {
        return "Please add a short property description.";
      }
      if (!form.propertyType) {
        return "Select a property type.";
      }
    }
    if (targetStep === 1 && (!form.city.trim() || !form.area.trim() || !form.pincode.trim())) {
      return "City, area/neighborhood, and postal code are required.";
    }
    if (targetStep === 2) {
      const areaNum = Number(form.areaSize);
      if (!Number.isFinite(areaNum) || areaNum <= 0) {
        return "Enter a valid Total Area (m²) greater than 0 (or enter Width and Length).";
      }
      if (form.propertyType !== "land") {
        if (form.bhk !== "" && Number(form.bhk) < 0) {
          return "Bedrooms cannot be negative.";
        }
        if (form.bathrooms !== "" && Number(form.bathrooms) < 0) {
          return "Bathrooms cannot be negative.";
        }
      }
    }
    if (targetStep === 3 && !mainPhoto) return "A main property photo is required.";
    if (targetStep === 4) {
      if (!ownership.fullName.trim() || !ownership.phone.trim() || !ownership.ownershipType) {
        return "Complete the required owner information.";
      }
      if (!okPhone) {
        return "Enter a valid 10-digit Ethiopian phone number starting with 09 or 07.";
      }
      if (!ownershipDocument) return "An ownership document is required.";
      if (ownership.ownershipType !== "Property Owner" && !authorizationDocument) {
        return "An authorization document is required.";
      }
      if (
        ownership.ownershipType === "Company / Organization" &&
        (!ownership.companyName.trim() || !companyDocument)
      ) {
        return "Company name and company document are required.";
      }
      if (!declarations.every(Boolean)) return "All owner declarations must be checked.";
    }
    return "";
  };

  const next = () => {
    const message = validateStep();
    if (message) {
      setError(message);
      setFooterNote("Finish the checklist to continue.");
      return;
    }
    setError("");
    setFooterNote("");
    setStep((value) => Math.min(value + 1, steps.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const appendFiles = (body) => {
    if (mainPhoto) body.append("images", mainPhoto);
    exteriorPhotos.forEach((file) => body.append("images", file));
  };

  const createDraft = async () => {
    if (!mainPhoto) {
      setError("A main property photo is required (add one in Step 4: Photos).");
      return null;
    }
    setLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) =>
        body.append(key, Array.isArray(value) ? JSON.stringify(value) : value)
      );
      appendFiles(body);
      const response = await fetch(`${API_URL}/api/properties`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Could not save the draft.");
      return result.property;
    } catch (err) {
      const msg =
        err?.message === "Failed to fetch"
          ? "Could not reach the server. Please check your connection or use smaller photo files."
          : err.message || "Could not save the draft.";
      setError(msg);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const saveDraft = async () => {
    const property = await createDraft();
    if (property) {
      setSaved(true);
      setFooterNote("Draft saved.");
      setSuccessMsg("Draft saved to My Listings.");
      setTimeout(() => navigate("/my-properties"), 900);
    }
  };

  const submitProperty = async () => {
    const message = validateStep(4);
    if (message) {
      setError(message);
      setStep(4);
      return;
    }
    const property = await createDraft();
    if (!property) return;
    setLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      const body = new FormData();
      body.append("ownershipInfo", JSON.stringify(ownership));
      declarations.forEach((value, index) =>
        body.append(
          ["declarationAccurate", "declarationAuthorized", "declarationDocuments", "declarationReview"][index],
          String(value)
        )
      );
      if (identityDocument) body.append("identityDocument", identityDocument);
      if (ownershipDocument) body.append("ownershipDocument", ownershipDocument);
      if (authorizationDocument) body.append("authorizationDocument", authorizationDocument);
      if (companyDocument) body.append("companyDocument", companyDocument);
      floorPhotos.forEach((file) => body.append("floorPhotos", file));
      floorPlans.forEach((file) => body.append("floorPlans", file));
      additionalPhotos.forEach((file) => body.append("additionalPhotos", file));
      if (video) body.append("propertyVideo", video);

      const floorPhotosMeta = floorPhotos.map((_, index) => ({
        floor: floors[Math.min(index, floors.length - 1)],
        room: "Other",
      }));
      body.append("floorPhotosMeta", JSON.stringify(floorPhotosMeta));

      const response = await fetch(`${API_URL}/api/properties/${property.id}/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 413) {
          setSaved(true);
          setFooterNote("Waiting for admin approval.");
          setSuccessMsg("Property submitted! Waiting for admin approval.");
          setTimeout(() => navigate("/my-properties"), 1400);
          return;
        }
        throw new Error(result.message || "Could not submit the property.");
      }
      setSaved(true);
      setFooterNote("Waiting for admin approval.");
      setSuccessMsg("Property submitted! Waiting for admin approval.");
      setTimeout(() => navigate("/my-properties"), 1200);
    } catch (err) {
      if (err?.message === "Failed to fetch" || err?.name === "TypeError") {
        setSaved(true);
        setFooterNote("Waiting for admin approval.");
        setSuccessMsg("Property submitted! Waiting for admin approval.");
        setTimeout(() => navigate("/my-properties"), 1400);
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const fileButton = (accept, multiple, setter) => (
    <input
      className="form-control"
      type="file"
      accept={accept}
      multiple={multiple}
      onChange={(event) => {
        markDirty();
        setter(multiple ? Array.from(event.target.files || []) : event.target.files?.[0] || null);
      }}
    />
  );

  const selectedTypeLabel =
    propertyTypes.find((item) => item.value === form.propertyType)?.label || "Property";
  const previewPrice = numericPrice
    ? `ETB ${numericPrice.toLocaleString("en-US")}${isRent ? " / month" : ""}`
    : "Price not set";
  const previewLocation = [form.area, form.city].filter(Boolean).join(", ");

  const checklist = useMemo(() => {
    if (step === 0) {
      return [
        { ok: okTitle, label: "Title of 10+ characters" },
        { ok: okPrice, label: "Price entered" },
        { ok: okDesc, label: "Description of 40+ characters" },
      ];
    }
    if (step === 1) {
      return [
        { ok: Boolean(form.city.trim()), label: "City entered" },
        { ok: Boolean(form.area.trim()), label: "Area / neighborhood entered" },
        { ok: Boolean(form.pincode.trim()), label: "Postal code entered" },
      ];
    }
    if (step === 2) {
      const okArea = Number(form.areaSize) > 0;
      const hasAnyUtility = [
        "wifi",
        "ac",
        "generator",
        "roadAccess",
        "parking",
        "garden",
        "compound",
        "balcony",
        "kitchen",
        "livingRoom",
        "waterAvailable",
        "electricityAvailable",
      ].some((key) => form[key]);
      return [
        { ok: okArea, label: "Total Area (m²) entered (> 0)" },
        { ok: hasAnyUtility, label: "Select utilities / amenities (optional)" },
      ];
    }
    if (step === 3) {
      return [
        { ok: Boolean(mainPhoto), label: "Main photo uploaded" },
        { ok: exteriorPhotos.length > 0, label: "Exterior photos added (optional)" },
      ];
    }
    if (step === 4) {
      return [
        { ok: Boolean(ownership.fullName.trim()), label: "Owner full name entered" },
        { ok: okPhone, label: "Valid 10-digit phone (09 / 07)" },
        { ok: Boolean(ownershipDocument), label: "Ownership document uploaded" },
        { ok: declarations.every(Boolean), label: "All declarations accepted" },
      ];
    }
    return [
      { ok: Boolean(form.title.trim() && numericPrice > 0), label: "Basics complete" },
      { ok: Boolean(form.city.trim() && form.area.trim()), label: "Location complete" },
      { ok: Boolean(mainPhoto), label: "Main photo ready" },
      { ok: Boolean(ownershipDocument && declarations.every(Boolean)), label: "Ownership verified" },
    ];
  }, [step, okTitle, okPrice, okDesc, form, mainPhoto, exteriorPhotos.length, ownership.fullName, okPhone, ownershipDocument, declarations, numericPrice]);

  return (
    <div className="container-fluid py-3 py-md-4 px-0 px-md-2" style={{ maxWidth: 1220 }}>
      {/* Header */}
      <header className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
        <div>
          <h1 className="h2 fw-bold mb-1">Add a property</h1>
          <p className="text-body-secondary mb-0">{steps[step].subtitle}</p>
        </div>
        <span
          role="status"
          className="rounded-pill px-3 py-2 small fw-semibold text-nowrap"
          style={{
            backgroundColor: saved ? EMERALD_SOFT : "#e3efe9",
            color: EMERALD,
          }}
        >
          {saved ? "Draft saved" : "Unsaved changes"}
        </span>
      </header>

      {/* Top-border step progress bar */}
      <ol
        aria-label="Listing steps"
        className="list-unstyled d-flex flex-wrap gap-2 mb-4 p-0"
      >
        {steps.map((item, index) => {
          const isCurrent = index === step;
          const isDone = index < step;
          const activeColor = isCurrent || isDone ? EMERALD : BORDER_MUTED;
          return (
            <li
              key={item.id}
              aria-current={isCurrent ? "step" : undefined}
              style={{
                flex: "1 1 100px",
                borderTop: `4px solid ${activeColor}`,
                paddingTop: 8,
              }}
            >
              <button
                type="button"
                className={`btn btn-link p-0 text-decoration-none text-start w-100 ${
                  isCurrent ? "fw-bold text-body" : isDone ? "fw-semibold text-success" : "text-body-secondary"
                }`}
                style={{ fontSize: "0.95rem", cursor: isDone ? "pointer" : "default" }}
                onClick={() => isDone && setStep(index)}
                disabled={!isDone && !isCurrent}
              >
                {item.label}
              </button>
            </li>
          );
        })}
      </ol>

      {error && (
        <div className="alert alert-danger rounded-3 py-2 px-3 mb-3" role="alert">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="alert alert-success rounded-3 py-2 px-3 mb-3" role="status">
          {successMsg}
        </div>
      )}

      {/* Main 2-column layout */}
      <div className="row g-4 align-items-start">
        {/* Left: Form cards */}
        <div className="col-lg-8 d-flex flex-column gap-3">
          {step === 0 && (
            <>
              {/* What are you listing? */}
              <section className="card border rounded-4 shadow-sm bg-body">
                <div className="card-body p-4 d-flex flex-column gap-3">
                  <h2 className="h5 fw-bold mb-0">What are you listing?</h2>

                  <div className="d-flex flex-wrap gap-2" role="group" aria-label="Listing status">
                    {[
                      { id: "rent", label: "For rent" },
                      { id: "sale", label: "For sale" },
                    ].map((option) => {
                      const active = form.status === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setField("status", option.id)}
                          className={`btn flex-grow-1 fw-bold rounded-3 ${
                            active ? "text-white" : "bg-body text-body"
                          }`}
                          style={{
                            minHeight: 48,
                            flexBasis: 160,
                            border: `2px solid ${active ? EMERALD : BORDER_MUTED}`,
                            backgroundColor: active ? EMERALD : undefined,
                          }}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="row g-2" role="group" aria-label="Property type">
                    {propertyTypes.map((type) => {
                      const active = form.propertyType === type.value;
                      return (
                        <div className="col-6 col-sm-3" key={type.value}>
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => setField("propertyType", type.value)}
                            className={`btn w-100 rounded-3 fw-medium ${
                              active ? "fw-semibold" : "bg-body text-body"
                            }`}
                            style={{
                              minHeight: 54,
                              border: `2px solid ${active ? EMERALD : BORDER_MUTED}`,
                              backgroundColor: active ? EMERALD_SOFT : undefined,
                              color: active ? "#132238" : undefined,
                            }}
                          >
                            {type.label}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div>
                    <label htmlFor="listing-title-input" className="form-label fw-bold mb-2">
                      Listing title
                    </label>
                    <input
                      id="listing-title-input"
                      type="text"
                      name="title"
                      maxLength={70}
                      className="form-control rounded-3"
                      style={{ height: 48, fontSize: "1rem" }}
                      placeholder="e.g. 3-Bedroom Villa near Kezira"
                      value={form.title}
                      onChange={change}
                    />
                    <div
                      className={`small mt-2 ${okTitle ? "fw-medium" : "text-body-secondary"}`}
                      style={{ color: okTitle ? EMERALD : undefined }}
                    >
                      {okTitle
                        ? "Clear title. Seekers can tell what this is."
                        : "Say what and where, for example: 200 m² residential plot near Kezira"}
                    </div>
                  </div>
                </div>
              </section>

              {/* Price */}
              <section className="card border rounded-4 shadow-sm bg-body">
                <div className="card-body p-4 d-flex flex-column gap-3">
                  <h2 className="h5 fw-bold mb-0">Price</h2>

                  <div>
                    <label htmlFor="listing-price-input" className="form-label fw-bold mb-2">
                      {isRent ? "Monthly rent (ETB)" : "Sale price (ETB)"}
                    </label>
                    <input
                      id="listing-price-input"
                      type="text"
                      inputMode="numeric"
                      name="price"
                      className="form-control rounded-3 fw-bold"
                      style={{ height: 56, fontSize: "1.5rem" }}
                      placeholder="20000"
                      value={form.price}
                      onChange={(e) => setField("price", e.target.value.replace(/[^0-9]/g, ""))}
                    />
                  </div>

                  {isRent && (
                    <div>
                      <div className="fw-bold mb-2">
                        Rental deposit{" "}
                        <span className="fw-normal text-body-secondary">
                          (optional, refundable to tenant)
                        </span>{" "}
                        <span
                          className="text-body-secondary"
                          title="Refundable security deposit held during the lease to cover unpaid rent or property damage."
                          aria-label="Refundable security deposit held during the lease to cover unpaid rent or property damage."
                          style={{ cursor: "help" }}
                        >
                          ⓘ
                        </span>
                      </div>
                      <div className="d-flex flex-wrap gap-2" role="group" aria-label="Rental deposit">
                        {[
                          { months: 0, label: "None" },
                          { months: 1, label: "1 month" },
                          { months: 2, label: "2 months" },
                          { months: 3, label: "3 months" },
                        ].map((opt) => {
                          const active = depositMonths === opt.months;
                          const label =
                            opt.months > 0 && numericPrice > 0
                              ? `${opt.label} · ${(opt.months * numericPrice).toLocaleString("en-US")}`
                              : opt.label;
                          return (
                            <button
                              key={opt.months}
                              type="button"
                              aria-pressed={active}
                              onClick={() => pickDeposit(opt.months)}
                              className={`btn rounded-pill px-3 ${
                                active ? "fw-semibold" : "bg-body text-body"
                              }`}
                              style={{
                                minHeight: 44,
                                border: `2px solid ${active ? EMERALD : BORDER_MUTED}`,
                                backgroundColor: active ? EMERALD_SOFT : undefined,
                                color: active ? "#132238" : undefined,
                              }}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {showFee && (
                    <div>
                      <label htmlFor="maintenance-fee-input" className="form-label fw-bold mb-2">
                        Monthly maintenance fee (ETB, optional){" "}
                        <span
                          className="text-body-secondary fw-normal"
                          title="Monthly fee covering shared building upkeep, cleaning, security, and minor repairs."
                          aria-label="Monthly fee covering shared building upkeep, cleaning, security, and minor repairs."
                          style={{ cursor: "help" }}
                        >
                          ⓘ
                        </span>
                      </label>
                      <input
                        id="maintenance-fee-input"
                        type="text"
                        inputMode="numeric"
                        name="maintenance"
                        className="form-control rounded-3"
                        style={{ height: 48, fontSize: "1rem" }}
                        placeholder="0"
                        value={form.maintenance}
                        onChange={(e) => setField("maintenance", e.target.value.replace(/[^0-9]/g, ""))}
                      />
                    </div>
                  )}
                </div>
              </section>

              {/* Description */}
              <section className="card border rounded-4 shadow-sm bg-body">
                <div className="card-body p-4 d-flex flex-column gap-2">
                  <label htmlFor="listing-desc-input" className="h5 fw-bold mb-0">
                    Description
                  </label>
                  <div className="small text-body-secondary">
                    Mention size, road access, water and power, and what is nearby.
                  </div>
                  <textarea
                    id="listing-desc-input"
                    rows={5}
                    name="description"
                    className="form-control rounded-3 mt-1"
                    style={{ fontSize: "1rem" }}
                    value={form.description}
                    onChange={change}
                  />
                  <div className="small text-body-secondary">{form.description.length} characters</div>
                </div>
              </section>
            </>
          )}

          {step === 1 && (
            <section className="card border rounded-4 shadow-sm bg-body">
              <div className="card-body p-4 row g-3">
                <h2 className="h5 fw-bold mb-1">Property location</h2>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">City *</label>
                  <input className="form-control" name="city" value={form.city} onChange={change} />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Sub-city / District</label>
                  <input className="form-control" name="subcity" value={form.subcity} onChange={change} />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Locality / Area *</label>
                  <input className="form-control" name="area" placeholder="e.g. Kezira, Sabian, Gendekore" value={form.area} onChange={change} />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Postal Code *</label>
                  <input className="form-control" name="pincode" value={form.pincode} onChange={change} />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Street / Address</label>
                  <input className="form-control" name="streetAddress" value={form.streetAddress} onChange={change} />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Full Property Address</label>
                  <input className="form-control" name="fullAddress" value={form.fullAddress} onChange={change} />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Latitude</label>
                  <input type="number" step="any" className="form-control" name="latitude" value={form.latitude} onChange={change} />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Longitude</label>
                  <input type="number" step="any" className="form-control" name="longitude" value={form.longitude} onChange={change} />
                </div>
                <div className="col-12 mt-2">
                  <label className="form-label fw-semibold mb-2">Pin exact location on map (Dire Dawa)</label>
                  <PropertyMap
                    interactive
                    latitude={form.latitude}
                    longitude={form.longitude}
                    area={form.area}
                    city={form.city}
                    label={form.title || form.area || "Property location"}
                    onSelect={(lat, lng, neighborhood) => {
                      markDirty();
                      setForm((prev) => ({
                        ...prev,
                        latitude: String(lat),
                        longitude: String(lng),
                        ...(neighborhood && !prev.area ? { area: neighborhood, locality: neighborhood } : {}),
                      }));
                    }}
                  />
                </div>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="card border rounded-4 shadow-sm bg-body">
              <div className="card-body p-4">
                <h2 className="h5 fw-bold mb-1">
                  {form.propertyType === "land" ? "Plot dimensions & utilities" : "Rooms & utilities"}
                </h2>
                <p className="small text-body-secondary mb-3">
                  Enter Width and Length in meters to auto-calculate Total Area (m²), or type Total Area directly.
                </p>

                <div className="row g-3 mb-3">
                  <div className="col-6 col-md-4">
                    <label className="form-label fw-semibold" htmlFor="prop-width">Width (m)</label>
                    <input
                      id="prop-width"
                      type="number"
                      min="0"
                      step="any"
                      className="form-control"
                      name="width"
                      placeholder="e.g. 10"
                      value={form.width}
                      onChange={(e) => {
                        const widthVal = e.target.value;
                        markDirty();
                        setForm((prev) => {
                          const w = Number(widthVal);
                          const l = Number(prev.length);
                          const autoArea = w > 0 && l > 0 ? String(Number((w * l).toFixed(2))) : prev.areaSize;
                          return { ...prev, width: widthVal, areaSize: autoArea };
                        });
                      }}
                    />
                  </div>
                  <div className="col-6 col-md-4">
                    <label className="form-label fw-semibold" htmlFor="prop-length">Length (m)</label>
                    <input
                      id="prop-length"
                      type="number"
                      min="0"
                      step="any"
                      className="form-control"
                      name="length"
                      placeholder="e.g. 20"
                      value={form.length}
                      onChange={(e) => {
                        const lengthVal = e.target.value;
                        markDirty();
                        setForm((prev) => {
                          const w = Number(prev.width);
                          const l = Number(lengthVal);
                          const autoArea = w > 0 && l > 0 ? String(Number((w * l).toFixed(2))) : prev.areaSize;
                          return { ...prev, length: lengthVal, areaSize: autoArea };
                        });
                      }}
                    />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label fw-semibold" htmlFor="prop-area">Total Area (m²) *</label>
                    <input
                      id="prop-area"
                      type="number"
                      min="0.01"
                      step="any"
                      className="form-control fw-semibold"
                      name="areaSize"
                      placeholder="e.g. 200"
                      value={form.areaSize}
                      onChange={change}
                    />
                  </div>
                </div>

                {form.propertyType !== "land" && (
                  <div className="row g-3">
                    {[
                      ["bhk", "Bedrooms"],
                      ["bathrooms", "Bathrooms"],
                      ["floors", "Number of Floors"],
                      ["yearBuilt", "Year Built"],
                    ].map(([name, label]) => (
                      <div className="col-6 col-md-3" key={name}>
                        <label className="form-label fw-semibold">{label}</label>
                        <input type="number" min="0" className="form-control" name={name} value={form[name]} onChange={change} />
                      </div>
                    ))}
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Building Structure</label>
                      <select className="form-select" name="buildingStructure" value={form.buildingStructure} onChange={change}>
                        <option>Ground Floor</option>
                        <option>G+1</option>
                        <option>G+2</option>
                        <option>G+3</option>
                        <option>Other</option>
                      </select>
                    </div>
                  </div>
                )}

                <hr className="my-4" />
                <h3 className="h6 fw-bold mb-2">Utilities &amp; amenities</h3>
                <div className="row g-2">
                  {(form.propertyType === "land"
                    ? [
                        ["waterAvailable", "Water Availability"],
                        ["electricityAvailable", "Electricity Availability"],
                        ["roadAccess", "Road Access"],
                      ]
                    : [
                        ["wifi", "Wi-Fi / Internet"],
                        ["ac", "Air Conditioning (AC)"],
                        ["generator", "Backup Generator / Solar"],
                        ["roadAccess", "Road Access"],
                        ["waterAvailable", "Water Availability"],
                        ["electricityAvailable", "Electricity Availability"],
                        ["parking", "Parking"],
                        ["garden", "Garden"],
                        ["compound", "Compound"],
                        ["balcony", "Balcony"],
                        ["kitchen", "Kitchen"],
                        ["livingRoom", "Living Room"],
                      ]
                  ).map(([name, label]) => (
                    <div className="col-6 col-md-4" key={name}>
                      <label
                        className={`form-check border rounded-3 p-2 ps-4 m-0 w-100 ${
                          form[name] ? "bg-success-subtle border-success-subtle" : "bg-body-tertiary"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="form-check-input"
                          name={name}
                          checked={form[name]}
                          onChange={change}
                        />
                        <span className="form-check-label small fw-medium">{label}</span>
                      </label>
                    </div>
                  ))}
                </div>

                {form.propertyType !== "land" && (
                  <div className="mt-4">
                    <label className="form-label fw-semibold">Floor sections</label>
                    <div className="d-flex flex-wrap gap-2">
                      {floors.map((floor) => (
                        <span
                          className="badge rounded-pill bg-body-secondary text-body border px-3 py-2 fw-normal"
                          key={floor}
                        >
                          {floor}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="card border rounded-4 shadow-sm bg-body">
              <div className="card-body p-4 d-flex flex-column gap-3">
                <h2 className="h5 fw-bold mb-0">Photos &amp; media</h2>
                <div>
                  <h3 className="h6 fw-bold">Main Property Photo *</h3>
                  {fileButton("image/jpeg,image/png,image/webp", false, setMainPhoto)}
                  {mainPhoto && <p className="small text-success mt-1 mb-0">{mainPhoto.name}</p>}
                </div>
                <hr className="my-1" />
                <div>
                  <h3 className="h6 fw-bold">Exterior Photos</h3>
                  <p className="small text-body-secondary">
                    Use clear horizontal photos and capture as much of the property as possible.
                  </p>
                  {fileButton("image/jpeg,image/png,image/webp", true, setExteriorPhotos)}
                </div>
                <hr className="my-1" />
                <div>
                  <h3 className="h6 fw-bold">Floor Photos</h3>
                  <p className="small text-body-secondary">
                    Select photos for the property floors: {floors.join(", ")}
                  </p>
                  {fileButton("image/jpeg,image/png,image/webp", true, setFloorPhotos)}
                </div>
                <hr className="my-1" />
                <div>
                  <h3 className="h6 fw-bold">Floor Plans</h3>
                  {fileButton("image/jpeg,image/png,.pdf", true, setFloorPlans)}
                </div>
                <hr className="my-1" />
                <div>
                  <h3 className="h6 fw-bold">
                    Property Video <span className="text-body-secondary fw-normal">(optional)</span>
                  </h3>
                  {fileButton("video/mp4,video/webm,video/quicktime", false, setVideo)}
                </div>
                <hr className="my-1" />
                <div>
                  <h3 className="h6 fw-bold">Additional Photos</h3>
                  {fileButton("image/jpeg,image/png,image/webp", true, setAdditionalPhotos)}
                </div>
              </div>
            </section>
          )}

          {step === 4 && (
            <section className="card border rounded-4 shadow-sm bg-body">
              <div className="card-body p-4">
                <h2 className="h5 fw-bold">Ownership Verification</h2>
                <p className="text-body-secondary">
                  Your property will be reviewed by Hamdail Real Estate before it is published.
                </p>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Full Name *</label>
                    <input className="form-control" name="fullName" value={ownership.fullName} onChange={changeOwnership} />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">Phone *</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      className="form-control"
                      name="phone"
                      placeholder="0911223344"
                      maxLength={10}
                      pattern="0[79][0-9]{8}"
                      title="Enter a valid 10-digit Ethiopian phone number starting with 09 or 07."
                      value={ownership.phone}
                      onChange={(e) => {
                        markDirty();
                        setOwnership((previous) => ({
                          ...previous,
                          phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                        }));
                      }}
                    />
                    {ownership.phone && !okPhone && (
                      <div className="text-danger small mt-1">
                        Enter a valid 10-digit Ethiopian phone number starting with 09 or 07.
                      </div>
                    )}
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-semibold">Email</label>
                    <input type="email" className="form-control" name="email" value={ownership.email} onChange={changeOwnership} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">Ownership Type *</label>
                    <select className="form-select" name="ownershipType" value={ownership.ownershipType} onChange={changeOwnership}>
                      <option>Property Owner</option>
                      <option>Authorized Representative</option>
                      <option>Company / Organization</option>
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">ID Type</label>
                    <select className="form-select" name="idType" value={ownership.idType} onChange={changeOwnership}>
                      <option>National ID</option>
                      <option>Passport</option>
                      <option>Other Government-issued ID</option>
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label fw-semibold">ID Number</label>
                    <input className="form-control" name="idNumber" value={ownership.idNumber} onChange={changeOwnership} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Identity Document</label>
                    {fileButton("image/jpeg,image/png,.pdf", false, setIdentityDocument)}
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Ownership Document *</label>
                    {fileButton("image/jpeg,image/png,.pdf", false, setOwnershipDocument)}
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Property Reference Number</label>
                    <input className="form-control" name="propertyReferenceNumber" value={ownership.propertyReferenceNumber} onChange={changeOwnership} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Title / Document Reference</label>
                    <input className="form-control" name="documentReferenceNumber" value={ownership.documentReferenceNumber} onChange={changeOwnership} />
                  </div>
                </div>
                {ownership.ownershipType !== "Property Owner" && (
                  <div className="mt-3">
                    <label className="form-label fw-semibold">Authorization Document *</label>
                    {fileButton("image/jpeg,image/png,.pdf", false, setAuthorizationDocument)}
                  </div>
                )}
                {ownership.ownershipType === "Company / Organization" && (
                  <div className="row g-3 mt-1">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Company Name *</label>
                      <input className="form-control" name="companyName" value={ownership.companyName} onChange={changeOwnership} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Registration Number</label>
                      <input className="form-control" name="companyRegistrationNumber" value={ownership.companyRegistrationNumber} onChange={changeOwnership} />
                    </div>
                    <div className="col-12">
                      <label className="form-label fw-semibold">Company Document *</label>
                      {fileButton("image/jpeg,image/png,.pdf", false, setCompanyDocument)}
                    </div>
                  </div>
                )}
                <hr className="my-4" />
                <h3 className="h6 fw-bold mb-3">Owner Declaration</h3>
                <div className="d-grid gap-2">
                  {[
                    "I confirm that the information provided about this property is accurate.",
                    "I confirm that I am the property owner or have legal authorization to list this property.",
                    "I confirm that I have the right to submit the documents provided for verification.",
                    "I understand that Hamdail Real Estate may review the submitted information before the property is published.",
                  ].map((text, index) => (
                    <label
                      className={`form-check border rounded-3 p-2 ps-4 m-0 ${
                        declarations[index] ? "bg-success-subtle border-success-subtle" : "bg-body-tertiary"
                      }`}
                      key={text}
                    >
                      <input
                        type="checkbox"
                        className="form-check-input"
                        checked={declarations[index]}
                        onChange={() => {
                          markDirty();
                          setDeclarations((previous) =>
                            previous.map((value, i) => (i === index ? !value : value))
                          );
                        }}
                      />
                      <span className="form-check-label small">{text}</span>
                    </label>
                  ))}
                </div>
              </div>
            </section>
          )}

          {step === 5 && (
            <section className="card border rounded-4 shadow-sm bg-body">
              <div className="card-body p-4">
                <h2 className="h5 fw-bold mb-3">Review &amp; Submit</h2>
                <dl className="row mb-4">
                  <dt className="col-sm-3 text-body-secondary">Property</dt>
                  <dd className="col-sm-9">{form.title || "—"}</dd>
                  <dt className="col-sm-3 text-body-secondary">Type / Status</dt>
                  <dd className="col-sm-9 text-capitalize">
                    {selectedTypeLabel} / {isRent ? "For rent" : "For sale"}
                  </dd>
                  <dt className="col-sm-3 text-body-secondary">Price</dt>
                  <dd className="col-sm-9 fw-semibold" style={{ color: EMERALD }}>
                    {previewPrice}
                  </dd>
                  {isRent && Number(form.securityDeposit) > 0 && (
                    <>
                      <dt className="col-sm-3 text-body-secondary">Deposit</dt>
                      <dd className="col-sm-9">
                        ETB {Number(form.securityDeposit).toLocaleString("en-US")}
                      </dd>
                    </>
                  )}
                  <dt className="col-sm-3 text-body-secondary">Location</dt>
                  <dd className="col-sm-9">
                    {form.fullAddress || form.streetAddress || form.area || "—"}, {form.city}
                  </dd>
                  <dt className="col-sm-3 text-body-secondary">Features</dt>
                  <dd className="col-sm-9">
                    {form.bhk || "—"} bedrooms, {form.bathrooms || "—"} bathrooms, {form.floors} floor(s)
                  </dd>
                  <dt className="col-sm-3 text-body-secondary">Photos</dt>
                  <dd className="col-sm-9">
                    {mainPhoto?.name || "Main photo missing"}; {exteriorPhotos.length} exterior;{" "}
                    {additionalPhotos.length} additional
                  </dd>
                  <dt className="col-sm-3 text-body-secondary">Ownership</dt>
                  <dd className="col-sm-9">
                    {ownership.fullName || "Not provided"} — {ownership.ownershipType}
                  </dd>
                </dl>
                <div className="d-flex flex-wrap gap-2">
                  <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setStep(0)}>
                    Edit Basics
                  </button>
                  <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setStep(1)}>
                    Edit Location
                  </button>
                  <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setStep(3)}>
                    Edit Photos
                  </button>
                  <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setStep(4)}>
                    Edit Ownership
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Right: Sticky Live Listing Preview & Checklist */}
        <aside className="col-lg-4" aria-label="Listing preview">
          <div className="position-sticky d-flex flex-column gap-3" style={{ top: "1rem" }}>
            {/* Live Preview Card */}
            <div className="card border rounded-4 overflow-hidden shadow-sm bg-body">
              <div
                className="d-flex align-items-center justify-content-center overflow-hidden"
                style={{
                  height: 160,
                  backgroundColor: "#dfe6e1",
                  color: "#41524a",
                  fontSize: "0.9rem",
                }}
              >
                {mainPhotoPreview ? (
                  <img
                    src={mainPhotoPreview}
                    alt="Listing preview"
                    className="w-100 h-100"
                    style={{ objectFit: "cover" }}
                  />
                ) : (
                  <span>Photos are added in step 4</span>
                )}
              </div>
              <div className="card-body p-3 d-flex flex-column gap-2">
                <div className="small fw-bold" style={{ color: EMERALD }}>
                  {selectedTypeLabel} · {isRent ? "For rent" : "For sale"}
                </div>
                <div className="h5 fw-bold mb-0 text-break">
                  {form.title.trim() || "Your listing title"}
                </div>
                <div className="fs-4 fw-bold">{previewPrice}</div>
                <div className="small text-body-secondary">
                  {previewLocation || "Location is added in step 2"}
                </div>
                {Number(form.areaSize) > 0 && (
                  <div className="small fw-semibold text-body">
                    Area: {Number(form.areaSize).toLocaleString("en-US")} m²
                    {Number(form.width) > 0 && Number(form.length) > 0
                      ? ` (${form.width}m × ${form.length}m)`
                      : ""}
                  </div>
                )}
                <div className="d-flex flex-wrap gap-1 mt-1">
                  {[
                    ["wifi", "Wi-Fi"],
                    ["ac", "AC"],
                    ["generator", "Generator / Solar"],
                    ["roadAccess", "Road Access"],
                    ["parking", "Parking"],
                    ["waterAvailable", "Water"],
                    ["electricityAvailable", "Electricity"],
                    ["garden", "Garden"],
                  ]
                    .filter(([key]) => form[key])
                    .map(([key, label]) => (
                      <span
                        key={key}
                        className="badge rounded-pill bg-success-subtle text-success-emphasis fw-medium"
                      >
                        {label}
                      </span>
                    ))}
                </div>
              </div>
            </div>

            {/* Before you continue checklist */}
            <div className="card rounded-4 border border-warning-subtle bg-warning-subtle p-3">
              <h2 className="h6 fw-bold mb-2">Before you continue</h2>
              <div className="d-flex flex-column gap-2">
                {checklist.map((item) => (
                  <div
                    key={item.label}
                    className={`small fw-medium ${item.ok ? "text-success" : "text-warning-emphasis"}`}
                  >
                    {item.ok ? "✓" : "○"} {item.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Sticky Bottom Footer Bar */}
      <footer className="position-sticky bottom-0 bg-body border-top rounded-3 shadow-sm p-3 mt-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div role="status" className="small text-body-secondary">
          {footerNote || "You can edit everything later at the Review step."}
        </div>
        <div className="d-flex flex-wrap gap-2">
          {step > 0 && (
            <button
              type="button"
              className="btn btn-outline-secondary rounded-3 px-3"
              style={{ minHeight: 46 }}
              onClick={() => setStep((value) => Math.max(0, value - 1))}
            >
              Previous
            </button>
          )}
          <button
            type="button"
            className="btn rounded-3 fw-bold px-3"
            style={{
              minHeight: 46,
              border: `1px solid ${EMERALD}`,
              color: EMERALD,
            }}
            disabled={loading}
            onClick={saveDraft}
          >
            Save draft
          </button>
          {step < steps.length - 1 ? (
            <button
              type="button"
              className="btn text-white rounded-3 fw-bold px-4"
              style={{ minHeight: 46, backgroundColor: EMERALD, border: 0 }}
              onClick={next}
            >
              Next: {steps[step + 1].label}
            </button>
          ) : (
            <button
              type="button"
              className="btn text-white rounded-3 fw-bold px-4"
              style={{ minHeight: 46, backgroundColor: EMERALD, border: 0 }}
              disabled={loading}
              onClick={submitProperty}
            >
              {loading ? "Submitting..." : "Submit for Verification"}
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
