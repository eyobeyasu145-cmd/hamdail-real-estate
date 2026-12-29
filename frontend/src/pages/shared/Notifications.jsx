import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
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

const getTypeIcon = (type) => {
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
};

export default function Notifications() {
  const { user, token } = useAuth();
  const { language } = useTranslation();
  const am = language === "am";
  const om = language === "om";
  const storageKey = `hamdail-read-notifications-${user?.id || "anon"}`;

  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const loadNotifications = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load notifications.");
      setNotifications(Array.isArray(result.notifications) ? result.notifications : []);
    } catch (err) {
      setError(err.message || "Unable to load notifications.");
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

  const readSet = useMemo(() => new Set(readIds), [readIds]);
  const unreadCount = useMemo(
    () => notifications.filter((item) => !readSet.has(item.id)).length,
    [notifications, readSet],
  );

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

  const markRead = (id) => {
    if (readSet.has(id)) return;
    persistRead([...readIds, id]);
    fetch(`${API_URL}/api/notifications/${encodeURIComponent(id)}/read`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
  };

  const markAllRead = () => {
    const allIds = Array.from(new Set([...readIds, ...notifications.map((n) => n.id)]));
    persistRead(allIds);
    fetch(`${API_URL}/api/notifications/read-all`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
  };

  const availableTypes = useMemo(
    () => Array.from(new Set(notifications.map((n) => n.type).filter(Boolean))),
    [notifications],
  );

  const filtered = useMemo(() => {
    if (filter === "all") return notifications;
    if (filter === "unread") return notifications.filter((item) => !readSet.has(item.id));
    return notifications.filter((item) => item.type === filter);
  }, [notifications, filter, readSet]);

  const copy = {
    title: am ? "ማሳወቂያዎች" : om ? "Beeksisoota" : "Notifications",
    unreadSubtitle: (count) =>
      am
        ? `${count} ያልተነበቡ መልዕክቶች።`
        : om
          ? `Beeksisoota hin dubbifamin ${count}.`
          : `${count} unread update${count === 1 ? "" : "s"}.`,
    allCaughtUp: am ? "ሁሉንም አንብበዋል።" : om ? "Hunda dubbifteerta." : "You are all caught up.",
    all: am ? "ሁሉም" : om ? "Hunda" : "All",
    unread: am ? "ያልተነበቡ" : om ? "Hin dubbifamin" : "Unread",
    recent: am ? "የቅርብ ጊዜ" : om ? "Dhiyoo kana" : "Recent",
    markRead: am ? "አንብቤያለሁ" : om ? "Dubbiseera" : "Mark read",
    markAll: am ? "ሁሉንም አንብብ" : om ? "Hunda dubbisi" : "Mark all as read",
    empty: am ? "በዚህ እይታ ውስጥ ማሳወቂያ የለም።" : om ? "Beeksisni hin jiru." : "No notifications in this view.",
    typeLabels: {
      appointment: am ? "ቀጠሮዎች" : om ? "Beellama" : "Appointments",
      payment: am ? "ክፍያዎች" : om ? "Kaffaltii" : "Payments",
      maintenance: am ? "ጥገና" : om ? "Suphaa" : "Maintenance",
      property: am ? "ንብረቶች" : om ? "Qabeenya" : "Properties",
      application: am ? "ማመልከቻዎች" : om ? "Iyyannoo" : "Applications",
      contact: am ? "መልዕክቶች" : om ? "Ergaa" : "Contacts",
    },
  };

  return (
    <div className="container-fluid py-4 px-3 px-lg-4">
      <div className="mx-auto" style={{ maxWidth: 960 }}>
        <header className="mb-3">
          <h1 className="h3 fw-bold mb-1 d-flex align-items-center gap-2">
            <HiOutlineBell className="text-success" aria-hidden="true" />
            {copy.title}
          </h1>
          <p className="text-body-secondary mb-0">
            {unreadCount > 0 ? copy.unreadSubtitle(unreadCount) : copy.allCaughtUp}
          </p>
        </header>

        <div className="d-flex flex-wrap gap-2 mb-4" role="tablist" aria-label="Filter notifications">
          <button
            type="button"
            role="tab"
            aria-selected={filter === "all"}
            className={`pill-filter${filter === "all" ? " active" : ""}`}
            onClick={() => setFilter("all")}
          >
            <span>{copy.all}</span>
            <span className="pill-filter-count">{notifications.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "unread"}
            className={`pill-filter${filter === "unread" ? " active" : ""}`}
            onClick={() => setFilter("unread")}
          >
            <span>{copy.unread}</span>
            <span className="pill-filter-count">{unreadCount}</span>
          </button>
          {availableTypes.map((type) => {
            const count = notifications.filter((n) => n.type === type).length;
            return (
              <button
                key={type}
                type="button"
                role="tab"
                aria-selected={filter === type}
                className={`pill-filter${filter === type ? " active" : ""}`}
                onClick={() => setFilter(type)}
              >
                <span>{copy.typeLabels[type] || type}</span>
                <span className="pill-filter-count">{count}</span>
              </button>
            );
          })}
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}

        <section className="card border shadow-sm rounded-4">
          <div className="card-body p-4">
            <h2 className="h6 fw-bold mb-3">{copy.recent}</h2>

            {loading ? (
              <div className="d-flex align-items-center gap-2 text-body-secondary py-2" role="status">
                <span className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
                Loading notifications...
              </div>
            ) : filtered.length === 0 ? (
              <p className="text-body-secondary small mb-0 py-2">{copy.empty}</p>
            ) : (
              <div className="list-group list-group-flush">
                {filtered.map((item) => {
                  const Icon = getTypeIcon(item.type);
                  const unread = !readSet.has(item.id);
                  return (
                    <div
                      key={item.id}
                      className="list-group-item px-0 py-3 d-flex flex-wrap justify-content-between align-items-center gap-3"
                    >
                      <div className="d-flex align-items-start gap-3 min-w-0 flex-grow-1">
                        <span className="rounded-circle bg-body-secondary p-2 text-success flex-shrink-0">
                          <Icon size={18} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <Link
                            to={item.link || "/"}
                            onClick={() => markRead(item.id)}
                            className="text-decoration-none text-body d-flex align-items-center gap-2"
                          >
                            <strong className={`small${unread ? "" : " text-body-secondary"}`}>
                              {item.title}
                            </strong>
                            {unread && (
                              <span
                                className="rounded-circle bg-success flex-shrink-0"
                                style={{ width: 7, height: 7 }}
                                aria-label="Unread"
                              />
                            )}
                          </Link>
                          <div className="small text-body-secondary">
                            {item.message}
                            {item.createdAt ? ` · ${new Date(item.createdAt).toLocaleDateString()}` : ""}
                          </div>
                        </div>
                      </div>

                      {unread && (
                        <button
                          type="button"
                          className="btn btn-link btn-sm text-success fw-semibold text-decoration-none p-0 flex-shrink-0"
                          onClick={() => markRead(item.id)}
                        >
                          {copy.markRead}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {unreadCount > 0 && (
              <div className="pt-3 mt-2 border-top">
                <button
                  type="button"
                  className="btn btn-link btn-sm text-success fw-semibold text-decoration-none p-0"
                  onClick={markAllRead}
                >
                  {copy.markAll}
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
