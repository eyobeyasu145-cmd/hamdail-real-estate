import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  HiOutlineArrowLeft,
  HiOutlineArrowRightOnRectangle,
  HiOutlineBars3,
  HiOutlineBell,
  HiOutlineCheckBadge,
  HiOutlineChevronDoubleLeft,
  HiOutlineChevronDoubleRight,
  HiOutlineExclamationTriangle,
  HiOutlineLifebuoy,
  HiOutlineMagnifyingGlass,
} from "react-icons/hi2";
import { API_URL } from "../api";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "../context/LanguageContext";
import AdminSidebar from "./AdminSidebar";
import BuyerSidebar, { getNotificationIds, getReadNotificationsKey } from "./BuyerSidebar";
import SellerSidebar from "./SellerSidebar";
import ThemeToggle from "./common/ThemeToggle";
import ProfileDropdown from "./common/ProfileDropdown";

export default function DashboardLayout({ children }) {
  const { user, token, logout } = useAuth();
  const { language, setLanguage, t } = useTranslation();
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const [adminPendingCount, setAdminPendingCount] = useState(0);
  const [tenantUnreadCount, setTenantUnreadCount] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem("hamdail-sidebar-collapsed") === "true";
    } catch {
      return false;
    }
  });
  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("hamdail-sidebar-collapsed", String(next));
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  };
  const [quickSearch, setQuickSearch] = useState("");
  const contentRef = useRef(null);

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
    if (!hash && contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
    return () => {
      cleanupMobileDrawer();
    };
  }, [pathname, hash]);

  const isAdmin = user?.role === "admin";
  const isTenant = user?.role === "buyer";
  const isAgent = user?.role === "agent";
  const copy = {
    signOut: t("nav.signOut"),
    support: t("nav.support"),
    back: t("nav.back"),
    menu: t("nav.menu"),
    profile: t("nav.viewProfile"),
    roleTenant: t("roles.buyer"),
    roleAdmin: t("roles.admin"),
    roleOwner: t("roles.seller"),
    roleAgent: t("roles.agent"),
    roleMember: t("roles.member"),
    verified: t("status.verified"),
    unverified: t("status.unverified"),
    closeNav: t("nav.close"),
    language: t("nav.language"),
    searchPlaceholder: t("nav.quickSearch"),
    pendingAlerts: t("nav.pendingAlerts"),
    account: t("common.account"),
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

  useEffect(() => {
    if (!isTenant || !token) {
      setTenantUnreadCount(0);
      return undefined;
    }
    const controller = new AbortController();

    async function loadTenantUnread() {
      try {
        const response = await fetch(`${API_URL}/api/tenants/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (!response.ok) return;
        const data = await response.json();
        const ids = getNotificationIds(data);
        const saved = JSON.parse(
          window.localStorage.getItem(getReadNotificationsKey(user?.id)) || "[]",
        );
        const readSet = new Set(Array.isArray(saved) ? saved : []);
        setTenantUnreadCount(ids.filter((id) => !readSet.has(id)).length);
      } catch {
        // Ignore background badge count failures.
      }
    }

    loadTenantUnread();
    const handleUpdate = (event) => {
      if (typeof event.detail?.unreadCount === "number") {
        setTenantUnreadCount(event.detail.unreadCount);
      } else {
        loadTenantUnread();
      }
    };
    window.addEventListener("hamdail-notifications-updated", handleUpdate);
    return () => {
      controller.abort();
      window.removeEventListener("hamdail-notifications-updated", handleUpdate);
    };
  }, [isTenant, token, user?.id, pathname]);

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
    <div className="dashboard-shell bg-body-tertiary">
      {/* Unified responsive sidebar (Admin: #11382B, Owner: #162A3E, Agent: #134E4A, Tenant: #0D3B2E) */}
      <aside
        className={`offcanvas-lg offcanvas-start ${
          isAdmin ? "admin-surface" : isTenant ? "brand-surface" : isAgent ? "agent-surface" : "owner-surface"
        } text-white sidebar-lg-fixed d-flex flex-column shadow${sidebarCollapsed ? " sidebar-collapsed" : ""}`}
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
          <div className="d-none d-lg-flex align-items-center justify-content-between sidebar-brand-row px-1 mb-4">
            <Link
              to="/"
              className="d-flex align-items-center gap-2 text-white text-decoration-none fw-bold fs-5 overflow-hidden"
              title="Hamdail Real Estate"
            >
              <img
                src="/real-estate/hamdail-icon.png"
                alt=""
                width="34"
                height="34"
                className="rounded-circle object-fit-cover border border-light border-opacity-25 flex-shrink-0"
              />
              <span className="sidebar-label text-truncate">Hamdail</span>
            </Link>
            <button
              type="button"
              className="btn btn-sm btn-outline-light border-light border-opacity-25 d-inline-flex align-items-center justify-content-center p-1"
              style={{ width: 30, height: 30 }}
              onClick={toggleSidebarCollapsed}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? (
                <HiOutlineChevronDoubleRight size={15} aria-hidden="true" />
              ) : (
                <HiOutlineChevronDoubleLeft size={15} aria-hidden="true" />
              )}
            </button>
          </div>

          <Link
            to="/profile"
            className="d-flex align-items-center gap-3 p-2 mb-4 rounded-3 border border-light border-opacity-10 bg-white bg-opacity-10 text-white text-decoration-none sidebar-profile-link"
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
            <span className="d-flex flex-column overflow-hidden sidebar-profile-meta">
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
                className="form-select form-select-sm bg-dark bg-opacity-25 text-white border-light border-opacity-25 flex-grow-1 sidebar-lang-select"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                aria-label={copy.language}
              >
                <option value="en" className="text-dark">EN</option>
                <option value="am" className="text-dark">አማ</option>
                <option value="om" className="text-dark">OM</option>
              </select>
            </div>
            <Link
              to="/contact"
              className="btn btn-link nav-link text-start text-white-50 text-decoration-none d-flex align-items-center gap-2 px-2 py-2"
            >
              <HiOutlineLifebuoy size={20} className="flex-shrink-0" aria-hidden="true" />
              <span className="sidebar-label">{copy.support}</span>
            </Link>
            <button
              type="button"
              className="btn btn-outline-light btn-sm d-flex align-items-center justify-content-center gap-2"
              onClick={handleLogout}
              title={copy.signOut}
            >
              <HiOutlineArrowRightOnRectangle size={18} className="flex-shrink-0" aria-hidden="true" />
              <span className="sidebar-label">{copy.signOut}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main content area (Zone 2 fixed header + Zone 3 scrollable body) */}
      <div className="dashboard-main">
        <header className="flex-shrink-0 sticky-top z-3 bg-body border-bottom px-3 px-lg-4 py-2 d-flex align-items-center justify-content-between gap-2 shadow-sm">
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
              {((isAdmin && adminPendingCount > 0) || (isTenant && tenantUnreadCount > 0)) && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                  {(() => {
                    const count = isAdmin ? adminPendingCount : tenantUnreadCount;
                    return count > 99 ? "99+" : count;
                  })()}
                </span>
              )}
            </Link>

            <ThemeToggle className="btn-outline-secondary" />
            <ProfileDropdown variant="auto" />
          </div>
        </header>

        <div ref={contentRef} className="dashboard-content">{children}</div>
      </div>
    </div>
  );
}
