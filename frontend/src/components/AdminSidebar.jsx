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
    <nav className="nav nav-pills flex-column gap-1 sidebar-nav" aria-label="Admin navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `nav-link rounded-3 d-flex align-items-center gap-2 px-3 py-2${isActive ? " active" : ""}`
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
