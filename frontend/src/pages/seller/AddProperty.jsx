import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { API_URL } from "../../api";

const steps = ["Basic Information", "Location", "Features", "Photos & Media", "Ownership", "Review"];

const initialForm = {
  title: "", description: "", price: "", status: "sale", propertyType: "house",
  bhk: "", bathrooms: "", areaSize: "", yearBuilt: "", city: "Dire Dawa",
  subcity: "", area: "", locality: "", streetAddress: "", fullAddress: "", pincode: "",
  latitude: "", longitude: "", floors: 1, buildingStructure: "Ground Floor",
  parking: false, garden: false, compound: false, balcony: false, kitchen: false,
  livingRoom: false, waterAvailable: false, electricityAvailable: false,
  securityDeposit: "", maintenance: "", amenities: [],
};

export default function AddProperty() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [mainPhoto, setMainPhoto] = useState(null);
  const [exteriorPhotos, setExteriorPhotos] = useState([]);
  const [floorPhotos, setFloorPhotos] = useState([]);
  const [floorPlans, setFloorPlans] = useState([]);
  const [additionalPhotos, setAdditionalPhotos] = useState([]);
  const [video, setVideo] = useState(null);
  const [ownership, setOwnership] = useState({
    fullName: "", phone: "", email: "", idType: "National ID", idNumber: "",
    ownershipType: "Property Owner", propertyReferenceNumber: "",
    documentReferenceNumber: "", companyName: "", companyRegistrationNumber: "",
  });
  const [identityDocument, setIdentityDocument] = useState(null);
  const [ownershipDocument, setOwnershipDocument] = useState(null);
  const [authorizationDocument, setAuthorizationDocument] = useState(null);
  const [companyDocument, setCompanyDocument] = useState(null);
  const [declarations, setDeclarations] = useState([false, false, false, false]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const floors = useMemo(() => {
    const count = Math.max(1, Number(form.floors) || 1);
    return ["Ground Floor", ...Array.from({ length: count - 1 }, (_, i) => `${i + 1}${i === 0 ? "st" : i === 1 ? "nd" : i === 2 ? "rd" : "th"} Floor`)];
  }, [form.floors]);

  const change = ({ target: { name, value, type, checked } }) =>
    setForm((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : value }));
  const changeOwnership = ({ target: { name, value } }) =>
    setOwnership((previous) => ({ ...previous, [name]: value }));

  const validateStep = () => {
    if (step === 0 && (!form.title.trim() || !form.description.trim() || !form.price || !form.propertyType)) {
      return "Complete the required basic information.";
    }
    if (step === 1 && (!form.city.trim() || !form.area.trim() || !form.pincode.trim())) {
      return "City, area/neighborhood, and postal code are required.";
    }
    if (step === 3 && !mainPhoto) return "A main property photo is required.";
    if (step === 4) {
      if (!ownership.fullName.trim() || !ownership.phone.trim() || !ownership.ownershipType) return "Complete the required owner information.";
      if (!ownershipDocument) return "An ownership document is required.";
      if (ownership.ownershipType !== "Property Owner" && !authorizationDocument) return "An authorization document is required.";
      if (ownership.ownershipType === "Company / Organization" && (!ownership.companyName.trim() || !companyDocument)) return "Company name and company document are required.";
      if (!declarations.every(Boolean)) return "All owner declarations must be checked.";
    }
    return "";
  };

  const next = () => {
    const message = validateStep();
    if (message) { setError(message); return; }
    setError("");
    setStep((value) => Math.min(value + 1, steps.length - 1));
  };

  const appendFiles = (body) => {
    if (mainPhoto) body.append("images", mainPhoto);
    exteriorPhotos.forEach((file) => body.append("images", file));
  };

  const createDraft = async () => {
    if (!mainPhoto) { setError("A main property photo is required."); return null; }
    setLoading(true); setError("");
    try {
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) => body.append(key, Array.isArray(value) ? JSON.stringify(value) : value));
      appendFiles(body);
      const response = await fetch(`${API_URL}/api/properties`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Could not save the draft.");
      return result.property;
    } catch (err) { setError(err.message); return null; } finally { setLoading(false); }
  };

  const saveDraft = async () => {
    const property = await createDraft();
    if (property) { alert("Draft saved."); navigate("/my-properties"); }
  };

  const submitProperty = async () => {
    const message = validateStep();
    if (message) { setError(message); return; }
    const property = await createDraft();
    if (!property) return;
    setLoading(true); setError("");
    try {
      const body = new FormData();
      body.append("ownershipInfo", JSON.stringify(ownership));
      declarations.forEach((value, index) => body.append([
        "declarationAccurate", "declarationAuthorized", "declarationDocuments", "declarationReview",
      ][index], String(value)));
      if (identityDocument) body.append("identityDocument", identityDocument);
      if (ownershipDocument) body.append("ownershipDocument", ownershipDocument);
      if (authorizationDocument) body.append("authorizationDocument", authorizationDocument);
      if (companyDocument) body.append("companyDocument", companyDocument);
      exteriorPhotos.forEach((file) => body.append("exteriorPhotos", file));
      if (mainPhoto) body.append("mainPhoto", mainPhoto);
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
        method: "POST", headers: { Authorization: `Bearer ${token}` }, body,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Could not submit the property.");
      alert("Property submitted for Hamdail verification.");
      navigate("/my-properties");
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };

  const fileButton = (accept, multiple, setter) => (
    <input
      className="form-control"
      type="file"
      accept={accept}
      multiple={multiple}
      onChange={(event) => setter(multiple ? Array.from(event.target.files || []) : event.target.files?.[0] || null)}
    />
  );

  const progress = Math.round(((step + 1) / steps.length) * 100);

  return (
    <div className="container py-4 pb-5" style={{ maxWidth: 1020 }}>
      <header className="mb-4">
        <p className="text-uppercase small fw-bold text-success mb-1">Share a home with the community</p>
        <h1 className="h2 fw-bold mb-1">Add a property</h1>
        <p className="text-body-secondary mb-0">
          Create a clear, compelling listing. Your progress is saved as a draft whenever you are ready.
        </p>
      </header>

      <div
        className="progress mb-3 rounded-pill"
        style={{ height: 8 }}
        role="progressbar"
        aria-label="Listing completion"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="progress-bar bg-success rounded-pill" style={{ width: `${progress}%` }} />
      </div>

      <div className="card border shadow-sm rounded-4 mb-4">
        <div className="card-body p-2 d-flex flex-wrap gap-2 overflow-x-auto">
          {steps.map((label, index) => (
            <button
              type="button"
              key={label}
              className={`btn btn-sm fw-semibold text-nowrap ${
                index === step ? "btn-success" : index < step ? "btn-outline-success" : "btn-outline-secondary"
              }`}
              onClick={() => index < step && setStep(index)}
            >
              {index + 1}. {label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {step === 0 && (
        <div className="card border shadow-sm rounded-4">
          <div className="card-body p-4 row g-3">
            <div className="col-md-8"><label className="form-label fw-semibold">Property Title *</label><input className="form-control" name="title" value={form.title} onChange={change} /></div>
            <div className="col-md-4"><label className="form-label fw-semibold">Listing Status *</label><select className="form-select" name="status" value={form.status} onChange={change}><option value="sale">For Sale</option><option value="rent">For Rent</option></select></div>
            <div className="col-md-6"><label className="form-label fw-semibold">Property Type *</label><select className="form-select" name="propertyType" value={form.propertyType} onChange={change}><option value="house">House</option><option value="apartment">Apartment</option><option value="villa">Villa</option><option value="land">Land</option><option value="commercial">Commercial Property</option><option value="office">Office</option><option value="shop">Shop</option><option value="other">Other</option></select></div>
            <div className="col-md-6"><label className="form-label fw-semibold">{form.status === "rent" ? "Monthly Rent *" : "Price *"}</label><input type="number" min="1" className="form-control" name="price" value={form.price} onChange={change} /></div>
            {form.status === "rent" && (
              <>
                <div className="col-md-6">
                  <label className="form-label fw-semibold" htmlFor="security-deposit-input">
                    Rental Deposit{" "}
                    <span
                      className="text-body-secondary"
                      title="Refundable security deposit held during the lease to cover unpaid rent or property damage."
                      aria-label="Refundable security deposit held during the lease to cover unpaid rent or property damage."
                      style={{ cursor: "help" }}
                    >
                      ⓘ
                    </span>
                  </label>
                  <input id="security-deposit-input" type="number" min="0" className="form-control" name="securityDeposit" value={form.securityDeposit} onChange={change} />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold" htmlFor="maintenance-fee-input">
                    Maintenance Fee{" "}
                    <span
                      className="text-body-secondary"
                      title="Monthly fee covering shared building upkeep, cleaning, security, and minor repairs."
                      aria-label="Monthly fee covering shared building upkeep, cleaning, security, and minor repairs."
                      style={{ cursor: "help" }}
                    >
                      ⓘ
                    </span>
                  </label>
                  <input id="maintenance-fee-input" type="number" min="0" className="form-control" name="maintenance" value={form.maintenance} onChange={change} />
                </div>
              </>
            )}
            <div className="col-12"><label className="form-label fw-semibold">Description *</label><textarea className="form-control" rows="4" name="description" value={form.description} onChange={change} /></div>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="card border shadow-sm rounded-4">
          <div className="card-body p-4 row g-3">
            <div className="col-md-6"><label className="form-label fw-semibold">City *</label><input className="form-control" name="city" value={form.city} onChange={change} /></div>
            <div className="col-md-6"><label className="form-label fw-semibold">Sub-city / District</label><input className="form-control" name="subcity" value={form.subcity} onChange={change} /></div>
            <div className="col-md-6"><label className="form-label fw-semibold">Locality / Area *</label><input className="form-control" name="area" value={form.area} onChange={change} /></div>
            <div className="col-md-6"><label className="form-label fw-semibold">Postal Code *</label><input className="form-control" name="pincode" value={form.pincode} onChange={change} /></div>
            <div className="col-md-6"><label className="form-label fw-semibold">Street / Address</label><input className="form-control" name="streetAddress" value={form.streetAddress} onChange={change} /></div>
            <div className="col-md-6"><label className="form-label fw-semibold">Full Property Address</label><input className="form-control" name="fullAddress" value={form.fullAddress} onChange={change} /></div>
            <div className="col-md-6"><label className="form-label fw-semibold">Latitude</label><input type="number" step="any" className="form-control" name="latitude" value={form.latitude} onChange={change} /></div>
            <div className="col-md-6"><label className="form-label fw-semibold">Longitude</label><input type="number" step="any" className="form-control" name="longitude" value={form.longitude} onChange={change} /></div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="card border shadow-sm rounded-4">
          <div className="card-body p-4">
            <div className="row g-3">
              {[["bhk","Bedrooms"],["bathrooms","Bathrooms"],["floors","Number of Floors"],["yearBuilt","Year Built"]].map(([name,label]) => (
                <div className="col-6 col-md-3" key={name}>
                  <label className="form-label fw-semibold">{label}</label>
                  <input type="number" min="0" className="form-control" name={name} value={form[name]} onChange={change} />
                </div>
              ))}
              <div className="col-md-6">
                <label className="form-label fw-semibold">Building Structure</label>
                <select className="form-select" name="buildingStructure" value={form.buildingStructure} onChange={change}>
                  <option>Ground Floor</option><option>G+1</option><option>G+2</option><option>G+3</option><option>Other</option>
                </select>
              </div>
            </div>
            <hr className="my-4" />
            <div className="row g-2">
              {[["parking","Parking"],["garden","Garden"],["compound","Compound"],["balcony","Balcony"],["kitchen","Kitchen"],["livingRoom","Living Room"],["waterAvailable","Water Availability"],["electricityAvailable","Electricity Availability"]].map(([name,label]) => (
                <div className="col-6 col-md-3" key={name}>
                  <label className={`form-check border rounded-3 p-2 ps-4 m-0 w-100 ${form[name] ? "bg-success-subtle border-success-subtle" : "bg-body-tertiary"}`}>
                    <input type="checkbox" className="form-check-input" name={name} checked={form[name]} onChange={change} />
                    <span className="form-check-label small fw-medium">{label}</span>
                  </label>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <label className="form-label fw-semibold">Floor sections</label>
              <div className="d-flex flex-wrap gap-2">
                {floors.map((floor) => (
                  <span className="badge rounded-pill bg-body-secondary text-body border px-3 py-2 fw-normal" key={floor}>
                    {floor}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="card border shadow-sm rounded-4">
          <div className="card-body p-4 d-flex flex-column gap-3">
            <div>
              <h2 className="h6 fw-bold">Main Property Photo *</h2>
              {fileButton("image/jpeg,image/png,image/webp", false, setMainPhoto)}
              {mainPhoto && <p className="small text-success mt-1 mb-0">{mainPhoto.name}</p>}
            </div>
            <hr className="my-1" />
            <div>
              <h2 className="h6 fw-bold">Exterior Photos</h2>
              <p className="small text-body-secondary">Use clear horizontal photos and capture as much of the property as possible.</p>
              {fileButton("image/jpeg,image/png,image/webp", true, setExteriorPhotos)}
            </div>
            <hr className="my-1" />
            <div>
              <h2 className="h6 fw-bold">Floor Photos</h2>
              <p className="small text-body-secondary">Select photos for the property floors: {floors.join(", ")}</p>
              {fileButton("image/jpeg,image/png,image/webp", true, setFloorPhotos)}
            </div>
            <hr className="my-1" />
            <div>
              <h2 className="h6 fw-bold">Floor Plans</h2>
              {fileButton("image/jpeg,image/png,.pdf", true, setFloorPlans)}
            </div>
            <hr className="my-1" />
            <div>
              <h2 className="h6 fw-bold">Property Video <span className="text-body-secondary fw-normal">(optional)</span></h2>
              {fileButton("video/mp4,video/webm,video/quicktime", false, setVideo)}
            </div>
            <hr className="my-1" />
            <div>
              <h2 className="h6 fw-bold">Additional Photos</h2>
              {fileButton("image/jpeg,image/png,image/webp", true, setAdditionalPhotos)}
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="card border shadow-sm rounded-4">
          <div className="card-body p-4">
            <h2 className="h5 fw-bold">Ownership Verification</h2>
            <p className="text-body-secondary">Your property will be reviewed by Hamdail Real Estate before it is published.</p>
            <div className="row g-3">
              <div className="col-md-6"><label className="form-label fw-semibold">Full Name *</label><input className="form-control" name="fullName" value={ownership.fullName} onChange={changeOwnership} /></div>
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
                  onChange={(e) =>
                    setOwnership((previous) => ({
                      ...previous,
                      phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                    }))
                  }
                />
                {ownership.phone && !/^0[79]\d{8}$/.test(ownership.phone) && (
                  <div className="text-danger small mt-1">
                    Enter a valid 10-digit Ethiopian phone number starting with 09 or 07.
                  </div>
                )}
              </div>
              <div className="col-md-3"><label className="form-label fw-semibold">Email</label><input type="email" className="form-control" name="email" value={ownership.email} onChange={changeOwnership} /></div>
              <div className="col-md-4"><label className="form-label fw-semibold">Ownership Type *</label><select className="form-select" name="ownershipType" value={ownership.ownershipType} onChange={changeOwnership}><option>Property Owner</option><option>Authorized Representative</option><option>Company / Organization</option></select></div>
              <div className="col-md-4"><label className="form-label fw-semibold">ID Type</label><select className="form-select" name="idType" value={ownership.idType} onChange={changeOwnership}><option>National ID</option><option>Passport</option><option>Other Government-issued ID</option></select></div>
              <div className="col-md-4"><label className="form-label fw-semibold">ID Number</label><input className="form-control" name="idNumber" value={ownership.idNumber} onChange={changeOwnership} /></div>
              <div className="col-md-6"><label className="form-label fw-semibold">Identity Document</label>{fileButton("image/jpeg,image/png,.pdf", false, setIdentityDocument)}</div>
              <div className="col-md-6"><label className="form-label fw-semibold">Ownership Document *</label>{fileButton("image/jpeg,image/png,.pdf", false, setOwnershipDocument)}</div>
              <div className="col-md-6"><label className="form-label fw-semibold">Property Reference Number</label><input className="form-control" name="propertyReferenceNumber" value={ownership.propertyReferenceNumber} onChange={changeOwnership} /></div>
              <div className="col-md-6"><label className="form-label fw-semibold">Title / Document Reference</label><input className="form-control" name="documentReferenceNumber" value={ownership.documentReferenceNumber} onChange={changeOwnership} /></div>
            </div>
            {ownership.ownershipType !== "Property Owner" && (
              <div className="mt-3">
                <label className="form-label fw-semibold">Authorization Document *</label>
                {fileButton("image/jpeg,image/png,.pdf", false, setAuthorizationDocument)}
              </div>
            )}
            {ownership.ownershipType === "Company / Organization" && (
              <div className="row g-3 mt-1">
                <div className="col-md-6"><label className="form-label fw-semibold">Company Name *</label><input className="form-control" name="companyName" value={ownership.companyName} onChange={changeOwnership} /></div>
                <div className="col-md-6"><label className="form-label fw-semibold">Registration Number</label><input className="form-control" name="companyRegistrationNumber" value={ownership.companyRegistrationNumber} onChange={changeOwnership} /></div>
                <div className="col-12"><label className="form-label fw-semibold">Company Document *</label>{fileButton("image/jpeg,image/png,.pdf", false, setCompanyDocument)}</div>
              </div>
            )}
            <hr className="my-4" />
            <h2 className="h6 fw-bold mb-3">Owner Declaration</h2>
            <div className="d-grid gap-2">
              {[
                "I confirm that the information provided about this property is accurate.",
                "I confirm that I am the property owner or have legal authorization to list this property.",
                "I confirm that I have the right to submit the documents provided for verification.",
                "I understand that Hamdail Real Estate may review the submitted information before the property is published.",
              ].map((text, index) => (
                <label
                  className={`form-check border rounded-3 p-2 ps-4 m-0 ${declarations[index] ? "bg-success-subtle border-success-subtle" : "bg-body-tertiary"}`}
                  key={text}
                >
                  <input
                    type="checkbox"
                    className="form-check-input"
                    checked={declarations[index]}
                    onChange={() => setDeclarations((previous) => previous.map((value, i) => i === index ? !value : value))}
                  />
                  <span className="form-check-label small">{text}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="card border shadow-sm rounded-4">
          <div className="card-body p-4">
            <h2 className="h5 fw-bold mb-3">Review &amp; Submit</h2>
            <dl className="row mb-4">
              <dt className="col-sm-3 text-body-secondary">Property</dt><dd className="col-sm-9">{form.title}</dd>
              <dt className="col-sm-3 text-body-secondary">Type / Status</dt><dd className="col-sm-9 text-capitalize">{form.propertyType} / {form.status}</dd>
              <dt className="col-sm-3 text-body-secondary">Price</dt><dd className="col-sm-9 fw-semibold text-success">ETB {Number(form.price || 0).toLocaleString()}</dd>
              <dt className="col-sm-3 text-body-secondary">Location</dt><dd className="col-sm-9">{form.fullAddress || form.streetAddress || form.area}, {form.city}</dd>
              <dt className="col-sm-3 text-body-secondary">Features</dt><dd className="col-sm-9">{form.bhk || "—"} bedrooms, {form.bathrooms || "—"} bathrooms, {form.floors} floor(s)</dd>
              <dt className="col-sm-3 text-body-secondary">Photos</dt><dd className="col-sm-9">{mainPhoto?.name || "Main photo missing"}; {exteriorPhotos.length} exterior; {additionalPhotos.length} additional</dd>
              <dt className="col-sm-3 text-body-secondary">Ownership</dt><dd className="col-sm-9">{ownership.fullName || "Not provided"} — {ownership.ownershipType}</dd>
            </dl>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setStep(0)}>Edit Property</button>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setStep(3)}>Edit Photos</button>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setStep(4)}>Edit Ownership</button>
            </div>
          </div>
        </div>
      )}

      <div className="sticky-bottom bg-body border-top rounded-3 shadow-sm p-3 mt-4 d-flex flex-wrap justify-content-between gap-2">
        <button type="button" className="btn btn-outline-secondary" disabled={step === 0} onClick={() => setStep((value) => value - 1)}>
          Previous
        </button>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-success" disabled={loading} onClick={saveDraft}>
            Save Draft
          </button>
          {step < steps.length - 1 ? (
            <button type="button" className="btn btn-success" onClick={next}>Next</button>
          ) : (
            <button type="button" className="btn btn-success" disabled={loading} onClick={submitProperty}>
              {loading ? "Submitting..." : "Submit for Verification"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
