import { Link, useLocation } from "react-router-dom";
import {
  HiOutlineHome,
  HiOutlineMagnifyingGlass,
  HiOutlineClipboardDocumentList,
  HiOutlineDocumentText,
  HiOutlineBanknotes,
  HiOutlineWrenchScrewdriver,
  HiOutlineCalendarDays,
  HiOutlineUser,
} from "react-icons/hi2";
import { useTranslation } from "../context/LanguageContext";

const sections = [
  {
    key: "main",
    heading: null,
    items: [
      { key: "dashboard", icon: HiOutlineHome, path: "/buyer-dashboard" },
    ],
  },
  {
    key: "renting",
    heading: { en: "Renting", am: "ኪራይ", om: "Kireeffannaa" },
    items: [
      { key: "search", icon: HiOutlineMagnifyingGlass, path: "/properties" },
      { key: "applications", icon: HiOutlineDocumentText, path: "/buyer-dashboard#applications" },
      { key: "appointments", icon: HiOutlineCalendarDays, path: "/buyer-dashboard#appointments" },
      { key: "maintenance", icon: HiOutlineWrenchScrewdriver, path: "/buyer-dashboard#maintenance" },
    ],
  },
  {
    key: "money",
    heading: { en: "Money", am: "ክፍያ", om: "Maallaqa" },
    items: [
      { key: "payments", icon: HiOutlineBanknotes, path: "/buyer-dashboard#payments" },
      { key: "history", icon: HiOutlineClipboardDocumentList, path: "/payment-history" },
    ],
  },
  {
    key: "account",
    heading: { en: "Account", am: "መለያ", om: "Herrega" },
    items: [
      { key: "profile", icon: HiOutlineUser, path: "/profile" },
    ],
  },
];

export function getNotificationIds(data) {
  if (!data) return [];
  return [
    ...(data.applications || []).map((application) => `application-${application.id}`),
    ...(data.leases || []).flatMap((lease) => [
      ...(lease.renewalRequests || []).map((request) => `renewal-${request.id}`),
      ...(lease.rentRequests || []).map((request) => `rent-${request.id}`),
      ...(lease.maintenanceRequests || []).map((request) => `maintenance-${request.id}`),
    ]),
    ...(data.appointments || []).map((appointment) => `appointment-${appointment.id}`),
  ];
}

export function getReadNotificationsKey(userId) {
  return `hamdail-read-notifications-${userId || "anon"}`;
}

export default function BuyerSidebar() {
  const { pathname, hash } = useLocation();
  const { language, t } = useTranslation();

  const getLabel = (key) =>
    key === "profile" ? t("nav.profile") : t(`sidebar.tenant.${key}`);

  return (
    <nav
      className="nav nav-pills flex-column gap-1 sidebar-nav"
      aria-label={t("sidebar.tenant.label")}
    >
      {sections.map((section) => (
        <div key={section.key} className="d-flex flex-column gap-1 mb-2">
          {section.heading && (
            <div
              className="sidebar-label text-uppercase fw-bold px-3 pt-2 pb-1 text-white-50"
              style={{ fontSize: "0.68rem", letterSpacing: "0.06em" }}
            >
              {section.heading[language] || section.heading.en}
            </div>
          )}
          {section.items.map((item) => {
            const Icon = item.icon;
            const [itemPath, itemHash] = item.path.split("#");
            const label = getLabel(item.key);

            let isActive = false;
            if (item.key === "search") {
              isActive = pathname === "/properties" || pathname.startsWith("/property/");
            } else if (item.key === "history") {
              isActive = pathname === "/payment-history";
            } else if (item.key === "profile") {
              isActive = pathname === "/profile";
            } else if (item.key === "dashboard") {
              isActive =
                (pathname === "/buyer-dashboard" || pathname === "/dashboard") &&
                !hash;
            } else if (itemHash) {
              isActive =
                (pathname === itemPath || pathname === "/dashboard") &&
                hash === `#${itemHash}`;
            }

            return (
              <Link
                key={item.key}
                to={item.path}
                aria-current={isActive ? "page" : undefined}
                aria-label={label}
                title={label}
                className={`nav-link rounded-3 d-flex align-items-center gap-3 px-3 py-2${
                  isActive ? " active" : ""
                }`}
              >
                <Icon size={20} className="flex-shrink-0" aria-hidden="true" />
                <span className="text-truncate flex-grow-1 sidebar-label">{label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
