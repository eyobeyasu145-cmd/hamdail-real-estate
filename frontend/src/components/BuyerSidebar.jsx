import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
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
import { useAuth } from "../context/AuthContext";
import { API_URL } from "../api";

const navItems = [
  { key: "dashboard", icon: HiOutlineHome, path: "/buyer-dashboard" },
  { key: "search", icon: HiOutlineMagnifyingGlass, path: "/properties" },
  { key: "history", icon: HiOutlineClipboardDocumentList, path: "/payment-history" },
  { key: "applications", icon: HiOutlineDocumentText, path: "/buyer-dashboard#applications" },
  { key: "payments", icon: HiOutlineBanknotes, path: "/buyer-dashboard#payments" },
  { key: "maintenance", icon: HiOutlineWrenchScrewdriver, path: "/buyer-dashboard#maintenance" },
  { key: "appointments", icon: HiOutlineCalendarDays, path: "/buyer-dashboard#appointments" },
  { key: "notifications", icon: HiOutlineBell, path: "/buyer-dashboard#notifications" },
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
  const { language } = useLanguage();
  const { token, user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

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

  useEffect(() => {
    if (!token || user?.role !== "buyer") return undefined;
    const controller = new AbortController();

    async function loadUnreadCount() {
      try {
        const response = await fetch(`${API_URL}/api/tenants/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (!response.ok) return;
        const data = await response.json();
        const ids = getNotificationIds(data);
        const saved = JSON.parse(
          window.localStorage.getItem(getReadNotificationsKey(user.id)) || "[]",
        );
        const readSet = new Set(Array.isArray(saved) ? saved : []);
        setUnreadCount(ids.filter((id) => !readSet.has(id)).length);
      } catch {
        // Silently ignore background badge fetch errors.
      }
    }

    loadUnreadCount();
    const handleUpdate = (event) => {
      if (typeof event.detail?.unreadCount === "number") {
        setUnreadCount(event.detail.unreadCount);
      } else {
        loadUnreadCount();
      }
    };
    window.addEventListener("hamdail-notifications-updated", handleUpdate);
    return () => {
      controller.abort();
      window.removeEventListener("hamdail-notifications-updated", handleUpdate);
    };
  }, [token, user?.id, user?.role]);

  return (
    <nav
      className="nav nav-pills flex-column gap-1 sidebar-nav"
      aria-label={language === "am" ? "የተከራይ ማውጫ" : "Tenant navigation"}
    >
      {navItems.map((item, index) => {
        const Icon = item.icon;
        const [itemPath, itemHash] = item.path.split("#");

        let isActive = false;
        if (item.key === "search") {
          isActive = pathname === "/properties" || pathname.startsWith("/property/");
        } else if (item.key === "history") {
          isActive = pathname === "/payment-history";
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
            aria-label={labels[index]}
            title={labels[index]}
            className={`nav-link rounded-3 d-flex align-items-center gap-3 px-3 py-2${
              isActive ? " active" : ""
            }`}
          >
            <Icon size={20} className="flex-shrink-0" aria-hidden="true" />
            <span className="text-truncate flex-grow-1">{labels[index]}</span>
            {item.key === "notifications" && unreadCount > 0 && (
              <span
                className={`badge rounded-pill ${
                  isActive ? "bg-dark text-white" : "bg-warning text-dark"
                }`}
                aria-label={`${unreadCount} unread notifications`}
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
