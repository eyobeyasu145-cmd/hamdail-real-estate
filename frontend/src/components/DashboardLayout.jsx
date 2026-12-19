import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  HiOutlineArrowRightOnRectangle,
  HiOutlineChevronDoubleLeft,
  HiOutlineChevronDoubleRight,
  HiOutlineLifebuoy,
} from "react-icons/hi2";
import { useAuth } from "../context/AuthContext";
import AdminSidebar from "./AdminSidebar";
import BuyerSidebar from "./BuyerSidebar";
import SellerSidebar from "./SellerSidebar";
import ThemeToggle from "./common/ThemeToggle";
import { useLanguage } from "../context/LanguageContext";
import "./DashboardLayout.css";

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const [sidebarExpanded, setSidebarExpanded] = useState(
    () => window.localStorage.getItem("tenant-sidebar-expanded") !== "false",
  );
  const isAdmin = user?.role === "admin";
  const isTenant = user?.role === "buyer";
  const tenantCopy =
    language === "am"
      ? {
          tenant: "ተከራይ",
          signOut: "ውጣ",
          support: "ድጋፍ",
          expand: "ማውጫውን አስፋ",
          collapse: "ማውጫውን አጠብብ",
        }
      : {
          tenant: "Tenant",
          signOut: "Sign out",
          support: "Support",
          expand: "Expand navigation",
          collapse: "Collapse navigation",
        };

  useEffect(() => {
    if (isTenant) {
      window.localStorage.setItem(
        "tenant-sidebar-expanded",
        String(sidebarExpanded),
      );
    }
  }, [isTenant, sidebarExpanded]);

  const displayName = user?.name || user?.email || "Your account";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <div
      className={`dashboard-layout${isTenant ? " tenant-layout" : ""}${
        isTenant && !sidebarExpanded ? " tenant-sidebar-collapsed" : ""
      }`}
    >
      {isTenant && (
        <header className="tenant-topbar">
          <div className="tenant-topbar-actions">
            <ThemeToggle className="tenant-theme-toggle" />
            <label className="navbar-language tenant-language">
              <span className="visually-hidden">Language</span>
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                aria-label="Language"
              >
                <option value="en">EN</option>
                <option value="am">አማርኛ</option>
              </select>
            </label>
            <button
              type="button"
              className="tenant-signout"
              onClick={() => {
                logout();
                navigate("/");
              }}
            >
              {tenantCopy.signOut}
            </button>
          </div>
        </header>
      )}
      <aside className="dashboard-sidebar" id={isTenant ? "tenant-navigation" : undefined}>
        {isTenant && (
          <div className="tenant-sidebar-header">
            <Link
              to="/profile"
              className="tenant-topbar-profile"
              aria-label={`Profile: ${displayName}`}
              title={displayName}
            >
              {user?.profilePic ? (
                <img
                  src={user.profilePic}
                  alt=""
                  className="tenant-topbar-avatar"
                />
              ) : (
                <span className="tenant-topbar-avatar tenant-topbar-avatar-initials">
                  {initials}
                </span>
              )}
              <span className="tenant-topbar-profile-copy">
                <strong>{displayName}</strong>
                <small>{tenantCopy.tenant}</small>
              </span>
            </Link>
            <button
              type="button"
              className="tenant-sidebar-toggle"
              aria-label={sidebarExpanded ? tenantCopy.collapse : tenantCopy.expand}
              aria-expanded={sidebarExpanded}
              aria-controls="tenant-navigation"
              title={sidebarExpanded ? tenantCopy.collapse : tenantCopy.expand}
              onClick={() => setSidebarExpanded((expanded) => !expanded)}
            >
              {sidebarExpanded ? (
                <HiOutlineChevronDoubleLeft size={17} aria-hidden="true" />
              ) : (
                <HiOutlineChevronDoubleRight size={17} aria-hidden="true" />
              )}
            </button>
          </div>
        )}
        <Link to="/" className="dashboard-brand">
          <img
            src="/real-estate/hamdail-icon.png"
            alt=""
            className="dashboard-brand-icon"
          />
          <span>Hamdail</span>
        </Link>

        {!isTenant && (
          <Link
            to="/profile"
            className="dashboard-profile"
            aria-label={`Profile: ${displayName}`}
            title={displayName}
          >
            {user?.profilePic ? (
              <img
                src={user.profilePic}
                alt=""
                className="dashboard-avatar"
              />
            ) : (
              <span className="dashboard-avatar dashboard-avatar-initials">
                {initials}
              </span>
            )}
            <span className="dashboard-profile-copy">
              <strong>{displayName}</strong>
              <span>{user?.role || "Member"}</span>
              <span className="dashboard-profile-link">View profile</span>
            </span>
          </Link>
        )}

        {isAdmin ? (
          <AdminSidebar />
        ) : user?.role === "buyer" ? (
          <BuyerSidebar />
        ) : (
          <SellerSidebar />
        )}

        <div className="dashboard-sidebar-bottom">
          <ThemeToggle className="dashboard-theme-toggle" />
          <Link
            to="/contact"
            className="dashboard-nav-link"
            aria-label={tenantCopy.support}
            title={tenantCopy.support}
          >
            <HiOutlineLifebuoy size={20} />
            <span>{isTenant ? tenantCopy.support : "Support"}</span>
          </Link>
          <button
            type="button"
            className="dashboard-nav-link dashboard-logout"
            onClick={() => {
              logout();
              navigate("/");
            }}
          >
            <HiOutlineArrowRightOnRectangle size={20} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="dashboard-content">{children}</div>
    </div>
  );
}
