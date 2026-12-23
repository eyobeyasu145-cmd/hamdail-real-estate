import { NavLink, useLocation } from "react-router-dom";
import {
  HiOutlineBanknotes,
  HiOutlineBuildingOffice2,
  HiOutlinePlusCircle,
  HiOutlineSquares2X2,
} from "react-icons/hi2";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

const navItems = [
  { key: "dashboard", icon: HiOutlineSquares2X2, path: "/dashboard", en: "Dashboard", am: "ዳሽቦርድ" },
  { key: "listings", icon: HiOutlineBuildingOffice2, path: "/my-properties", en: "My Listings", am: "የእኔ ንብረቶች" },
  { key: "add", icon: HiOutlinePlusCircle, path: "/add-property", en: "Add Property", am: "ንብረት ጨምር" },
  { key: "payments", icon: HiOutlineBanknotes, path: "/payment-history", en: "Payment History", am: "የክፍያ ታሪክ" },
];

export default function SellerSidebar() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { pathname } = useLocation();
  const am = language === "am";
  const panelName =
    user?.role === "agent"
      ? am
        ? "የወኪል ማውጫ"
        : "Agent navigation"
      : am
        ? "የንብረት ባለቤት ማውጫ"
        : "Property Owner navigation";

  return (
    <nav className="nav nav-pills flex-column gap-1 sidebar-nav" aria-label={panelName}>
      {navItems.map((item) => {
        const Icon = item.icon;
        const label = am ? item.am : item.en;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.key === "dashboard"}
            className={({ isActive }) => {
              const active =
                isActive ||
                (item.key === "dashboard" && pathname === "/seller-dashboard");
              return `nav-link rounded-3 d-flex align-items-center gap-2 px-3 py-2${
                active ? " active" : ""
              }`;
            }}
          >
            <Icon size={20} className="flex-shrink-0" aria-hidden="true" />
            <span className="text-truncate">{label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
