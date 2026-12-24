import { NavLink } from "react-router-dom";
import {
  HiOutlineViewGrid,
  HiOutlineUsers,
  HiOutlineLibrary,
  HiOutlineMail,
  HiOutlineCurrencyDollar,
  HiOutlineDocumentText,
} from "react-icons/hi";
import { useLanguage } from "../context/LanguageContext";

const navItems = [
  { key: "overview", icon: HiOutlineViewGrid, path: "/admin-dashboard", en: "Overview", am: "አጠቃላይ እይታ" },
  { key: "users", icon: HiOutlineUsers, path: "/admin/users", en: "Users", am: "ተጠቃሚዎች" },
  { key: "properties", icon: HiOutlineLibrary, path: "/admin/properties", en: "Properties", am: "ንብረቶች" },
  { key: "payments", icon: HiOutlineCurrencyDollar, path: "/admin/payments", en: "Payment Requests", am: "የክፍያ ጥያቄዎች" },
  { key: "tenants", icon: HiOutlineDocumentText, path: "/admin/tenant-requests", en: "Tenant Requests", am: "የተከራይ ጥያቄዎች" },
  { key: "contacts", icon: HiOutlineMail, path: "/admin/contacts", en: "Contact Inbox", am: "የመገናኛ መልዕክቶች" },
];

export default function AdminSidebar() {
  const { language } = useLanguage();
  const isAmharic = language === "am";

  return (
    <nav
      className="nav nav-pills flex-column gap-1 sidebar-nav"
      aria-label={isAmharic ? "የአስተዳዳሪ ማውጫ" : "Admin navigation"}
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const label = isAmharic ? item.am : item.en;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.key === "overview"}
            className={({ isActive }) =>
              `nav-link rounded-3 d-flex align-items-center gap-2 px-3 py-2${isActive ? " active" : ""}`
            }
          >
            <Icon size={20} className="flex-shrink-0" aria-hidden="true" />
            <span className="text-truncate">{label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
