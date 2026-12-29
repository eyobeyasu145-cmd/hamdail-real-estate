import { NavLink, useLocation } from "react-router-dom";
import {
  HiOutlineBanknotes,
  HiOutlineBuildingOffice2,
  HiOutlinePlusCircle,
  HiOutlineSquares2X2,
  HiOutlineWrenchScrewdriver,
} from "react-icons/hi2";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "../context/LanguageContext";

const navItems = [
  { key: "dashboard", icon: HiOutlineSquares2X2, path: "/dashboard" },
  { key: "listings", icon: HiOutlineBuildingOffice2, path: "/my-properties" },
  { key: "add", icon: HiOutlinePlusCircle, path: "/add-property" },
  { key: "maintenance", icon: HiOutlineWrenchScrewdriver, path: "/owner/maintenance" },
  { key: "payments", icon: HiOutlineBanknotes, path: "/payment-history" },
];

export default function SellerSidebar() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const panelName =
    user?.role === "agent" ? t("sidebar.owner.agentLabel") : t("sidebar.owner.label");

  return (
    <nav className="nav nav-pills flex-column gap-1 sidebar-nav" aria-label={panelName}>
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.key === "dashboard"}
            title={t(`sidebar.owner.${item.key}`)}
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
            <span className="text-truncate sidebar-label">{t(`sidebar.owner.${item.key}`)}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
