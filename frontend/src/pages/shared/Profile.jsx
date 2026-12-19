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
import "./Profile.css";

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
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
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

      if (imageFile) {
        data.append("profilePic", imageFile);
      }

      if (removeProfilePic) {
        data.append("removeProfilePic", "true");
      }

      const response = await fetch(`${API_URL}/api/users/profile`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: data,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to update profile.");
      }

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
    <main className="profile-page">
      <header className="profile-page-heading">
        <h1 id="profile-title">My profile</h1>
        <p>Manage your personal details and profile photo.</p>
      </header>

      <section className="profile-hero-card" aria-labelledby="profile-name">
        <div className="profile-cover" />
        <div className="profile-identity">
          <div className="profile-avatar">
            {profileImage && !removeProfilePic ? (
              <img src={profileImage} alt={`${user?.name || "Your"} profile`} />
            ) : (
              <span aria-hidden="true">{initials}</span>
            )}
          </div>
          <div className="profile-identity-copy">
            <div className="profile-name-line">
              <h2 id="profile-name">{user?.name || "Your profile"}</h2>
              <span className="profile-role-badge">{roleLabel}</span>
            </div>
            <p>{user?.email || "Email not provided"}</p>
          </div>
          <button
            type="button"
            className="profile-change-photo"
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
      </section>

      <section className="profile-section-card" aria-labelledby="profile-details-title">
        <header className="profile-section-heading">
          <h2 id="profile-details-title">Personal details</h2>
          {!isEditing && (
            <button
              type="button"
              className="profile-edit-button"
              onClick={() => {
                setError("");
                setIsEditing(true);
              }}
            >
              Edit profile
            </button>
          )}
        </header>

        <div className="profile-content">
          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          {isEditing ? (
            <form onSubmit={handleSubmit}>
              <div className="profile-fields">
                <div className="profile-field">
                  <label className="form-label" htmlFor="profile-name">Full name</label>
                  <input
                    id="profile-name"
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

                <div className="profile-field">
                  <label className="form-label" htmlFor="profile-email">Email</label>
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

                <div className="profile-field">
                  <label className="form-label" htmlFor="profile-phone">Phone</label>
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

                <div className="profile-field">
                  <label className="form-label" htmlFor="profile-address">Address</label>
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

              <p className="profile-image-note">
                JPEG, PNG, WebP, or GIF. Maximum size: 5 MB.
              </p>
              {profileImage && !removeProfilePic && (
                <button
                  type="button"
                  className="profile-remove-photo"
                  onClick={handleRemoveImage}
                >
                  Remove profile photo
                </button>
              )}

              <div className="profile-footer">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={handleCancel}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-success"
                  disabled={loading}
                >
                  {loading ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          ) : (
            <dl className="profile-details">
              {profileDetails.map(({ label, value, icon: Icon }) => (
                <div className="profile-detail" key={label}>
                  <span className="profile-detail-icon" aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <div>
                    <dt>{label}</dt>
                    <dd>{value || "Not provided"}</dd>
                  </div>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      <section className="profile-security-card" aria-labelledby="profile-security-title">
        <div>
          <h2 id="profile-security-title">Password &amp; security</h2>
          <p>Use a strong password you don't use on other sites.</p>
        </div>
        <Link to="/reset-password" className="profile-change-password">
          Change password
        </Link>
      </section>
    </main>
  );
}

export default Profile;
