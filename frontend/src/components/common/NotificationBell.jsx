import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  HiOutlineBanknotes,
  HiOutlineBell,
  HiOutlineBuildingOffice2,
  HiOutlineCalendarDays,
  HiOutlineDocumentText,
  HiOutlineEnvelope,
  HiOutlineWrenchScrewdriver,
} from "react-icons/hi2";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "../../context/LanguageContext";

function relativeTime(dateValue) {
  if (!dateValue) return "";
  const diffSeconds = Math.max(0, Math.floor((Date.now() - new Date(dateValue).getTime()) / 1000));
  if (diffSeconds < 60) return "Just now";
  const mins = Math.floor(diffSeconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function getTypeIcon(type) {
  switch (type) {
    case "payment":
      return HiOutlineBanknotes;
    case "property":
      return HiOutlineBuildingOffice2;
    case "maintenance":
      return HiOutlineWrenchScrewdriver;
    case "appointment":
      return HiOutlineCalendarDays;
    case "contact":
      return HiOutlineEnvelope;
    default:
      return HiOutlineDocumentText;
  }
}

export default function NotificationBell() {
  const { user, token } = useAuth();
  const { language } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);
  const storageKey = `hamdail-read-notifications-${user?.id || "anon"}`;

  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
      setReadIds(Array.isArray(saved) ? saved : []);
    } catch {
      setReadIds([]);
    }
  }, [storageKey]);

  const loadNotifications = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) return;
      const result = await response.json();
      setNotifications(Array.isArray(result.notifications) ? result.notifications : []);
    } catch {
      // Silently ignore transient polling errors.
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const handleSync = () => {
      try {
        const saved = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
        setReadIds(Array.isArray(saved) ? saved : []);
      } catch {
        setReadIds([]);
      }
    };
    window.addEventListener("hamdail-notifications-updated", handleSync);
    return () => window.removeEventListener("hamdail-notifications-updated", handleSync);
  }, [storageKey]);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const readSet = new Set(readIds);
  const unreadCount = notifications.filter((item) => !readSet.has(item.id)).length;

  const persistRead = (nextIds) => {
    setReadIds(nextIds);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(nextIds));
    } catch {
      // Ignore storage failures.
    }
    const nextUnread = notifications.filter((item) => !new Set(nextIds).has(item.id)).length;
    window.dispatchEvent(
      new CustomEvent("hamdail-notifications-updated", { detail: { unreadCount: nextUnread } }),
    );
  };

  const handleOpenItem = (item) => {
    if (!readSet.has(item.id)) {
      persistRead([...readIds, item.id]);
      fetch(`${API_URL}/api/notifications/${encodeURIComponent(item.id)}/read`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  const handleMarkAllRead = () => {
    const allIds = Array.from(new Set([...readIds, ...notifications.map((n) => n.id)]));
    persistRead(allIds);
    fetch(`${API_URL}/api/notifications/read-all`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
  };

  const titleLabel =
    language === "am" ? "ማሳወቂያዎች" : language === "om" ? "Beeksisoota" : "Notifications";
  const markAllLabel =
    language === "am" ? "ሁሉንም አንብብ" : language === "om" ? "Hunda dubbisi" : "Mark all as read";
  const emptyLabel =
    language === "am" ? "ምንም ማሳወቂያ የለም።" : language === "om" ? "Beeksisni hin jiru." : "No notifications yet.";

  return (
    <div className="position-relative" ref={containerRef}>
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm position-relative d-inline-flex align-items-center justify-content-center"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) loadNotifications();
        }}
        aria-label={titleLabel}
        aria-expanded={open}
        title={titleLabel}
      >
        <HiOutlineBell size={18} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="dropdown-menu dropdown-menu-end show shadow border rounded-4 p-0 position-absolute end-0 mt-2 overflow-hidden"
          style={{ width: 320, maxWidth: "90vw", zIndex: 1085 }}
        >
          <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom bg-body-tertiary">
            <strong className="small">{titleLabel}</strong>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-decoration-none text-success fw-semibold"
                onClick={handleMarkAllRead}
              >
                {markAllLabel}
              </button>
            )}
          </div>

          <div style={{ maxHeight: 340, overflowY: "auto" }}>
            {loading && notifications.length === 0 ? (
              <div className="p-3 text-center text-body-secondary small">Loading...</div>
            ) : notifications.length === 0 ? (
              <div className="p-4 text-center text-body-secondary small">{emptyLabel}</div>
            ) : (
              notifications.map((item) => {
                const Icon = getTypeIcon(item.type);
                const unread = !readSet.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`dropdown-item d-flex align-items-start gap-2 px-3 py-2 border-bottom text-wrap ${
                      unread ? "bg-success-subtle bg-opacity-25" : ""
                    }`}
                    onClick={() => handleOpenItem(item)}
                  >
                    <span className="rounded-circle bg-body-secondary p-2 text-success flex-shrink-0 mt-1">
                      <Icon size={15} aria-hidden="true" />
                    </span>
                    <span className="flex-grow-1 min-w-0 text-start">
                      <span className="d-flex justify-content-between align-items-center gap-1">
                        <strong className="small text-truncate">{item.title}</strong>
                        <small className="text-body-secondary flex-shrink-0" style={{ fontSize: "0.7rem" }}>
                          {relativeTime(item.createdAt)}
                        </small>
                      </span>
                      <span className="d-block small text-body-secondary text-truncate">
                        {item.message}
                      </span>
                    </span>
                    {unread && (
                      <span
                        className="rounded-circle bg-success flex-shrink-0 mt-2"
                        style={{ width: 8, height: 8 }}
                        aria-label="Unread"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="px-3 py-2 border-top bg-body-tertiary text-center">
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-decoration-none text-success fw-semibold"
              onClick={() => {
                setOpen(false);
                navigate("/notifications");
              }}
            >
              {language === "am" ? "ሁሉንም ማሳወቂያዎች ይመልከቱ" : language === "om" ? "Beeksisoota hunda ilaali" : "See all notifications"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
