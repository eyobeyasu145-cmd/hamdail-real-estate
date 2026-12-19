import { NavLink } from "react-router-dom";
import {
  HiOutlineViewGrid,
  HiOutlineUsers,
  HiOutlineLibrary,
  HiOutlineMail,
  HiOutlineCurrencyDollar,
  HiOutlineDocumentText,
} from "react-icons/hi";

const navItems = [
  { name: "Overview", icon: HiOutlineViewGrid, path: "/admin-dashboard" },
  { name: "Users", icon: HiOutlineUsers, path: "/admin/users" },
  { name: "Properties", icon: HiOutlineLibrary, path: "/admin/properties" },
  { name: "Payment Requests", icon: HiOutlineCurrencyDollar, path: "/admin/payments" },
  { name: "Tenant Requests", icon: HiOutlineDocumentText, path: "/admin/tenant-requests" },
  { name: "Contact Inbox", icon: HiOutlineMail, path: "/admin/contacts" },
];

export default function AdminSidebar() {
  return (
    <nav className="dashboard-nav" aria-label="Admin navigation">
      {navItems.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `dashboard-nav-link${isActive ? " active" : ""}`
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
