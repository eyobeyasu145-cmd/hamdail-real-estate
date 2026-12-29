import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlineEnvelope,
  HiOutlineMapPin,
  HiOutlinePhone,
  HiOutlineUser,
} from "react-icons/hi2";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { API_URL } from "../../api";

const MAX_PROFILE_IMAGE_SIZE = 5 * 1024 * 1024;
const PROFILE_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function Profile() {
  const { user, setUser, token, login } = useAuth();
  const { language } = useLanguage();
  const am = language === "am";

  const copy = am
    ? {
        title: "የእኔ መገለጫ",
        subtitle: "የግል መረጃዎን እና የመገለጫ ፎቶዎን ያስተዳድሩ።",
        changePhoto: "ፎቶ ቀይር",
        personalDetails: "የግል መረጃዎች",
        editProfile: "መገለጫ አርትዕ",
        fullName: "ሙሉ ስም",
        email: "ኢሜይል",
        emailNote: "ኢሜይል አድራሻ እዚህ መቀየር አይቻልም።",
        phone: "ስልክ",
        address: "አድራሻ",
        notProvided: "አልተሰጠም",
        imageHint: "JPEG, PNG, WebP ወይም GIF። ከፍተኛ መጠን: 5 MB።",
        removePhoto: "የመገለጫ ፎቶ አስወግድ",
        cancel: "ሰርዝ",
        saving: "በማስቀመጥ ላይ…",
        saveChanges: "ለውጦችን አስቀምጥ",
        securityTitle: "የይለፍ ቃል እና ደህንነት",
        securityDesc: "በሌሎች ድረ-ገጾች የማይጠቀሙበት ጠንካራ የይለፍ ቃል ይጠቀሙ።",
        changePassword: "የይለፍ ቃል ቀይር",
        updateSuccess: "መገለጫዎ በተሳካ ሁኔታ ተዘምኗል።",
        invalidImage: "እባክዎ JPEG, PNG, WebP ወይም GIF ምስል ይምረጡ።",
        oversizeImage: "የመገለጫ ፎቶ ከ5 MB መብለጥ የለበትም።",
        updateFailed: "መገለጫን ማዘመን አልተቻለም።",
        roleTenant: "ተከራይ",
        roleAdmin: "አስተዳዳሪ",
        roleOwner: "የንብረት ባለቤት",
        roleAgent: "ወኪል",
        roleMember: "አባል",
        yourProfile: "የእርስዎ መገለጫ",
      }
    : {
        title: "My profile",
        subtitle: "Manage your personal details and profile photo.",
        changePhoto: "Change photo",
        personalDetails: "Personal details",
        editProfile: "Edit profile",
        fullName: "Full name",
        email: "Email",
        emailNote: "Email address cannot be changed here.",
        phone: "Phone",
        address: "Address",
        notProvided: "Not provided",
        imageHint: "JPEG, PNG, WebP, or GIF. Maximum size: 5 MB.",
        removePhoto: "Remove profile photo",
        cancel: "Cancel",
        saving: "Saving...",
        saveChanges: "Save changes",
        securityTitle: "Password & security",
        securityDesc: "Use a strong password you don't use on other sites.",
        changePassword: "Change password",
        updateSuccess: "Your profile has been updated.",
        invalidImage: "Choose a JPEG, PNG, WebP, or GIF image.",
        oversizeImage: "Profile pictures must be no larger than 5 MB.",
        updateFailed: "Failed to update profile.",
        roleTenant: "Tenant",
        roleAdmin: "Admin",
        roleOwner: "Property Owner",
        roleAgent: "Agent",
        roleMember: "Member",
        yourProfile: "Your profile",
      };

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [removeProfilePic, setRemoveProfilePic] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const profilePhotoInput = useRef(null);

  const handlePasswordChangeSubmit = async (event) => {
    event.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");
    if (passwordForm.newPassword.length < 8 || passwordForm.newPassword.length > 64) {
      setPasswordError("Use 8 to 64 characters for your new password.");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    setPasswordBusy(true);
    try {
      const response = await fetch(`${API_URL}/api/users/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not update password.");
      if (result.user && result.token) {
        login(result.user, result.token);
      }
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPasswordSuccess(result.message || "Your password has been updated.");
      setShowPasswordForm(false);
    } catch (err) {
      setPasswordError(err.message || "Could not update password.");
    } finally {
      setPasswordBusy(false);
    }
  };

  const [formData, setFormData] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    address: user?.address || "",
  });

  useEffect(() => {
    setFormData({
      name: user?.name || "",
      phone: user?.phone || "",
      address: user?.address || "",
    });
  }, [user]);

  useEffect(() => {
    if (!imagePreview) return undefined;
    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!PROFILE_IMAGE_TYPES.has(file.type)) {
      setImageFile(null);
      setImagePreview(null);
      e.target.value = "";
      setError(copy.invalidImage);
      return;
    }

    if (file.size > MAX_PROFILE_IMAGE_SIZE) {
      setImageFile(null);
      setImagePreview(null);
      e.target.value = "";
      setError(copy.oversizeImage);
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveProfilePic(false);
    setIsEditing(true);
    setError("");
    setSuccess("");
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setRemoveProfilePic(true);
  };

  const handleCancel = () => {
    setFormData({
      name: user?.name || "",
      phone: user?.phone || "",
      address: user?.address || "",
    });
    setImageFile(null);
    setImagePreview(null);
    setRemoveProfilePic(false);
    setError("");
    setSuccess("");
    setIsEditing(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const data = new FormData();
      data.append("name", formData.name);
      data.append("phone", formData.phone);
      data.append("address", formData.address);
      if (imageFile) data.append("profilePic", imageFile);
      if (removeProfilePic) data.append("removeProfilePic", "true");

      const response = await fetch(`${API_URL}/api/users/profile`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: data,
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.message || copy.updateFailed);

      setUser(result.user);
      setImageFile(null);
      setImagePreview(null);
      setRemoveProfilePic(false);
      setIsEditing(false);
      setSuccess(copy.updateSuccess);
    } catch (err) {
      setError(err.message || copy.updateFailed);
    } finally {
      setLoading(false);
    }
  };

  const profileImage = imagePreview || user?.profilePic || "";
  const initials = (user?.name || "U")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const roleLabel =
    user?.role === "buyer"
      ? copy.roleTenant
      : user?.role === "admin"
        ? copy.roleAdmin
        : user?.role === "seller"
          ? copy.roleOwner
          : user?.role === "agent"
            ? copy.roleAgent
            : copy.roleMember;

  const profileDetails = [
    { label: copy.fullName, value: user?.name, icon: HiOutlineUser },
    { label: copy.email, value: user?.email, icon: HiOutlineEnvelope },
    { label: copy.phone, value: user?.phone, icon: HiOutlinePhone },
    { label: copy.address, value: user?.address, icon: HiOutlineMapPin },
  ];

  const isAdmin = user?.role === "admin";
  const isOwner = user?.role === "seller";
  const isAgent = user?.role === "agent";

  return (
    <div className="container py-4" style={{ maxWidth: 860 }}>
      <header className="mb-4">
        <h1 className="h3 fw-bold mb-1" id="profile-title">{copy.title}</h1>
        <p className="text-body-secondary mb-0">{copy.subtitle}</p>
      </header>

      {success && (
        <div className="alert alert-success alert-dismissible fade show" role="status">
          {success}
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setSuccess("")}
          />
        </div>
      )}

      <div className="d-flex flex-column gap-3">
        {/* Identity hero card */}
        <section className="card border shadow-sm rounded-4 overflow-hidden" aria-labelledby="profile-name">
          <div
            className={isAdmin ? "admin-surface" : isAgent ? "agent-surface" : isOwner ? "owner-surface" : "brand-surface"}
            style={{ height: 84 }}
          />
          <div className="card-body d-flex flex-wrap align-items-center gap-3 px-4 pb-4 pt-0">
            <div
              className="rounded-circle bg-warning text-dark fw-bold d-inline-flex align-items-center justify-content-center border border-4 border-body shadow-sm overflow-hidden flex-shrink-0"
              style={{ width: 84, height: 84, marginTop: -36, fontSize: "1.6rem" }}
            >
              {profileImage && !removeProfilePic ? (
                <img
                  src={profileImage}
                  alt={`${user?.name || copy.yourProfile}`}
                  className="w-100 h-100 object-fit-cover"
                />
              ) : (
                <span aria-hidden="true">{initials}</span>
              )}
            </div>

            <div className="flex-grow-1 min-w-0 pt-2">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <h2 className="h5 fw-bold mb-0 text-truncate" id="profile-name">
                  {user?.name || copy.yourProfile}
                </h2>
                <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis">
                  {roleLabel}
                </span>
              </div>
              <p className="text-body-secondary small mb-0 text-truncate">
                {user?.email || copy.notProvided}
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => profilePhotoInput.current?.click()}
              >
                {copy.changePhoto}
              </button>
              <input
                ref={profilePhotoInput}
                id="profile-photo-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="visually-hidden"
                onChange={handleImageChange}
              />
            </div>
          </div>
        </section>

        {/* Personal details */}
        <section className="card border shadow-sm rounded-4 overflow-hidden" aria-labelledby="profile-details-title">
          <div className="card-header bg-transparent d-flex justify-content-between align-items-center gap-2 px-4 py-3">
            <h2 className="h6 fw-bold mb-0" id="profile-details-title">{copy.personalDetails}</h2>
            {!isEditing && (
              <button
                type="button"
                className="btn btn-warning btn-sm fw-semibold text-dark"
                onClick={() => {
                  setError("");
                  setSuccess("");
                  setIsEditing(true);
                }}
              >
                {copy.editProfile}
              </button>
            )}
          </div>

          <div className="card-body p-4">
            {error && <div className="alert alert-danger" role="alert">{error}</div>}

            {isEditing ? (
              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fw-semibold" htmlFor="profile-name-input">{copy.fullName}</label>
                    <input
                      id="profile-name-input"
                      type="text"
                      name="name"
                      className="form-control"
                      value={formData.name}
                      onChange={handleChange}
                      autoComplete="name"
                      maxLength={120}
                      required
                    />
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label fw-semibold" htmlFor="profile-email">{copy.email}</label>
                    <input
                      id="profile-email"
                      type="email"
                      className="form-control"
                      value={user?.email || ""}
                      readOnly
                      aria-describedby="profile-email-note"
                    />
                    <div id="profile-email-note" className="form-text">
                      {copy.emailNote}
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label fw-semibold" htmlFor="profile-phone">{copy.phone}</label>
                    <input
                      id="profile-phone"
                      type="tel"
                      inputMode="numeric"
                      name="phone"
                      className="form-control"
                      placeholder="0911223344"
                      maxLength={10}
                      pattern="0[79][0-9]{8}"
                      title="Enter a valid 10-digit Ethiopian phone number starting with 09 or 07."
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                        })
                      }
                      autoComplete="tel"
                    />
                    {formData.phone && !/^0[79]\d{8}$/.test(formData.phone) && (
                      <div className="text-danger small mt-1">
                        Enter a valid 10-digit Ethiopian phone number starting with 09 or 07.
                      </div>
                    )}
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label fw-semibold" htmlFor="profile-address">{copy.address}</label>
                    <input
                      id="profile-address"
                      type="text"
                      name="address"
                      className="form-control"
                      value={formData.address}
                      onChange={handleChange}
                      autoComplete="street-address"
                    />
                  </div>
                </div>

                <p className="text-body-secondary small mt-3 mb-1">{copy.imageHint}</p>
                {profileImage && !removeProfilePic && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-danger p-0 mb-3"
                    onClick={handleRemoveImage}
                  >
                    {copy.removePhoto}
                  </button>
                )}

                <div className="d-flex justify-content-end gap-2 pt-3 border-top mt-3">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={handleCancel}
                    disabled={loading}
                  >
                    {copy.cancel}
                  </button>
                  <button type="submit" className="btn btn-success" disabled={loading}>
                    {loading ? copy.saving : copy.saveChanges}
                  </button>
                </div>
              </form>
            ) : (
              <dl className="row g-3 mb-0">
                {profileDetails.map(({ label, value, icon: Icon }) => (
                  <div className="col-12 col-md-6" key={label}>
                    <div className="d-flex align-items-center gap-3 p-3 rounded-3 bg-body-tertiary border h-100">
                      <span
                        className="rounded-3 bg-success-subtle text-success d-inline-flex align-items-center justify-content-center flex-shrink-0"
                        style={{ width: 38, height: 38 }}
                        aria-hidden="true"
                      >
                        <Icon size={18} />
                      </span>
                      <div className="min-w-0">
                        <dt className="small text-body-secondary fw-semibold mb-0">{label}</dt>
                        <dd className="small fw-bold mb-0 text-truncate">{value || copy.notProvided}</dd>
                      </div>
                    </div>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>

        {/* Security card */}
        <section className="card border shadow-sm rounded-4" aria-labelledby="profile-security-title">
          <div className="card-body p-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <h2 className="h6 fw-bold mb-1" id="profile-security-title">{copy.securityTitle}</h2>
                <p className="text-body-secondary small mb-0">{copy.securityDesc}</p>
              </div>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm fw-semibold"
                onClick={() => {
                  setPasswordError("");
                  setPasswordSuccess("");
                  setShowPasswordForm((prev) => !prev);
                }}
              >
                {showPasswordForm ? copy.cancel : copy.changePassword}
              </button>
            </div>

            {passwordSuccess && (
              <div className="alert alert-success small py-2 mt-3 mb-0" role="status">
                {passwordSuccess}
              </div>
            )}

            {showPasswordForm && (
              <form className="row g-3 mt-2 pt-3 border-top" onSubmit={handlePasswordChangeSubmit}>
                {passwordError && (
                  <div className="col-12">
                    <div className="alert alert-danger small py-2 mb-0" role="alert">
                      {passwordError}
                    </div>
                  </div>
                )}
                <div className="col-12 col-md-4">
                  <label className="form-label small fw-semibold" htmlFor="current-password">
                    {am ? "የአሁኑ የይለፍ ቃል" : "Current password"}
                  </label>
                  <input
                    id="current-password"
                    type="password"
                    className="form-control form-control-sm"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label small fw-semibold" htmlFor="new-password">
                    {am ? "አዲስ የይለፍ ቃል (8–64)" : "New password (8–64)"}
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    className="form-control form-control-sm"
                    minLength={8}
                    maxLength={64}
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label small fw-semibold" htmlFor="confirm-new-password">
                    {am ? "አዲስ የይለፍ ቃል ያረጋግጡ" : "Confirm new password"}
                  </label>
                  <input
                    id="confirm-new-password"
                    type="password"
                    className="form-control form-control-sm"
                    minLength={8}
                    maxLength={64}
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12 d-flex justify-content-end gap-2">
                  <button type="submit" className="btn btn-success btn-sm" disabled={passwordBusy}>
                    {passwordBusy ? copy.saving : copy.changePassword}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>

        {/* Finish your profile checklist (shared across all roles) */}
        {(() => {
          const checklist = [
            { label: am ? "ሙሉ ስም ተሞልቷል" : "Full name added", done: Boolean(user?.name) },
            { label: am ? "ኢሜይል ተረጋግጧል" : "Email verified", done: Boolean(user?.emailVerified) },
            { label: am ? "የስልክ ቁጥር (09/07...)" : "10-digit phone number added", done: Boolean(user?.phone && /^0[79]\d{8}$/.test(user.phone)) },
            { label: am ? "አድራሻ ተሞልቷል" : "Address added", done: Boolean(user?.address) },
            { label: am ? "የመገለጫ ፎቶ ተሰቅሏል" : "Profile photo uploaded", done: Boolean(user?.profilePic) },
          ];
          const doneCount = checklist.filter((item) => item.done).length;
          const percent = Math.round((doneCount / checklist.length) * 100);
          return (
            <section className="card border shadow-sm rounded-4" aria-labelledby="profile-checklist-title">
              <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                  <h2 className="h6 fw-bold mb-0" id="profile-checklist-title">
                    {am ? "መገለጫዎን ያጠናቅቁ" : "Finish your profile"}
                  </h2>
                  <span className="small fw-bold text-success">{percent}%</span>
                </div>
                <div className="progress rounded-pill mb-3" style={{ height: 7 }}>
                  <div
                    className="progress-bar bg-success rounded-pill"
                    role="progressbar"
                    style={{ width: `${percent}%` }}
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  />
                </div>
                <div className="row g-2 small">
                  {checklist.map((item) => (
                    <div className="col-12 col-sm-6" key={item.label}>
                      <span className={item.done ? "text-success fw-semibold" : "text-body-secondary"}>
                        {item.done ? "✓" : "○"} {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        })()}
      </div>
    </div>
  );
}

export default Profile;
