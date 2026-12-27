import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  HiOutlineArrowLeft,
  HiOutlineArrowRightOnRectangle,
  HiOutlineBars3,
  HiOutlineBell,
  HiOutlineCheckBadge,
  HiOutlineExclamationTriangle,
  HiOutlineLifebuoy,
  HiOutlineMagnifyingGlass,
} from "react-icons/hi2";
import { API_URL } from "../api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import AdminSidebar from "./AdminSidebar";
import BuyerSidebar from "./BuyerSidebar";
import SellerSidebar from "./SellerSidebar";
import ThemeToggle from "./common/ThemeToggle";
import ProfileDropdown from "./common/ProfileDropdown";

export default function DashboardLayout({ children }) {
  const { user, token, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const [adminPendingCount, setAdminPendingCount] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");

  const cleanupMobileDrawer = () => {
    const sidebarEl = document.getElementById("dashboardSidebar");
    if (sidebarEl) {
      const Offcanvas = window.bootstrap?.Offcanvas;
      const instance = Offcanvas?.getInstance?.(sidebarEl);
      if (instance) {
        instance.hide();
      } else {
        sidebarEl.classList.remove("show", "hiding", "showing");
        sidebarEl.removeAttribute("aria-modal");
        sidebarEl.removeAttribute("role");
      }
    }
    document.querySelectorAll(".offcanvas-backdrop, .modal-backdrop").forEach((el) => el.remove());
    document.body.classList.remove("modal-open");
    document.body.style.overflow = "";
    document.body.style.paddingRight = "";
  };

  useEffect(() => {
    cleanupMobileDrawer();
    return () => {
      cleanupMobileDrawer();
    };
  }, [pathname, hash]);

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
        roleAdmin: "አስተዳዳሪ",
        roleOwner: "የንብረት ባለቤት",
        roleAgent: "ወኪል",
        roleMember: "አባል",
        verified: "ተረጋግጧል",
        unverified: "አልተረጋገጠም",
        closeNav: "ማውጫ ዝጋ",
        language: "ቋንቋ",
        searchPlaceholder: "ፈጣን ፍለጋ…",
        pendingAlerts: "በመጠባበቅ ላይ ያሉ ማሳወቂያዎች",
        account: "መለያዎ",
      }
    : {
        signOut: "Sign out",
        support: "Support",
        back: "Back",
        menu: "Menu",
        profile: "View profile",
        roleTenant: "Tenant",
        roleAdmin: "Admin",
        roleOwner: "Property Owner",
        roleAgent: "Agent",
        roleMember: "Member",
        verified: "Verified",
        unverified: "Unverified",
        closeNav: "Close navigation",
        language: "Language",
        searchPlaceholder: "Quick search…",
        pendingAlerts: "Pending approvals",
        account: "Your account",
      };

  useEffect(() => {
    if (!isAdmin || !token) {
      setAdminPendingCount(0);
      return undefined;
    }
    const controller = new AbortController();

    async function loadPendingAlerts() {
      try {
        const [paymentsRes, tenantsRes] = await Promise.all([
          fetch(`${API_URL}/api/payments/admin/requests?status=awaiting_approval`, {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          }),
          fetch(`${API_URL}/api/tenants/admin/dashboard`, {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          }),
        ]);
        let count = 0;
        if (paymentsRes.ok) {
          const paymentsData = await paymentsRes.json();
          count += (paymentsData.payments || []).length;
        }
        if (tenantsRes.ok) {
          const tenantsData = await tenantsRes.json();
          count +=
            (tenantsData.applications || []).length +
            (tenantsData.renewals || []).length +
            (tenantsData.rentRequests || []).length +
            (tenantsData.maintenanceRequests || []).length +
            (tenantsData.appointments || []).length;
        }
        setAdminPendingCount(count);
      } catch {
        // Ignore background alert count failures.
      }
    }

    loadPendingAlerts();
    return () => controller.abort();
  }, [isAdmin, token, pathname]);

  const displayName = user?.name || user?.email || copy.account;
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const roleLabel = isTenant
    ? copy.roleTenant
    : isAdmin
      ? copy.roleAdmin
      : user?.role === "seller"
        ? copy.roleOwner
        : user?.role === "agent"
          ? copy.roleAgent
          : copy.roleMember;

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

  const handleQuickSearch = (event) => {
    event.preventDefault();
    const query = quickSearch.trim();
    if (!query) return;
    if (isAdmin) {
      navigate(`/admin/users?search=${encodeURIComponent(query)}`);
    } else {
      navigate(`/properties?search=${encodeURIComponent(query)}`);
    }
    setQuickSearch("");
  };

  return (
    <div className="d-lg-flex min-vh-100 bg-body-tertiary overflow-x-hidden">
      {/* Unified responsive sidebar (Admin: #11382B emerald, Owner/Seller: #162A3E slate navy, Tenant: #0D3B2E green) */}
      <aside
        className={`offcanvas-lg offcanvas-start ${
          isAdmin ? "admin-surface" : isTenant ? "brand-surface" : "owner-surface"
        } text-white sidebar-lg-fixed d-flex flex-column shadow${sidebarCollapsed ? " d-lg-none" : ""}`}
        tabIndex="-1"
        id="dashboardSidebar"
        aria-labelledby="dashboardSidebarLabel"
        onClick={(event) => {
          if (event.target.closest("a") && window.innerWidth < 992) {
            window.setTimeout(cleanupMobileDrawer, 50);
          }
        }}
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
            aria-label={copy.closeNav}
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
              <span className="d-flex align-items-center gap-1 flex-wrap">
                <span className="text-white-50 small">{roleLabel}</span>
                {user?.emailVerified ? (
                  <span
                    className="badge rounded-pill bg-success text-white d-inline-flex align-items-center gap-1"
                    style={{ fontSize: "0.65rem" }}
                  >
                    <HiOutlineCheckBadge size={11} aria-hidden="true" />
                    {copy.verified}
                  </span>
                ) : (
                  <span
                    className="badge rounded-pill bg-warning text-dark d-inline-flex align-items-center gap-1"
                    style={{ fontSize: "0.65rem" }}
                  >
                    <HiOutlineExclamationTriangle size={11} aria-hidden="true" />
                    {copy.unverified}
                  </span>
                )}
              </span>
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
            <div className="d-flex align-items-center gap-2">
              <ThemeToggle className="btn-outline-light" />
              <select
                className="form-select form-select-sm bg-dark bg-opacity-25 text-white border-light border-opacity-25 flex-grow-1"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                aria-label={copy.language}
              >
                <option value="en" className="text-dark">EN</option>
                <option value="am" className="text-dark">አማ</option>
              </select>
            </div>
            <Link
              to="/contact"
              className="btn btn-link nav-link text-start text-white-50 text-decoration-none d-flex align-items-center gap-2 px-2 py-2"
            >
              <HiOutlineLifebuoy size={20} aria-hidden="true" />
              <span>{copy.support}</span>
            </Link>
            <button
              type="button"
              className="btn btn-outline-light btn-sm d-flex align-items-center justify-content-center gap-2"
              onClick={handleLogout}
            >
              <HiOutlineArrowRightOnRectangle size={18} aria-hidden="true" />
              <span>{copy.signOut}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-grow-1 d-flex flex-column min-w-0">
        <header className="sticky-top bg-body border-bottom px-3 px-lg-4 py-2 d-flex align-items-center justify-content-between gap-2 shadow-sm">
          <div className="d-flex align-items-center gap-2 min-w-0">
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
              className="btn btn-outline-secondary btn-sm d-none d-lg-inline-flex align-items-center justify-content-center"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <HiOutlineBars3 size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1 flex-shrink-0"
              onClick={handleBack}
              aria-label={copy.back}
            >
              <HiOutlineArrowLeft size={16} aria-hidden="true" />
              <span className="d-none d-sm-inline">{copy.back}</span>
            </button>
          </div>

          <div className="d-flex align-items-center gap-2">
            {isAdmin && (
              <form onSubmit={handleQuickSearch} className="d-none d-lg-flex">
                <div className="input-group input-group-sm" style={{ width: 210 }}>
                  <span className="input-group-text bg-body-tertiary border-end-0">
                    <HiOutlineMagnifyingGlass size={14} aria-hidden="true" />
                  </span>
                  <input
                    type="search"
                    className="form-control border-start-0 bg-body-tertiary"
                    placeholder={copy.searchPlaceholder}
                    aria-label={copy.searchPlaceholder}
                    value={quickSearch}
                    onChange={(event) => setQuickSearch(event.target.value)}
                  />
                </div>
              </form>
            )}

            <Link
              to={
                isAdmin
                  ? "/admin/payments"
                  : isTenant
                    ? "/buyer-dashboard#notifications"
                    : "/payment-history"
              }
              className="btn btn-outline-secondary btn-sm position-relative d-inline-flex align-items-center justify-content-center"
              aria-label={copy.pendingAlerts}
              title={copy.pendingAlerts}
            >
              <HiOutlineBell size={18} aria-hidden="true" />
              {isAdmin && adminPendingCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                  {adminPendingCount > 99 ? "99+" : adminPendingCount}
                </span>
              )}
            </Link>

            <ThemeToggle className="btn-outline-secondary" />
            <ProfileDropdown variant="auto" />
          </div>
        </header>

        <div className="flex-grow-1">{children}</div>
      </div>
    </div>
  );
}
