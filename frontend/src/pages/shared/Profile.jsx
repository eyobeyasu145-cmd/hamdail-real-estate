import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlineEnvelope,
  HiOutlineMapPin,
  HiOutlinePhone,
  HiOutlineUser,
} from "react-icons/hi2";
import { useAuth } from "../../context/AuthContext";
import { API_URL } from "../../api";

const MAX_PROFILE_IMAGE_SIZE = 5 * 1024 * 1024;
const PROFILE_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function Profile() {
  const { user, setUser, token } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [removeProfilePic, setRemoveProfilePic] = useState(false);
  const profilePhotoInput = useRef(null);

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
      setError("Choose a JPEG, PNG, WebP, or GIF image.");
      return;
    }

    if (file.size > MAX_PROFILE_IMAGE_SIZE) {
      setImageFile(null);
      setImagePreview(null);
      e.target.value = "";
      setError("Profile pictures must be no larger than 5 MB.");
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveProfilePic(false);
    setIsEditing(true);
    setError("");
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
    setIsEditing(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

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
      if (!response.ok) throw new Error(result.message || "Failed to update profile.");

      setUser(result.user);
      setImageFile(null);
      setImagePreview(null);
      setRemoveProfilePic(false);
      setIsEditing(false);
    } catch (err) {
      setError(err.message || "Something went wrong.");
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
  const roleLabel = user?.role === "buyer"
    ? "Tenant"
    : user?.role
      ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
      : "Member";

  const profileDetails = [
    { label: "Full name", value: user?.name, icon: HiOutlineUser },
    { label: "Email", value: user?.email, icon: HiOutlineEnvelope },
    { label: "Phone", value: user?.phone, icon: HiOutlinePhone },
    { label: "Address", value: user?.address, icon: HiOutlineMapPin },
  ];

  return (
    <div className="container py-4" style={{ maxWidth: 860 }}>
      <header className="mb-4">
        <h1 className="h3 fw-bold mb-1" id="profile-title">My profile</h1>
        <p className="text-body-secondary mb-0">
          Manage your personal details and profile photo.
        </p>
      </header>

      <div className="d-flex flex-column gap-3">
        {/* Identity hero card */}
        <section className="card border shadow-sm rounded-4 overflow-hidden" aria-labelledby="profile-name">
          <div className="brand-surface" style={{ height: 84 }} />
          <div className="card-body d-flex flex-wrap align-items-center gap-3 px-4 pb-4 pt-0">
            <div
              className="rounded-circle bg-warning text-dark fw-bold d-inline-flex align-items-center justify-content-center border border-4 border-body shadow-sm overflow-hidden flex-shrink-0"
              style={{ width: 84, height: 84, marginTop: -36, fontSize: "1.6rem" }}
            >
              {profileImage && !removeProfilePic ? (
                <img
                  src={profileImage}
                  alt={`${user?.name || "Your"} profile`}
                  className="w-100 h-100 object-fit-cover"
                />
              ) : (
                <span aria-hidden="true">{initials}</span>
              )}
            </div>

            <div className="flex-grow-1 min-w-0 pt-2">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <h2 className="h5 fw-bold mb-0 text-truncate" id="profile-name">
                  {user?.name || "Your profile"}
                </h2>
                <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis">
                  {roleLabel}
                </span>
              </div>
              <p className="text-body-secondary small mb-0 text-truncate">
                {user?.email || "Email not provided"}
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => profilePhotoInput.current?.click()}
              >
                Change photo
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
            <h2 className="h6 fw-bold mb-0" id="profile-details-title">Personal details</h2>
            {!isEditing && (
              <button
                type="button"
                className="btn btn-warning btn-sm fw-semibold text-dark"
                onClick={() => {
                  setError("");
                  setIsEditing(true);
                }}
              >
                Edit profile
              </button>
            )}
          </div>

          <div className="card-body p-4">
            {error && <div className="alert alert-danger" role="alert">{error}</div>}

            {isEditing ? (
              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fw-semibold" htmlFor="profile-name-input">Full name</label>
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
                    <label className="form-label fw-semibold" htmlFor="profile-email">Email</label>
                    <input
                      id="profile-email"
                      type="email"
                      className="form-control"
                      value={user?.email || ""}
                      readOnly
                      aria-describedby="profile-email-note"
                    />
                    <div id="profile-email-note" className="form-text">
                      Email address cannot be changed here.
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label fw-semibold" htmlFor="profile-phone">Phone</label>
                    <input
                      id="profile-phone"
                      type="tel"
                      name="phone"
                      className="form-control"
                      value={formData.phone}
                      onChange={handleChange}
                      autoComplete="tel"
                    />
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label fw-semibold" htmlFor="profile-address">Address</label>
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

                <p className="text-body-secondary small mt-3 mb-1">
                  JPEG, PNG, WebP, or GIF. Maximum size: 5 MB.
                </p>
                {profileImage && !removeProfilePic && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-danger p-0 mb-3"
                    onClick={handleRemoveImage}
                  >
                    Remove profile photo
                  </button>
                )}

                <div className="d-flex justify-content-end gap-2 pt-3 border-top mt-3">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={handleCancel}
                    disabled={loading}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-success" disabled={loading}>
                    {loading ? "Saving..." : "Save changes"}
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
                        <dd className="small fw-bold mb-0 text-truncate">{value || "Not provided"}</dd>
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
          <div className="card-body p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <h2 className="h6 fw-bold mb-1" id="profile-security-title">Password &amp; security</h2>
              <p className="text-body-secondary small mb-0">
                Use a strong password you don't use on other sites.
              </p>
            </div>
            <Link to="/reset-password" className="btn btn-outline-secondary btn-sm fw-semibold">
              Change password
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Profile;
