import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { API_URL } from "../api";
import { useAuth } from "../context/AuthContext";
import { getReadNotificationsKey } from "./BuyerSidebar";

const dateLabel = (value) =>
  value ? new Date(value).toLocaleDateString() : "—";
const nextDate = (value) => {
  const date = new Date(value);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

function WorkflowForm({ title, children, onSubmit, busy }) {
  return (
    <details className="w-100 border rounded-3 p-2 bg-body-tertiary">
      <summary className="fw-semibold small text-success px-1" style={{ cursor: "pointer" }}>
        {title}
      </summary>
      <form className="d-grid gap-2 mt-2 p-1" onSubmit={onSubmit}>
        {children}
        <div>
          <button className="btn btn-success btn-sm" disabled={busy}>
            {busy ? "Submitting…" : "Submit request"}
          </button>
        </div>
      </form>
    </details>
  );
}

export default function TenantWorkflowPanel({ properties = [] }) {
  const { token, user } = useAuth();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = JSON.parse(
        window.localStorage.getItem(getReadNotificationsKey(user?.id)) || "[]",
      );
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const load = useCallback(async (signal) => {
    const response = await fetch(`${API_URL}/api/tenants/dashboard`, {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Unable to load tenant requests.");
    setData(result);
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).catch((loadError) => {
      if (loadError.name !== "AbortError") setError(loadError.message);
    });
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    if (!location.hash || !data) return undefined;
    const timer = window.setTimeout(() => {
      document
        .getElementById(location.hash.slice(1))
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [location.hash, data]);

  async function submit(event, path, getBody) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    const formElement = event.currentTarget;
    const formData = formElement.tagName === "FORM"
      ? new FormData(formElement)
      : new FormData();
    try {
      const response = await fetch(`${API_URL}${path}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(getBody(formData)),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to submit request.");
      setNotice(result.message || "Your request was submitted for admin review.");
      if (formElement.tagName === "FORM") formElement.reset();
      await load();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setBusy(false);
    }
  }

  async function cancelAppointment(id) {
    if (!window.confirm("Cancel this appointment?")) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/api/tenants/appointments/${id}/cancel`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to cancel appointment.");
      setNotice(result.message || "Appointment canceled.");
      await load();
    } catch (cancelError) {
      setError(cancelError.message);
    } finally {
      setBusy(false);
    }
  }

  const notifications = data
    ? [
        ...data.applications.map((application) => ({
          id: `application-${application.id}`,
          title: `Rental application ${application.status}`,
          detail: application.property.title,
          updatedAt: application.updatedAt || application.createdAt,
        })),
        ...data.leases.flatMap((lease) => [
          ...lease.renewalRequests.map((request) => ({
            id: `renewal-${request.id}`,
            title: `Lease renewal ${request.status}`,
            detail: lease.property.title,
            updatedAt: request.updatedAt || request.createdAt,
          })),
          ...lease.rentRequests.map((request) => ({
            id: `rent-${request.id}`,
            title: `Rent request ${request.status}`,
            detail: `${lease.property.title} · ${request.periodKey} · demo only, no funds collected`,
            updatedAt: request.updatedAt || request.createdAt,
          })),
          ...lease.maintenanceRequests.map((request) => ({
            id: `maintenance-${request.id}`,
            title: `Maintenance ${request.status}`,
            detail: `${lease.property.title} · ${request.title}`,
            updatedAt: request.updatedAt || request.createdAt,
          })),
        ]),
        ...data.appointments.map((appointment) => ({
          id: `appointment-${appointment.id}`,
          title: `Appointment ${appointment.status}`,
          detail: appointment.property?.title || appointment.lease?.property?.title || appointment.purpose,
          updatedAt: appointment.updatedAt || appointment.createdAt,
        })),
      ]
        .sort((left, right) => new Date(right.updatedAt) - new Date(left.updatedAt))
        .slice(0, 10)
    : [];

  if (error && !data) {
    return <div className="alert alert-warning mt-4" role="alert">{error}</div>;
  }

  return (
    <section className="my-4" aria-labelledby="tenant-workflows-title">
      <div className="mb-3">
        <h2 id="tenant-workflows-title" className="h4 fw-bold mb-1">My tenancy</h2>
        <p className="text-body-secondary small mb-0">
          Applications, leases, rent requests and home-service requests.
        </p>
      </div>

      {error && <div className="alert alert-warning" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      {!data && !error && (
        <div className="d-flex align-items-center gap-2 text-body-secondary" role="status">
          <span className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
          Loading your tenancy…
        </div>
      )}

      {data && (
        <>
          <div className="row g-3">
            <div className="col-12 col-lg-6 d-flex flex-column gap-3">
              <article className="card border shadow-sm rounded-4" id="applications">
                <div className="card-body">
                  <h3 className="h6 fw-bold mb-3">Rental applications</h3>
                  {data.applications.length ? (
                    <div className="list-group list-group-flush">
                      {data.applications.map((application) => (
                        <div className="list-group-item px-0" key={application.id}>
                          <div className="d-flex justify-content-between align-items-start gap-2">
                            <Link
                              to={`/property/${application.property.id}`}
                              className="small fw-bold text-decoration-none text-body"
                            >
                              {application.property.title}
                            </Link>
                            <span
                              className={`badge rounded-pill text-capitalize ${
                                application.status === "approved"
                                  ? "bg-success-subtle text-success-emphasis"
                                  : application.status === "rejected"
                                    ? "bg-danger-subtle text-danger-emphasis"
                                    : "bg-warning-subtle text-warning-emphasis"
                              }`}
                            >
                              {application.status}
                            </span>
                          </div>
                          <div className="text-body-secondary small">{application.property.city}</div>
                          {application.reviewNote && (
                            <p className="small text-body-secondary mb-0 mt-1">{application.reviewNote}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-body-secondary small mb-0">No rental applications yet.</p>
                  )}
                </div>
              </article>

              <article className="card border shadow-sm rounded-4" id="maintenance">
                <div className="card-body">
                  <h3 className="h6 fw-bold mb-2">Maintenance requests</h3>
                  <div className="alert alert-info small py-2 mb-3" role="note">
                    Routine building, plumbing, and electrical repairs are covered by the Property Owner.
                  </div>

                  {(() => {
                    const activeLeases = (data.leases || []).filter((l) => l.status === "active");
                    if (!activeLeases.length) {
                      return (
                        <div className="p-3 rounded-3 bg-body-tertiary border text-body-secondary small mb-3">
                          You don&apos;t have an active rental property yet. Maintenance requests are available once your rental application is approved.
                        </div>
                      );
                    }
                    return (
                      <form
                        className="d-grid gap-2 p-3 rounded-3 bg-body-tertiary border mb-3"
                        onSubmit={(event) => {
                          event.preventDefault();
                          const form = new FormData(event.currentTarget);
                          const leaseId = String(form.get("leaseId") || activeLeases[0].id);
                          const category = String(form.get("category") || "General");
                          const priority = String(form.get("priority") || "Medium");
                          const rawTitle = String(form.get("title") || "").trim();
                          const rawDescription = String(form.get("description") || "").trim();
                          submit(
                            event,
                            `/api/tenants/leases/${leaseId}/maintenance-requests`,
                            () => ({
                              title: `[${category} · ${priority}] ${rawTitle}`.slice(0, 160),
                              description: rawDescription,
                            }),
                          );
                        }}
                      >
                        <div className="fw-semibold small text-success">New Maintenance Request</div>
                        {activeLeases.length > 1 ? (
                          <select className="form-select form-select-sm" name="leaseId" defaultValue={activeLeases[0].id}>
                            {activeLeases.map((lease) => (
                              <option key={lease.id} value={lease.id}>
                                {lease.property?.title || "Active Rental"}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <>
                            <input type="hidden" name="leaseId" value={activeLeases[0].id} />
                            <div className="small text-body-secondary">
                              Property: <strong className="text-body">{activeLeases[0].property?.title || "Active Rental"}</strong>
                            </div>
                          </>
                        )}
                        <div className="row g-2">
                          <div className="col-6">
                            <select className="form-select form-select-sm" name="category" aria-label="Category" defaultValue="Plumbing">
                              <option value="Plumbing">Plumbing</option>
                              <option value="Electrical">Electrical</option>
                              <option value="Appliance">Appliance</option>
                              <option value="Structural">Structural</option>
                              <option value="General">General</option>
                            </select>
                          </div>
                          <div className="col-6">
                            <select className="form-select form-select-sm" name="priority" aria-label="Priority" defaultValue="Medium">
                              <option value="Low">Low priority</option>
                              <option value="Medium">Medium priority</option>
                              <option value="Urgent">Urgent</option>
                            </select>
                          </div>
                        </div>
                        <input
                          className="form-control form-control-sm"
                          name="title"
                          placeholder="Short issue summary (e.g., Leaking kitchen sink)"
                          minLength="3"
                          maxLength="120"
                          required
                        />
                        <textarea
                          className="form-control form-control-sm"
                          rows="2"
                          name="description"
                          placeholder="Describe the issue clearly..."
                          minLength="5"
                          maxLength="4000"
                          required
                        />
                        <div>
                          <button type="submit" className="btn btn-success btn-sm" disabled={busy}>
                            {busy ? "Submitting…" : "Submit Maintenance Request"}
                          </button>
                        </div>
                      </form>
                    );
                  })()}

                  {data.maintenanceRequests.length ? (
                    <div className="list-group list-group-flush">
                      {data.maintenanceRequests.map((request) => (
                        <div className="list-group-item px-0" key={request.id}>
                          <div className="d-flex justify-content-between align-items-start gap-2">
                            <strong className="small">{request.title}</strong>
                            <span
                              className={`badge rounded-pill text-capitalize ${
                                request.status === "resolved"
                                  ? "bg-success-subtle text-success-emphasis"
                                  : request.status === "in_progress"
                                    ? "bg-primary-subtle text-primary-emphasis"
                                    : request.status === "rejected"
                                      ? "bg-danger-subtle text-danger-emphasis"
                                      : "bg-warning-subtle text-warning-emphasis"
                              }`}
                            >
                              {request.status.replaceAll("_", " ")}
                            </span>
                          </div>
                          <div className="small text-body-secondary mt-1">
                            {request.lease?.property?.title ? `${request.lease.property.title} · ` : ""}
                            {dateLabel(request.createdAt)}
                          </div>
                          {request.description && (
                            <p className="small mb-1 mt-1">{request.description}</p>
                          )}
                          {request.reviewNote && (
                            <div className="small p-2 rounded-2 bg-body-tertiary border mt-1">
                              <strong>Response note:</strong> {request.reviewNote}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-body-secondary small mb-0">
                      No maintenance requests submitted yet.
                    </p>
                  )}
                </div>
              </article>
            </div>

            <div className="col-12 col-lg-6">
              <article className="card border shadow-sm rounded-4 h-100" id="payments">
                <div className="card-body">
                  <h3 className="h6 fw-bold mb-3">Leases and requests</h3>
                  {data.leases.length ? (
                    <div className="d-flex flex-column gap-3">
                      {data.leases.map((lease) => (
                        <div className="border-top pt-3" key={lease.id}>
                          <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                            <div>
                              <strong className="d-block">{lease.property.title}</strong>
                              <span className="small text-body-secondary">
                                <span className="text-capitalize">{lease.status}</span> · {dateLabel(lease.startDate)} – {dateLabel(lease.endDate)}
                              </span>
                            </div>
                            <strong className="text-success small">
                              ETB {Number(lease.monthlyRent).toLocaleString("en-ET")} / month
                            </strong>
                          </div>

                          <div className="d-flex flex-wrap gap-2 mt-2">
                            {lease.status === "active" && (
                              <>
                                {lease.property?.id && (
                                  <Link
                                    to={`/payment/checkout/${lease.property.id}`}
                                    className="btn btn-success btn-sm fw-semibold"
                                  >
                                    Pay Now (Chapa)
                                  </Link>
                                )}
                                <WorkflowForm
                                  title="Request renewal"
                                  busy={busy}
                                  onSubmit={(event) => submit(
                                    event,
                                    `/api/tenants/leases/${lease.id}/renewal-requests`,
                                    (form) => ({
                                      requestedEndDate: form.get("requestedEndDate"),
                                      message: form.get("message"),
                                    }),
                                  )}
                                >
                                  <label className="form-label small mb-0">
                                    Requested new end date
                                    <input className="form-control form-control-sm mt-1" type="date" name="requestedEndDate" min={nextDate(lease.endDate)} required />
                                  </label>
                                  <label className="form-label small mb-0">
                                    Message (optional)
                                    <textarea className="form-control form-control-sm mt-1" rows="2" name="message" maxLength="2000" />
                                  </label>
                                </WorkflowForm>
                                <button
                                  className="btn btn-outline-success btn-sm"
                                  disabled={busy}
                                  onClick={(event) => submit(
                                    event,
                                    `/api/tenants/leases/${lease.id}/rent-payment-requests`,
                                    () => ({}),
                                  )}
                                >
                                  Request this month’s rent review
                                </button>
                                <WorkflowForm
                                  title="Report a maintenance issue"
                                  busy={busy}
                                  onSubmit={(event) => submit(
                                    event,
                                    `/api/tenants/leases/${lease.id}/maintenance-requests`,
                                    (form) => ({
                                      title: form.get("title"),
                                      description: form.get("description"),
                                    }),
                                  )}
                                >
                                  <label className="form-label small mb-0">
                                    Issue title
                                    <input className="form-control form-control-sm mt-1" name="title" minLength="3" maxLength="160" required />
                                  </label>
                                  <label className="form-label small mb-0">
                                    Description
                                    <textarea className="form-control form-control-sm mt-1" rows="2" name="description" minLength="5" maxLength="4000" required />
                                  </label>
                                </WorkflowForm>
                              </>
                            )}
                            <WorkflowForm
                              title="Request an appointment"
                              busy={busy}
                              onSubmit={(event) => submit(
                                event,
                                "/api/tenants/appointments",
                                (form) => ({
                                  leaseId: lease.id,
                                  scheduledAt: form.get("scheduledAt"),
                                  purpose: form.get("purpose"),
                                }),
                              )}
                            >
                              <label className="form-label small mb-0">
                                Date and time
                                <input className="form-control form-control-sm mt-1" type="datetime-local" name="scheduledAt" min={new Date().toISOString().slice(0, 16)} required />
                              </label>
                              <label className="form-label small mb-0">
                                Purpose
                                <textarea className="form-control form-control-sm mt-1" rows="2" name="purpose" minLength="5" maxLength="2000" required />
                              </label>
                            </WorkflowForm>
                          </div>

                          <div className="d-flex flex-wrap gap-1 mt-2">
                            {lease.renewalRequests.map((request) => (
                              <span className="badge rounded-pill bg-body-secondary text-body-secondary fw-normal" key={request.id}>
                                Renewal: {request.status} · to {dateLabel(request.requestedEndDate)}
                              </span>
                            ))}
                            {lease.rentRequests.map((request) => (
                              <span className="badge rounded-pill bg-body-secondary text-body-secondary fw-normal" key={request.id}>
                                {request.periodKey} rent: {request.status} · ETB {Number(request.amount).toLocaleString("en-ET")} (demo)
                              </span>
                            ))}
                            {lease.maintenanceRequests.map((request) => (
                              <span className="badge rounded-pill bg-body-secondary text-body-secondary fw-normal" key={request.id}>
                                Maintenance: {request.title} · {request.status}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-body-secondary small mb-0">
                      An approved rental application will appear here as a lease.
                    </p>
                  )}
                </div>
              </article>
            </div>

            <div className="col-12 col-lg-6">
              <article className="card border shadow-sm rounded-4 h-100" id="appointments">
                <div className="card-body">
                  <h3 className="h6 fw-bold mb-3">Request a rental viewing</h3>
                  <form
                    className="d-grid gap-2 mb-3"
                    onSubmit={(event) => submit(
                      event,
                      "/api/tenants/appointments",
                      (form) => ({
                        propertyId: form.get("propertyId"),
                        scheduledAt: form.get("scheduledAt"),
                        purpose: form.get("purpose"),
                      }),
                    )}
                  >
                    <div>
                      <label className="form-label small mb-1" htmlFor="viewing-property">Property</label>
                      <select id="viewing-property" className="form-select form-select-sm" name="propertyId" required defaultValue="">
                        <option value="" disabled>Select an available property</option>
                        {properties.filter((property) => ["sale", "rent", "active"].includes(property.status)).map((property) => (
                          <option value={property.id || property._id} key={property.id || property._id}>
                            {property.title} ({property.listingIntent === "rent" ? "Rent" : "Sale"})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="form-label small mb-1" htmlFor="viewing-date">Date and time</label>
                      <input id="viewing-date" className="form-control form-control-sm" type="datetime-local" name="scheduledAt" min={new Date().toISOString().slice(0, 16)} required />
                    </div>
                    <div>
                      <label className="form-label small mb-1" htmlFor="viewing-purpose">Purpose</label>
                      <textarea id="viewing-purpose" className="form-control form-control-sm" rows="2" name="purpose" minLength="5" maxLength="2000" required />
                    </div>
                    <div>
                      <button className="btn btn-success btn-sm" disabled={busy}>Request viewing</button>
                    </div>
                  </form>

                  {data.appointments.length > 0 && (
                    <div className="list-group list-group-flush">
                      {data.appointments.map((appointment) => (
                        <div className="list-group-item px-0" key={appointment.id}>
                          <div className="d-flex justify-content-between align-items-start gap-2">
                            <strong className="small">{appointment.property?.title || appointment.lease?.property?.title || "Appointment"}</strong>
                            <span className="badge bg-info-subtle text-info-emphasis text-capitalize">
                              {appointment.status}
                            </span>
                          </div>
                          <div className="d-flex justify-content-between align-items-center gap-2 mt-1">
                            <span className="text-body-secondary small">{new Date(appointment.scheduledAt).toLocaleString()}</span>
                            {["pending", "confirmed"].includes(appointment.status) && (
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm py-0 px-2"
                                disabled={busy}
                                onClick={() => cancelAppointment(appointment.id)}
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                          {appointment.reviewNote && (
                            <p className="small text-body-secondary mb-0 mt-1">{appointment.reviewNote}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            </div>

            <div className="col-12 col-lg-6">
              <article className="card border shadow-sm rounded-4 h-100" id="notifications">
                <div className="card-body">
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                    <div>
                      <h3 className="h6 fw-bold mb-1">
                        Notifications{" "}
                        {notifications.filter((n) => !readIds.includes(n.id)).length > 0 && (
                          <span className="badge rounded-pill bg-warning text-dark ms-1">
                            {notifications.filter((n) => !readIds.includes(n.id)).length} unread
                          </span>
                        )}
                      </h3>
                      <p className="text-body-secondary small mb-0">
                        Latest updates from your rental applications and requests.
                      </p>
                    </div>
                    {notifications.some((n) => !readIds.includes(n.id)) && (
                      <button
                        type="button"
                        className="btn btn-outline-success btn-sm"
                        onClick={() => {
                          const next = Array.from(new Set([...readIds, ...notifications.map((n) => n.id)]));
                          setReadIds(next);
                          window.localStorage.setItem(getReadNotificationsKey(user?.id), JSON.stringify(next));
                          window.dispatchEvent(new CustomEvent("hamdail-notifications-updated", { detail: { unreadCount: 0 } }));
                        }}
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>
                  {notifications.length ? (
                    <div className="list-group list-group-flush">
                      {notifications.map((notification) => {
                        const isRead = readIds.includes(notification.id);
                        return (
                          <div
                            className={`list-group-item px-2 rounded-2 d-flex justify-content-between align-items-start gap-2 ${
                              isRead ? "" : "bg-success-subtle bg-opacity-50"
                            }`}
                            key={notification.id}
                          >
                            <div>
                              <strong className="small d-block">
                                {!isRead && <span className="badge bg-warning text-dark me-2">New</span>}
                                {notification.title}
                              </strong>
                              <span className="text-body-secondary small">
                                {notification.detail} · {dateLabel(notification.updatedAt)}
                              </span>
                            </div>
                            {!isRead && (
                              <button
                                type="button"
                                className="btn btn-link btn-sm text-success p-0 text-nowrap"
                                onClick={() => {
                                  const next = Array.from(new Set([...readIds, notification.id]));
                                  setReadIds(next);
                                  window.localStorage.setItem(getReadNotificationsKey(user?.id), JSON.stringify(next));
                                  const remaining = notifications.filter((n) => !next.includes(n.id)).length;
                                  window.dispatchEvent(new CustomEvent("hamdail-notifications-updated", { detail: { unreadCount: remaining } }));
                                }}
                              >
                                Mark read
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-body-secondary small mb-0">No request updates yet.</p>
                  )}
                </div>
              </article>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
