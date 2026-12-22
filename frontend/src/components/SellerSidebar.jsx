import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  HiOutlineViewGrid,
  HiOutlineClipboardList,
  HiOutlinePlus,
} from "react-icons/hi";

const navItems = [
  { name: "Dashboard", icon: HiOutlineViewGrid, path: "/dashboard" },
  { name: "My Listings", icon: HiOutlineClipboardList, path: "/my-properties" },
  { name: "Add Property", icon: HiOutlinePlus, path: "/add-property" },
  { name: "Payment History", icon: HiOutlineClipboardList, path: "/payment-history" },
];

export default function SellerSidebar() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const panelName =
    user?.role === "agent" ? "Agent navigation" : "Owner navigation";

  return (
    <nav className="nav nav-pills flex-column gap-1 sidebar-nav" aria-label={panelName}>
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `nav-link rounded-3 d-flex align-items-center gap-2 px-3 py-2${
                isActive ||
                (item.path === "/dashboard" && pathname === "/seller-dashboard")
                  ? " active"
                  : ""
              }`
            }
          >
            <Icon size={20} className="flex-shrink-0" />
            <span className="text-truncate">{item.name}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
