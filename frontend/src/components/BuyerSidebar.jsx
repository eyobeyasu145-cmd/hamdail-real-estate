import { NavLink, useLocation } from "react-router-dom";
import {
  HiOutlineHome,
  HiOutlineMagnifyingGlass,
  HiOutlineClipboardDocumentList,
  HiOutlineDocumentText,
  HiOutlineBanknotes,
  HiOutlineWrenchScrewdriver,
  HiOutlineCalendarDays,
  HiOutlineBell,
} from "react-icons/hi2";
import { useLanguage } from "../context/LanguageContext";

const navItems = [
  { name: "Dashboard", icon: HiOutlineHome, path: "/buyer-dashboard" },
  { name: "Browse Properties", icon: HiOutlineMagnifyingGlass, path: "/properties" },
  { name: "Payment History", icon: HiOutlineClipboardDocumentList, path: "/payment-history" },
  { name: "Applications", icon: HiOutlineDocumentText, path: "/buyer-dashboard#applications" },
  { name: "Payments", icon: HiOutlineBanknotes, path: "/buyer-dashboard#payments" },
  { name: "Maintenance", icon: HiOutlineWrenchScrewdriver, path: "/buyer-dashboard#maintenance" },
  { name: "Appointments", icon: HiOutlineCalendarDays, path: "/buyer-dashboard#appointments" },
  { name: "Notifications", icon: HiOutlineBell, path: "/buyer-dashboard#notifications" },
];

export default function BuyerSidebar() {
  const { pathname, hash } = useLocation();
  const { language } = useLanguage();
  const labels =
    language === "am"
      ? [
          "ዳሽቦርድ",
          "ንብረት ይፈልጉ",
          "የክፍያ ታሪክ",
          "ማመልከቻዎች",
          "ክፍያዎች",
          "ጥገና",
          "ቀጠሮዎች",
          "ማሳወቂያዎች",
        ]
      : [
          "Dashboard",
          "Search property",
          "Payment history",
          "Applications",
          "Payments",
          "Maintenance",
          "Appointments",
          "Notifications",
        ];

  return (
    <nav
      className="nav nav-pills flex-column gap-1 sidebar-nav"
      aria-label={language === "am" ? "የተከራይ ማውጫ" : "Tenant navigation"}
    >
      {navItems.map((item, index) => {
        const Icon = item.icon;
        const [itemPath, itemHash] = item.path.split("#");
        const isActive = itemPath === "/properties"
          ? pathname === "/properties" || pathname.startsWith("/property/")
          : pathname === itemPath && (
              itemHash
                ? hash === `#${itemHash}`
                : !hash && pathname === itemPath
            );

        return (
          <NavLink
            key={item.path}
            to={item.path}
            end
            aria-label={labels[index]}
            title={labels[index]}
            className={`nav-link rounded-3 d-flex align-items-center gap-2 px-3 py-2${isActive ? " active" : ""}`}
          >
            <Icon size={20} className="flex-shrink-0" />
            <span className="text-truncate">{labels[index]}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
