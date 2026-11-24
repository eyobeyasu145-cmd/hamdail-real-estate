import { Link, useNavigate } from "react-router-dom";
import {
  HiOutlineArrowRightOnRectangle,
  HiOutlineLifebuoy,
} from "react-icons/hi2";
import { useAuth } from "../context/AuthContext";
import AdminSidebar from "./AdminSidebar";
import BuyerSidebar from "./BuyerSidebar";
import SellerSidebar from "./SellerSidebar";
import "./DashboardLayout.css";

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";
  const displayName = user?.name || user?.email || "Your account";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link to="/" className="dashboard-brand">
          <img
            src="/real-estate/hamdail-icon.png"
            alt=""
            className="dashboard-brand-icon"
          />
          <span>Hamdail</span>
        </Link>

        <Link to="/profile" className="dashboard-profile">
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

        {isAdmin ? (
          <AdminSidebar />
        ) : user?.role === "buyer" ? (
          <BuyerSidebar />
        ) : (
          <SellerSidebar />
        )}

        <div className="dashboard-sidebar-bottom">
          <Link to="/contact" className="dashboard-nav-link">
            <HiOutlineLifebuoy size={20} />
            <span>Support</span>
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
