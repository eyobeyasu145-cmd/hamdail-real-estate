import { Link, useNavigate } from "react-router-dom";
import {
  HiOutlineArrowLeft,
  HiOutlineArrowRightOnRectangle,
  HiOutlineBars3,
  HiOutlineLifebuoy,
} from "react-icons/hi2";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import AdminSidebar from "./AdminSidebar";
import BuyerSidebar from "./BuyerSidebar";
import SellerSidebar from "./SellerSidebar";
import ThemeToggle from "./common/ThemeToggle";

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();

  const isAdmin = user?.role === "admin";
  const isTenant = user?.role === "buyer";
  const amharic = language === "am";

  const copy = amharic
    ? {
        signOut: "ውጣ",
        support: "ድጋፍ",
        back: "ተመለስ",
        menu: "ማውጫ",
        profile: "መገለጫ ይመልከቱ",
        roleTenant: "ተከራይ",
      }
    : {
        signOut: "Sign out",
        support: "Support",
        back: "Back",
        menu: "Menu",
        profile: "View profile",
        roleTenant: "Tenant",
      };

  const displayName = user?.name || user?.email || "Your account";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const roleLabel = isTenant
    ? copy.roleTenant
    : user?.role === "seller"
      ? "Owner"
      : user?.role || "Member";

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleBack = () => {
    const historyIndex = window.history.state?.idx;
    if (typeof historyIndex === "number" && historyIndex > 0) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  return (
    <div className="d-lg-flex min-vh-100 bg-body-tertiary">
      {/* Unified responsive sidebar (Bootstrap offcanvas on mobile, sticky rail on lg+) */}
      <aside
        className="offcanvas-lg offcanvas-start brand-surface text-white sidebar-lg-fixed d-flex flex-column shadow"
        tabIndex="-1"
        id="dashboardSidebar"
        aria-labelledby="dashboardSidebarLabel"
      >
        <div className="offcanvas-header d-lg-none border-bottom border-light border-opacity-10 px-3 py-3">
          <Link
            to="/"
            id="dashboardSidebarLabel"
            className="d-flex align-items-center gap-2 text-white text-decoration-none fw-bold fs-5"
          >
            <img
              src="/real-estate/hamdail-icon.png"
              alt=""
              width="32"
              height="32"
              className="rounded-circle object-fit-cover border border-light border-opacity-25"
            />
            <span>Hamdail</span>
          </Link>
          <button
            type="button"
            className="btn-close btn-close-white"
            data-bs-dismiss="offcanvas"
            data-bs-target="#dashboardSidebar"
            aria-label="Close navigation"
          />
        </div>

        <div className="offcanvas-body d-flex flex-column flex-grow-1 p-3 overflow-y-auto">
          <Link
            to="/"
            className="d-none d-lg-flex align-items-center gap-2 text-white text-decoration-none fw-bold fs-5 px-2 mb-4"
          >
            <img
              src="/real-estate/hamdail-icon.png"
              alt=""
              width="34"
              height="34"
              className="rounded-circle object-fit-cover border border-light border-opacity-25"
            />
            <span>Hamdail</span>
          </Link>

          <Link
            to="/profile"
            className="d-flex align-items-center gap-3 p-2 mb-4 rounded-3 border border-light border-opacity-10 bg-white bg-opacity-10 text-white text-decoration-none"
            title={displayName}
          >
            {user?.profilePic ? (
              <img
                src={user.profilePic}
                alt=""
                width="42"
                height="42"
                className="rounded-circle object-fit-cover flex-shrink-0"
              />
            ) : (
              <span
                className="rounded-circle bg-warning text-dark fw-bold d-inline-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: 42, height: 42 }}
              >
                {initials}
              </span>
            )}
            <span className="d-flex flex-column overflow-hidden">
              <strong className="small text-truncate">{displayName}</strong>
              <span className="text-white-50 text-capitalize small">{roleLabel}</span>
              <span className="text-warning small fw-semibold">{copy.profile}</span>
            </span>
          </Link>

          <div className="flex-grow-1">
            {isAdmin ? (
              <AdminSidebar />
            ) : isTenant ? (
              <BuyerSidebar />
            ) : (
              <SellerSidebar />
            )}
          </div>

          <div className="d-flex flex-column gap-2 pt-3 mt-4 border-top border-light border-opacity-10">
            <div className="d-flex gap-2">
              <ThemeToggle className="btn-outline-light flex-grow-1" />
              <select
                className="form-select form-select-sm bg-dark bg-opacity-25 text-white border-light border-opacity-25 w-auto"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                aria-label="Language"
              >
                <option value="en" className="text-dark">EN</option>
                <option value="am" className="text-dark">አማ</option>
              </select>
            </div>
            <Link
              to="/contact"
              className="btn btn-link nav-link text-start text-white-50 text-decoration-none d-flex align-items-center gap-2 px-2 py-2"
            >
              <HiOutlineLifebuoy size={20} />
              <span>{copy.support}</span>
            </Link>
            <button
              type="button"
              className="btn btn-outline-light btn-sm d-flex align-items-center justify-content-center gap-2"
              onClick={handleLogout}
            >
              <HiOutlineArrowRightOnRectangle size={18} />
              <span>{copy.signOut}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-grow-1 d-flex flex-column min-w-0">
        <header className="sticky-top bg-body border-bottom px-3 px-lg-4 py-2 d-flex align-items-center justify-content-between gap-2 shadow-sm">
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-lg-none d-inline-flex align-items-center gap-1"
              data-bs-toggle="offcanvas"
              data-bs-target="#dashboardSidebar"
              aria-controls="dashboardSidebar"
              aria-label={copy.menu}
            >
              <HiOutlineBars3 size={20} aria-hidden="true" />
              <span className="d-none d-sm-inline">{copy.menu}</span>
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
              onClick={handleBack}
              aria-label={copy.back}
            >
              <HiOutlineArrowLeft size={16} aria-hidden="true" />
              <span>{copy.back}</span>
            </button>
          </div>

          <div className="d-flex align-items-center gap-2">
            <ThemeToggle className="btn-outline-secondary" compact />
            <button
              type="button"
              className="btn btn-outline-danger btn-sm d-none d-sm-inline-flex align-items-center gap-1"
              onClick={handleLogout}
            >
              <HiOutlineArrowRightOnRectangle size={16} />
              <span>{copy.signOut}</span>
            </button>
          </div>
        </header>

        <div className="flex-grow-1">{children}</div>
      </div>
    </div>
  );
}
