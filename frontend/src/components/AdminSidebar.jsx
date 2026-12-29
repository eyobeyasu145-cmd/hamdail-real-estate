import { NavLink } from "react-router-dom";
import {
  HiOutlineViewGrid,
  HiOutlineUsers,
  HiOutlineLibrary,
  HiOutlineMail,
  HiOutlineCurrencyDollar,
  HiOutlineDocumentText,
} from "react-icons/hi";
import { useTranslation } from "../context/LanguageContext";

const navItems = [
  { key: "overview", icon: HiOutlineViewGrid, path: "/admin-dashboard" },
  { key: "users", icon: HiOutlineUsers, path: "/admin/users" },
  { key: "properties", icon: HiOutlineLibrary, path: "/admin/properties" },
  { key: "payments", icon: HiOutlineCurrencyDollar, path: "/admin/payments" },
  { key: "tenants", icon: HiOutlineDocumentText, path: "/admin/tenant-requests" },
  { key: "contacts", icon: HiOutlineMail, path: "/admin/contacts" },
];

export default function AdminSidebar() {
  const { t } = useTranslation();

  return (
    <nav
      className="nav nav-pills flex-column gap-1 sidebar-nav"
      aria-label={t("sidebar.admin.label")}
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.key === "overview"}
            title={t(`sidebar.admin.${item.key}`)}
            className={({ isActive }) =>
              `nav-link rounded-3 d-flex align-items-center gap-2 px-3 py-2${isActive ? " active" : ""}`
            }
          >
            <Icon size={20} className="flex-shrink-0" aria-hidden="true" />
            <span className="text-truncate sidebar-label">{t(`sidebar.admin.${item.key}`)}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
