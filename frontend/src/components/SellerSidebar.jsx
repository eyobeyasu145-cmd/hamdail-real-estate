import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  HiOutlineViewGrid,
  HiOutlineClipboardList,
  HiOutlinePlus,
} from "react-icons/hi";

const navItems = [
  { name: "Dashboard", icon: HiOutlineViewGrid, path: "/dashboard" },
  {
    name: "My Listings",
    icon: HiOutlineClipboardList,
    path: "/my-properties",
  },
  { name: "Add Property", icon: HiOutlinePlus, path: "/add-property" },
  { name: "Payment History", icon: HiOutlineClipboardList, path: "/payment-history" },
];

export default function SellerSidebar() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const panelName =
    user?.role === "agent" ? "Agent navigation" : "Owner navigation";

  return (
    <nav className="dashboard-nav" aria-label={panelName}>
      {navItems.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `dashboard-nav-link${
                isActive ||
                (item.path === "/dashboard" && pathname === "/seller-dashboard")
                  ? " active"
                  : ""
              }`
            }
          >
            <Icon size={20} />
            <span>{item.name}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
