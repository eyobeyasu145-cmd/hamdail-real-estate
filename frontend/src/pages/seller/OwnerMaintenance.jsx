import { useCallback, useEffect, useState } from "react";
import { HiOutlineArrowPath, HiOutlinePhone, HiOutlineWrenchScrewdriver } from "react-icons/hi2";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "../../context/LanguageContext";

const dateLabel = (value) => (value ? new Date(value).toLocaleDateString() : "—");

function statusBadgeClass(status) {
  if (status === "resolved") return "bg-success-subtle text-success-emphasis";
  if (status === "in_progress") return "bg-primary-subtle text-primary-emphasis";
  if (status === "rejected") return "bg-danger-subtle text-danger-emphasis";
  return "bg-warning-subtle text-warning-emphasis";
}

export default function OwnerMaintenance() {
  const { token } = useAuth();
  const { language, t } = useTranslation();
  const am = language === "am";
  const om = language === "om";

  const copy = {
    title: am ? "የጥገና ጥያቄዎች" : om ? "Gaaffii Suphaa" : "Maintenance Requests",
    subtitle: am
      ? "በተከራዩ ንብረቶችዎ ላይ የቀረቡ የጥገና ጥያቄዎችን ይመልከቱ እና ያዘምኑ።"
      : om
        ? "Gaaffii suphaa qabeenya kireeffamee dhiyaatan hordofaa fi haaromsaa."
        : "Review and resolve maintenance tickets submitted by tenants for your properties.",
    all: am ? "ሁሉም" : om ? "Hunda" : "All statuses",
    pending: t("status.pending"),
    inProgress: am ? "በሂደት ላይ" : om ? "Adeemsa irra" : "In Progress",
    resolved: am ? "ተፈቷል" : om ? "Furameera" : "Resolved",
    rejected: t("status.rejected"),
    empty: am
      ? "ምንም የጥገና ጥያቄዎች የሉም።"
      : om
        ? "Gaaffiin suphaa hin jiru."
        : "No maintenance requests match this filter.",
    noteLabel: am ? "የባለሙያ / የመልስ ማስታወሻ (አማራጭ)" : om ? "Yaada ogeessaa / deebii" : "Technician / Response Note (optional)",
    notePlaceholder: am
      ? "የጥገና ቀጠሮ ወይም ማብራሪያ ያክሉ…"
      : om
        ? "Yeroo suphaa ykn ibsa dabali…"
        : "Add technician schedule or repair update...",
    markInProgress: am ? "በሂደት ላይ አድርግ" : om ? "Adeemsa irra godhi" : "Mark in progress",
    markResolved: am ? "ተፈቷል በል" : om ? "Furameera jedhi" : "Resolve",
    markRejected: am ? "ውድቅ አድርግ" : om ? "Haqi" : "Reject",
    refresh: t("common.refresh"),
    loading: t("common.loading"),
  };

  const [tickets, setTickets] = useState([]);
  const [filter, setFilter] = useState("all");
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `${API_URL}/api/tenants/owner/maintenance-requests?status=${encodeURIComponent(filter)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load maintenance requests.");
      setTickets(result.maintenanceRequests || []);
    } catch (err) {
      setError(err.message || "Unable to load maintenance requests.");
    } finally {
      setLoading(false);
    }
  }, [token, filter]);

  useEffect(() => {
    if (token) loadTickets();
  }, [token, loadTickets]);

  const updateTicket = async (id, status) => {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const reviewNote = (notes[id] || "").trim();
      const response = await fetch(`${API_URL}/api/tenants/owner/maintenance-requests/${id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status,
          ...(reviewNote ? { reviewNote } : {}),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to update ticket.");
      setNotice(result.message || "Maintenance request updated.");
      await loadTickets();
    } catch (err) {
      setError(err.message || "Unable to update ticket.");
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="container-fluid py-4 px-3 px-lg-4">
      <div className="mx-auto" style={{ maxWidth: 1120 }}>
        <header className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-1 d-flex align-items-center gap-2">
              <HiOutlineWrenchScrewdriver className="text-success" aria-hidden="true" />
              {copy.title}
            </h1>
            <p className="text-body-secondary mb-0">{copy.subtitle}</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <select
              className="form-select form-select-sm w-auto"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              aria-label="Filter maintenance status"
            >
              <option value="all">{copy.all}</option>
              <option value="pending">{copy.pending}</option>
              <option value="in_progress">{copy.inProgress}</option>
              <option value="resolved">{copy.resolved}</option>
              <option value="rejected">{copy.rejected}</option>
            </select>
            <button
              type="button"
              className="btn btn-outline-success btn-sm"
              onClick={loadTickets}
              disabled={loading}
            >
              <HiOutlineArrowPath className="me-1" aria-hidden="true" />
              {copy.refresh}
            </button>
          </div>
        </header>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {notice && <div className="alert alert-success" role="status">{notice}</div>}

        {loading ? (
          <div className="d-flex align-items-center gap-2 text-body-secondary" role="status">
            <span className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
            {copy.loading}
          </div>
        ) : tickets.length === 0 ? (
          <div className="card border shadow-sm rounded-4">
            <div className="card-body p-4 text-body-secondary">{copy.empty}</div>
          </div>
        ) : (
          <div className="row g-3">
            {tickets.map((ticket) => {
              const property = ticket.lease?.property;
              const tenant = ticket.tenant;
              return (
                <div className="col-12 col-lg-6" key={ticket.id}>
                  <article className="card border shadow-sm rounded-4 h-100">
                    <div className="card-body p-4 d-flex flex-column gap-2">
                      <div className="d-flex justify-content-between align-items-start gap-2">
                        <div className="min-w-0">
                          <h2 className="h6 fw-bold mb-1">{ticket.title}</h2>
                          <div className="small text-body-secondary">
                            {property?.title || "Rental Property"}
                            {property?.area ? ` · ${property.area}` : ""}
                            {property?.city ? `, ${property.city}` : ""}
                          </div>
                        </div>
                        <span className={`badge rounded-pill text-capitalize flex-shrink-0 ${statusBadgeClass(ticket.status)}`}>
                          {ticket.status.replaceAll("_", " ")}
                        </span>
                      </div>

                      <div className="small d-flex flex-wrap align-items-center gap-2 text-body-secondary">
                        <strong className="text-body">{tenant?.name || "Tenant"}</strong>
                        {tenant?.phone && (
                          <a href={`tel:${tenant.phone}`} className="text-success text-decoration-none d-inline-flex align-items-center gap-1">
                            <HiOutlinePhone size={14} aria-hidden="true" />
                            {tenant.phone}
                          </a>
                        )}
                        <span>· {dateLabel(ticket.createdAt)}</span>
                      </div>

                      <p className="small mb-2 p-2 rounded-3 bg-body-tertiary border">
                        {ticket.description}
                      </p>

                      {ticket.reviewNote && (
                        <div className="small text-body-secondary">
                          <strong>Saved note:</strong> {ticket.reviewNote}
                        </div>
                      )}

                      <div className="mt-auto pt-2 border-top">
                        <label className="form-label small mb-1" htmlFor={`owner-maint-note-${ticket.id}`}>
                          {copy.noteLabel}
                        </label>
                        <input
                          id={`owner-maint-note-${ticket.id}`}
                          type="text"
                          className="form-control form-control-sm mb-2"
                          maxLength={2000}
                          placeholder={copy.notePlaceholder}
                          value={notes[ticket.id] || ""}
                          onChange={(e) => setNotes((prev) => ({ ...prev, [ticket.id]: e.target.value }))}
                        />
                        <div className="d-flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm"
                            disabled={busyId === ticket.id}
                            onClick={() => updateTicket(ticket.id, "in_progress")}
                          >
                            {copy.markInProgress}
                          </button>
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            disabled={busyId === ticket.id}
                            onClick={() => updateTicket(ticket.id, "resolved")}
                          >
                            {copy.markResolved}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            disabled={busyId === ticket.id}
                            onClick={() => updateTicket(ticket.id, "rejected")}
                          >
                            {copy.markRejected}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
