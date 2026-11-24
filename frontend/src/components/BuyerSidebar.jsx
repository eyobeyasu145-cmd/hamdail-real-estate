import { NavLink, useLocation } from "react-router-dom";
import {
  HiOutlineHome,
  HiOutlineMagnifyingGlass,
} from "react-icons/hi2";

const navItems = [
  { name: "Dashboard", icon: HiOutlineHome, path: "/buyer-dashboard" },
  {
    name: "Browse Properties",
    icon: HiOutlineMagnifyingGlass,
    path: "/properties",
  },
];

export default function BuyerSidebar() {
  const { pathname } = useLocation();

  return (
    <nav className="dashboard-nav" aria-label="Buyer navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.path === "/properties"
            ? pathname === "/properties" || pathname.startsWith("/property/")
            : pathname === item.path;

        return (
          <NavLink
            key={item.path}
            to={item.path}
            end
            className={`dashboard-nav-link${isActive ? " active" : ""}`}
          >
            <Icon size={20} />
            <span>{item.name}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
