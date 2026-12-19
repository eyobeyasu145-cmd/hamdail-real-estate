import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { API_URL } from "../api";
import { useAuth } from "../context/AuthContext";
import "./TenantWorkflowPanel.css";

const dateLabel = (value) =>
  value ? new Date(value).toLocaleDateString() : "—";
const nextDate = (value) => {
  const date = new Date(value);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

function WorkflowForm({ title, children, onSubmit, busy }) {
  return (
    <details className="tenant-workflow-form">
      <summary>{title}</summary>
      <form className="tenant-workflow-form-fields" onSubmit={onSubmit}>
        {children}
        <button className="btn btn-success btn-sm" disabled={busy}>
          {busy ? "Submitting…" : "Submit request"}
        </button>
      </form>
    </details>
  );
}

export default function TenantWorkflowPanel({ properties = [] }) {
  const { token } = useAuth();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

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
    <section className="tenant-workflows" aria-labelledby="tenant-workflows-title">
      <div className="tenant-workflows-heading">
        <div>
          <h2 id="tenant-workflows-title">My tenancy</h2>
          <p>Applications, leases, rent requests and home-service requests.</p>
        </div>
      </div>
      {error && <div className="alert alert-warning" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      {!data && !error && <p role="status">Loading your tenancy…</p>}
      {data && (
        <div className="tenant-workflow-grid">
          <article className="tenant-workflow-card" id="applications">
            <h3>Rental applications</h3>
            {data.applications.length ? data.applications.map((application) => (
              <div className="tenant-workflow-item" key={application.id}>
                <strong>{application.property.title}</strong>
                <span>{application.property.city} · {application.status}</span>
                {application.reviewNote && <p>{application.reviewNote}</p>}
              </div>
            )) : <p className="tenant-workflow-muted">No rental applications yet.</p>}
          </article>

          <article className="tenant-workflow-card tenant-workflow-card-wide" id="payments">
            <h3>Leases and requests</h3>
            {data.leases.length ? data.leases.map((lease) => (
              <div className="tenant-lease-item" key={lease.id}>
                <div className="tenant-lease-summary">
                  <div>
                    <strong>{lease.property.title}</strong>
                    <span>{lease.status} · {dateLabel(lease.startDate)} – {dateLabel(lease.endDate)}</span>
                  </div>
                  <strong>ETB {Number(lease.monthlyRent).toLocaleString("en-ET")} / month</strong>
                </div>
                <div className="tenant-workflow-actions">
                  {lease.status === "active" && (
                    <>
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
                        <label>Requested new end date<input className="form-control" type="date" name="requestedEndDate" min={nextDate(lease.endDate)} required /></label>
                        <label>Message (optional)<textarea className="form-control" name="message" maxLength="2000" /></label>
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
                        <label>Issue title<input className="form-control" name="title" minLength="3" maxLength="160" required /></label>
                        <label>Description<textarea className="form-control" name="description" minLength="5" maxLength="4000" required /></label>
                      </WorkflowForm>
                    </>
                  )}
                  {lease.renewalRequests.map((request) => (
                    <span className="tenant-request-status" key={request.id}>
                      Renewal: {request.status} · requested to {dateLabel(request.requestedEndDate)}
                    </span>
                  ))}
                  {lease.rentRequests.map((request) => (
                    <span className="tenant-request-status" key={request.id}>
                      {request.periodKey} rent: {request.status} · ETB {Number(request.amount).toLocaleString("en-ET")} (demo request, no funds collected)
                    </span>
                  ))}
                  {lease.maintenanceRequests.map((request) => (
                    <span className="tenant-request-status" key={request.id}>
                      Maintenance: {request.title} · {request.status}
                    </span>
                  ))}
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
                    <label>Date and time<input className="form-control" type="datetime-local" name="scheduledAt" min={new Date().toISOString().slice(0, 16)} required /></label>
                    <label>Purpose<textarea className="form-control" name="purpose" minLength="5" maxLength="2000" required /></label>
                  </WorkflowForm>
                </div>
              </div>
            )) : <p className="tenant-workflow-muted">An approved rental application will appear here as a lease.</p>}
          </article>

          <article className="tenant-workflow-card" id="appointments">
            <h3>Request a rental viewing</h3>
            <form
              className="tenant-workflow-form-fields"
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
              <label>Rental property
                <select className="form-select" name="propertyId" required defaultValue="">
                  <option value="" disabled>Select a rental</option>
                  {properties.filter((property) => property.listingIntent === "rent" && property.status !== "rented").map((property) => (
                    <option value={property.id || property._id} key={property.id || property._id}>{property.title}</option>
                  ))}
                </select>
              </label>
              <label>Date and time<input className="form-control" type="datetime-local" name="scheduledAt" min={new Date().toISOString().slice(0, 16)} required /></label>
              <label>Purpose<textarea className="form-control" name="purpose" minLength="5" maxLength="2000" required /></label>
              <button className="btn btn-success btn-sm" disabled={busy}>Request viewing</button>
            </form>
            {data.appointments.map((appointment) => (
              <div className="tenant-workflow-item" key={appointment.id}>
                <strong>{appointment.property?.title || appointment.lease?.property?.title || "Appointment"}</strong>
                <span>{dateLabel(appointment.scheduledAt)} · {appointment.status}</span>
                {appointment.reviewNote && <p>{appointment.reviewNote}</p>}
              </div>
            ))}
          </article>
          <article className="tenant-workflow-card" id="maintenance">
            <h3>Maintenance updates</h3>
            {data.maintenanceRequests.length ? data.maintenanceRequests.map((request) => (
              <div className="tenant-workflow-item" key={request.id}>
                <strong>{request.title}</strong>
                <span>{request.status}</span>
                {request.reviewNote && <p>{request.reviewNote}</p>}
              </div>
            )) : <p className="tenant-workflow-muted">Maintenance requests from an active lease will appear here.</p>}
          </article>
        </div>
      )}
      {data && (
        <article className="tenant-workflow-card tenant-notifications" id="notifications">
          <h3>Notifications</h3>
          <p className="tenant-workflow-muted">Latest updates from your rental applications and requests.</p>
          {notifications.length ? notifications.map((notification) => (
            <div className="tenant-workflow-item" key={notification.id}>
              <strong>{notification.title}</strong>
              <span>{notification.detail} · {dateLabel(notification.updatedAt)}</span>
            </div>
          )) : <p className="tenant-workflow-muted">No request updates yet.</p>}
        </article>
      )}
    </section>
  );
}
