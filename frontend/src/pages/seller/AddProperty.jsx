import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { API_URL } from "../../api";
import "./AddProperty.css";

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

  const fileButton = (label, accept, multiple, setter) => (
    <input className="form-control" type="file" accept={accept} multiple={multiple}
      onChange={(event) => setter(multiple ? Array.from(event.target.files || []) : event.target.files?.[0] || null)} />
  );

  return (
    <div className="container add-property-page">
      <header className="add-property-heading">
        <p className="eyebrow">Share a home with the community</p>
        <h1>Add a property</h1>
        <p>
          Create a clear, compelling listing. Your progress is saved as a draft
          whenever you are ready.
        </p>
      </header>
      <div className="progress mb-4" role="progressbar" aria-label="Listing completion" aria-valuenow={Math.round(((step + 1) / steps.length) * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-bar bg-success" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
      </div>
      <div className="d-flex flex-wrap property-step-list">
        {steps.map((label, index) => (
          <button type="button" key={label} className={`btn btn-sm ${index === step ? "btn-success" : "btn-outline-secondary"}`} onClick={() => index < step && setStep(index)}>{index + 1}. {label}</button>
        ))}
      </div>
      {error && <div className="alert alert-danger">{error}</div>}

      {step === 0 && (
        <div className="card"><div className="card-body row g-3">
          <div className="col-md-8"><label className="form-label">Property Title *</label><input className="form-control" name="title" value={form.title} onChange={change} /></div>
          <div className="col-md-4"><label className="form-label">Listing Status *</label><select className="form-select" name="status" value={form.status} onChange={change}><option value="sale">For Sale</option><option value="rent">For Rent</option></select></div>
          <div className="col-md-6"><label className="form-label">Property Type *</label><select className="form-select" name="propertyType" value={form.propertyType} onChange={change}><option value="house">House</option><option value="apartment">Apartment</option><option value="villa">Villa</option><option value="land">Land</option><option value="commercial">Commercial Property</option><option value="office">Office</option><option value="shop">Shop</option><option value="other">Other</option></select></div>
          <div className="col-md-6"><label className="form-label">{form.status === "rent" ? "Monthly Rent *" : "Price *"}</label><input type="number" min="1" className="form-control" name="price" value={form.price} onChange={change} /></div>
          {form.status === "rent" && <><div className="col-md-6"><label className="form-label">Rental Deposit</label><input type="number" min="0" className="form-control" name="securityDeposit" value={form.securityDeposit} onChange={change} /></div><div className="col-md-6"><label className="form-label">Maintenance Fee</label><input type="number" min="0" className="form-control" name="maintenance" value={form.maintenance} onChange={change} /></div></>}
          <div className="col-12"><label className="form-label">Description *</label><textarea className="form-control" rows="4" name="description" value={form.description} onChange={change} /></div>
        </div></div>
      )}

      {step === 1 && (
        <div className="card"><div className="card-body row g-3">
          <div className="col-md-6"><label className="form-label">City *</label><input className="form-control" name="city" value={form.city} onChange={change} /></div>
          <div className="col-md-6"><label className="form-label">Sub-city / District</label><input className="form-control" name="subcity" value={form.subcity} onChange={change} /></div>
          <div className="col-md-6"><label className="form-label">Locality / Area *</label><input className="form-control" name="area" value={form.area} onChange={change} /></div>
          <div className="col-md-6"><label className="form-label">Postal Code *</label><input className="form-control" name="pincode" value={form.pincode} onChange={change} /></div>
          <div className="col-md-6"><label className="form-label">Street / Address</label><input className="form-control" name="streetAddress" value={form.streetAddress} onChange={change} /></div>
          <div className="col-md-6"><label className="form-label">Full Property Address</label><input className="form-control" name="fullAddress" value={form.fullAddress} onChange={change} /></div>
          <div className="col-md-6"><label className="form-label">Latitude</label><input type="number" step="any" className="form-control" name="latitude" value={form.latitude} onChange={change} /></div>
          <div className="col-md-6"><label className="form-label">Longitude</label><input type="number" step="any" className="form-control" name="longitude" value={form.longitude} onChange={change} /></div>
        </div></div>
      )}

      {step === 2 && (
        <div className="card"><div className="card-body">
          <div className="row g-3">
            {[["bhk","Bedrooms"],["bathrooms","Bathrooms"],["floors","Number of Floors"],["yearBuilt","Year Built"]].map(([name,label]) => <div className="col-md-3" key={name}><label className="form-label">{label}</label><input type="number" min="0" className="form-control" name={name} value={form[name]} onChange={change} /></div>)}
            <div className="col-md-6"><label className="form-label">Building Structure</label><select className="form-select" name="buildingStructure" value={form.buildingStructure} onChange={change}><option>Ground Floor</option><option>G+1</option><option>G+2</option><option>G+3</option><option>Other</option></select></div>
          </div>
          <hr />
          <div className="row g-2">
            {[["parking","Parking"],["garden","Garden"],["compound","Compound"],["balcony","Balcony"],["kitchen","Kitchen"],["livingRoom","Living Room"],["waterAvailable","Water Availability"],["electricityAvailable","Electricity Availability"]].map(([name,label]) => <div className="col-md-3" key={name}><label className="form-check"><input type="checkbox" className="form-check-input" name={name} checked={form[name]} onChange={change} /> <span className="form-check-label">{label}</span></label></div>)}
          </div>
          <div className="mt-3"><label className="form-label">Floor sections</label><div className="d-flex flex-wrap gap-2">{floors.map((floor) => <span className="badge text-bg-light border" key={floor}>{floor}</span>)}</div></div>
        </div></div>
      )}

      {step === 3 && (
        <div className="card"><div className="card-body">
          <h2 className="h5">Main Property Photo *</h2>{fileButton("Main photo", "image/jpeg,image/png,image/webp", false, setMainPhoto)}
          {mainPhoto && <p className="small text-success mt-2">{mainPhoto.name}</p>}
          <hr /><h2 className="h5">Exterior Photos</h2><p className="small text-muted">Use clear horizontal photos and try to capture as much of the property as possible.</p>{fileButton("Exterior", "image/jpeg,image/png,image/webp", true, setExteriorPhotos)}
          <hr /><h2 className="h5">Floor Photos</h2><p className="small text-muted">Select photos for the property floors. {floors.join(", ")}</p>{fileButton("Floor photos", "image/jpeg,image/png,image/webp", true, setFloorPhotos)}
          <hr /><h2 className="h5">Floor Plans</h2>{fileButton("Floor plans", "image/jpeg,image/png,.pdf", true, setFloorPlans)}
          <hr /><h2 className="h5">Property Video <span className="text-muted">(optional)</span></h2>{fileButton("Video", "video/mp4,video/webm,video/quicktime", false, setVideo)}
          <hr /><h2 className="h5">Additional Photos</h2>{fileButton("Additional", "image/jpeg,image/png,image/webp", true, setAdditionalPhotos)}
        </div></div>
      )}

      {step === 4 && (
        <div className="card"><div className="card-body">
          <h2 className="h5">Ownership Verification</h2><p className="text-muted">Your property will be reviewed by Hamdail Real Estate before it is published.</p>
          <div className="row g-3">
            <div className="col-md-6"><label className="form-label">Full Name *</label><input className="form-control" name="fullName" value={ownership.fullName} onChange={changeOwnership} /></div>
            <div className="col-md-3"><label className="form-label">Phone *</label><input className="form-control" name="phone" value={ownership.phone} onChange={changeOwnership} /></div>
            <div className="col-md-3"><label className="form-label">Email</label><input type="email" className="form-control" name="email" value={ownership.email} onChange={changeOwnership} /></div>
            <div className="col-md-4"><label className="form-label">Ownership Type *</label><select className="form-select" name="ownershipType" value={ownership.ownershipType} onChange={changeOwnership}><option>Property Owner</option><option>Authorized Representative</option><option>Company / Organization</option></select></div>
            <div className="col-md-4"><label className="form-label">ID Type</label><select className="form-select" name="idType" value={ownership.idType} onChange={changeOwnership}><option>National ID</option><option>Passport</option><option>Other Government-issued ID</option></select></div>
            <div className="col-md-4"><label className="form-label">ID Number</label><input className="form-control" name="idNumber" value={ownership.idNumber} onChange={changeOwnership} /></div>
            <div className="col-md-6"><label className="form-label">Identity Document</label>{fileButton("Identity", "image/jpeg,image/png,.pdf", false, setIdentityDocument)}</div>
            <div className="col-md-6"><label className="form-label">Ownership Document *</label>{fileButton("Ownership", "image/jpeg,image/png,.pdf", false, setOwnershipDocument)}</div>
            <div className="col-md-6"><label className="form-label">Property Reference Number</label><input className="form-control" name="propertyReferenceNumber" value={ownership.propertyReferenceNumber} onChange={changeOwnership} /></div>
            <div className="col-md-6"><label className="form-label">Title / Document Reference</label><input className="form-control" name="documentReferenceNumber" value={ownership.documentReferenceNumber} onChange={changeOwnership} /></div>
          </div>
          {ownership.ownershipType !== "Property Owner" && <div className="mt-3"><label className="form-label">Authorization Document *</label>{fileButton("Authorization", "image/jpeg,image/png,.pdf", false, setAuthorizationDocument)}</div>}
          {ownership.ownershipType === "Company / Organization" && <div className="row g-3 mt-1"><div className="col-md-6"><label className="form-label">Company Name *</label><input className="form-control" name="companyName" value={ownership.companyName} onChange={changeOwnership} /></div><div className="col-md-6"><label className="form-label">Registration Number</label><input className="form-control" name="companyRegistrationNumber" value={ownership.companyRegistrationNumber} onChange={changeOwnership} /></div><div className="col-12"><label className="form-label">Company Document *</label>{fileButton("Company", "image/jpeg,image/png,.pdf", false, setCompanyDocument)}</div></div>}
          <hr /><h2 className="h6">Owner Declaration</h2>
          {["I confirm that the information provided about this property is accurate.","I confirm that I am the property owner or have legal authorization to list this property.","I confirm that I have the right to submit the documents provided for verification.","I understand that Hamdail Real Estate may review the submitted information before the property is published."].map((text,index) => <label className="form-check mb-2" key={text}><input type="checkbox" className="form-check-input" checked={declarations[index]} onChange={() => setDeclarations((previous) => previous.map((value,i) => i === index ? !value : value))} /> <span className="form-check-label">{text}</span></label>)}
        </div></div>
      )}

      {step === 5 && (
        <div className="card"><div className="card-body">
          <h2 className="h5">Review & Submit</h2>
          <dl className="row"><dt className="col-sm-3">Property</dt><dd className="col-sm-9">{form.title}</dd><dt className="col-sm-3">Type / Status</dt><dd className="col-sm-9">{form.propertyType} / {form.status}</dd><dt className="col-sm-3">Price</dt><dd className="col-sm-9">ETB {Number(form.price || 0).toLocaleString()}</dd><dt className="col-sm-3">Location</dt><dd className="col-sm-9">{form.fullAddress || form.streetAddress || form.area}, {form.city}</dd><dt className="col-sm-3">Features</dt><dd className="col-sm-9">{form.bedrooms || form.bhk || "—"} bedrooms, {form.bathrooms || "—"} bathrooms, {form.floors} floor(s)</dd><dt className="col-sm-3">Photos</dt><dd className="col-sm-9">{mainPhoto?.name || "Main photo missing"}; {exteriorPhotos.length} exterior; {additionalPhotos.length} additional</dd><dt className="col-sm-3">Ownership</dt><dd className="col-sm-9">{ownership.fullName || "Not provided"} — {ownership.ownershipType}</dd></dl>
          <button type="button" className="btn btn-outline-secondary me-2" onClick={() => setStep(0)}>Edit Property</button>
          <button type="button" className="btn btn-outline-secondary me-2" onClick={() => setStep(3)}>Edit Photos</button>
          <button type="button" className="btn btn-outline-secondary me-2" onClick={() => setStep(4)}>Edit Ownership</button>
        </div></div>
      )}

      <div className="d-flex justify-content-between mt-4">
        <button type="button" className="btn btn-outline-secondary" disabled={step === 0} onClick={() => setStep((value) => value - 1)}>Previous</button>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-success" disabled={loading} onClick={saveDraft}>Save Draft</button>
          {step < steps.length - 1 ? <button type="button" className="btn btn-success" onClick={next}>Next</button> : <button type="button" className="btn btn-success" disabled={loading} onClick={submitProperty}>{loading ? "Submitting..." : "Submit for Verification"}</button>}
        </div>
      </div>
    </div>
  );
}
