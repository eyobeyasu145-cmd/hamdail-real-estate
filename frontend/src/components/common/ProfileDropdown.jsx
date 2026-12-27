import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  HiChevronDown,
  HiOutlineArrowRightOnRectangle,
  HiOutlineSquares2X2,
  HiOutlineUser,
} from "react-icons/hi2";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";

export default function ProfileDropdown({ variant = "auto" }) {
  const { user, logout } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const containerRef = useRef(null);

  const am = language === "am";
  const isDarkSurface = variant === "dark";

  const copy = am
    ? {
        dashboard: "ዳሽቦርድ",
        profile: "የእኔ መገለጫ",
        signOut: "ውጣ",
        menuLabel: "የመለያ ማውጫ",
        roleAdmin: "አስተዳዳሪ",
        roleOwner: "የንብረት ባለቤት",
        roleTenant: "ተከራይ",
        roleAgent: "ወኪል",
        roleMember: "አባል",
        fallbackName: "መለያዎ",
      }
    : {
        dashboard: "Dashboard",
        profile: "My Profile",
        signOut: "Sign out",
        menuLabel: "Account menu",
        roleAdmin: "Admin",
        roleOwner: "Property Owner",
        roleTenant: "Tenant",
        roleAgent: "Agent",
        roleMember: "Member",
        fallbackName: "Account",
      };

  useEffect(() => {
    setAvatarError(false);
  }, [user?.profilePic]);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const displayName = user.name || user.email || copy.fallbackName;
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const roleLabel =
    user.role === "admin"
      ? copy.roleAdmin
      : user.role === "seller"
        ? copy.roleOwner
        : user.role === "agent"
          ? copy.roleAgent
          : user.role === "buyer"
            ? copy.roleTenant
            : copy.roleMember;

  const dashboardPath =
    user.role === "admin"
      ? "/admin-dashboard"
      : ["seller", "agent"].includes(user.role)
        ? "/seller-dashboard"
        : user.role === "buyer"
          ? "/buyer-dashboard"
          : "/properties";

  const handleLogout = () => {
    setOpen(false);
    logout();
    navigate("/");
  };

  return (
    <div className="position-relative" ref={containerRef}>
      <button
        type="button"
        className={`btn btn-sm d-inline-flex align-items-center gap-2 rounded-pill px-2 py-1 border ${
          isDarkSurface
            ? "text-white bg-white bg-opacity-10 border-light border-opacity-25"
            : "text-body bg-body-tertiary border-secondary-subtle"
        }`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={copy.menuLabel}
      >
        {user.profilePic && !avatarError ? (
          <img
            src={user.profilePic}
            alt=""
            width="32"
            height="32"
            className="rounded-circle object-fit-cover flex-shrink-0 border border-light border-opacity-25"
            onError={() => setAvatarError(true)}
          />
        ) : (
          <span
            className="rounded-circle bg-warning text-dark fw-bold d-inline-flex align-items-center justify-content-center flex-shrink-0"
            style={{ width: 32, height: 32, fontSize: "0.75rem" }}
            aria-hidden="true"
          >
            {initials}
          </span>
        )}

        <span className="d-none d-sm-flex flex-column text-start lh-sm overflow-hidden" style={{ maxWidth: 145 }}>
          <span className="fw-bold small text-truncate">{displayName}</span>
          <span
            className={`text-truncate ${isDarkSurface ? "text-white-50" : "text-body-secondary"}`}
            style={{ fontSize: "0.7rem" }}
          >
            {roleLabel}
          </span>
        </span>

        <HiChevronDown
          size={16}
          className={`flex-shrink-0 profile-chevron${open ? " profile-chevron-open" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          className="dropdown-menu dropdown-menu-end show shadow border rounded-3 p-2 position-absolute end-0 mt-2"
          role="menu"
          style={{ minWidth: 205, zIndex: 1080 }}
        >
          <Link
            to={dashboardPath}
            className="dropdown-item rounded-2 d-flex align-items-center gap-2 py-2"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <HiOutlineSquares2X2 size={18} aria-hidden="true" />
            <span>{copy.dashboard}</span>
          </Link>

          <Link
            to="/profile"
            className="dropdown-item rounded-2 d-flex align-items-center gap-2 py-2"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <HiOutlineUser size={18} aria-hidden="true" />
            <span>{copy.profile}</span>
          </Link>

          <hr className="dropdown-divider my-1" />

          <button
            type="button"
            className="dropdown-item rounded-2 d-flex align-items-center gap-2 py-2 text-danger"
            role="menuitem"
            onClick={handleLogout}
          >
            <HiOutlineArrowRightOnRectangle size={18} aria-hidden="true" />
            <span>{copy.signOut}</span>
          </button>
        </div>
      )}
    </div>
  );
}
