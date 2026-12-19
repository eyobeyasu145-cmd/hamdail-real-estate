import { useCallback, useEffect, useState } from "react";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";
import "./AdminTenantWorkflows.css";

const today = () => new Date().toISOString().slice(0, 10);
const nextYear = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().slice(0, 10);
};
const dateLabel = (value) => value ? new Date(value).toLocaleString() : "—";
const propertyTitle = (request) =>
  request.property?.title ||
  request.lease?.property?.title ||
  request.lease?.propertyId ||
  "Rental";
const tenantLabel = (request) =>
  request.tenant?.name || request.lease?.tenant?.name || "Tenant";

export default function AdminTenantWorkflows() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    const response = await fetch(`${API_URL}/api/tenants/admin/dashboard`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Unable to load tenant requests.");
    setData(result);
  }, [token]);

  useEffect(() => {
    load().catch((loadError) => setError(loadError.message));
  }, [load]);

  async function update(id, path, body) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API_URL}${path}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to update this request.");
      setNotice(result.message || "Request updated.");
      await load();
    } catch (updateError) {
      setError(updateError.message);
    } finally {
      setBusyId("");
    }
  }

  function submitApplication(event, application) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    update(application.id, `/api/tenants/admin/applications/${application.id}/review`, {
      decision: "approve",
      startDate: form.get("startDate"),
      endDate: form.get("endDate"),
      monthlyRent: form.get("monthlyRent"),
      paymentDueDay: form.get("paymentDueDay"),
      reviewNote: form.get("reviewNote"),
    });
  }

  const sections = data ? [
    { key: "applications", title: "Rental applications", items: data.applications },
    { key: "renewals", title: "Lease renewals", items: data.renewals },
    { key: "rentRequests", title: "Demo rent requests", items: data.rentRequests },
    { key: "maintenanceRequests", title: "Maintenance", items: data.maintenanceRequests },
    { key: "appointments", title: "Appointments", items: data.appointments },
  ] : [];

  return (
    <main className="admin-tenant-workflows">
      <header className="admin-tenant-heading">
        <div>
          <span>ADMIN WORKSPACE</span>
          <h1>Tenant requests</h1>
          <p>Review applications, leases and tenant service requests.</p>
        </div>
        <button className="btn btn-outline-success" type="button" onClick={() => load().catch((loadError) => setError(loadError.message))}>
          Refresh
        </button>
      </header>
      <div className="alert alert-info" role="note">
        Rent requests are demo records only. Approving one does not collect or confirm receipt of money.
      </div>
      {error && <div className="alert alert-warning" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      {!data && !error && <p role="status">Loading tenant requests…</p>}
      {data && (
        <div className="admin-tenant-sections">
          {sections.map((section) => (
            <section className="admin-tenant-section" key={section.key}>
              <div className="admin-tenant-section-heading">
                <h2>{section.title}</h2>
                <span>{section.items.length} pending</span>
              </div>
              {section.items.length === 0 ? (
                <p className="admin-tenant-empty">No pending requests.</p>
              ) : (
                <div className="admin-tenant-cards">
                  {section.items.map((request) => (
                    <article className="admin-tenant-card" key={request.id}>
                      <div className="admin-tenant-card-heading">
                        <div>
                          <h3>{propertyTitle(request)}</h3>
                          <p>{tenantLabel(request)}{request.tenant?.email ? ` · ${request.tenant.email}` : ""}</p>
                        </div>
                        <span className="admin-tenant-status">{request.status}</span>
                      </div>

                      {section.key === "applications" && (
                        <>
                          {request.message && <p className="admin-tenant-message">{request.message}</p>}
                          <form className="admin-tenant-lease-form" onSubmit={(event) => submitApplication(event, request)}>
                            <label>Lease starts<input className="form-control" type="date" name="startDate" defaultValue={today()} required /></label>
                            <label>Lease ends<input className="form-control" type="date" name="endDate" defaultValue={nextYear()} required /></label>
                            <label>Monthly rent (ETB)<input className="form-control" type="number" name="monthlyRent" min="0.01" step="0.01" defaultValue={request.property.monthlyRent || request.property.price} required /></label>
                            <label>Rent due day<input className="form-control" type="number" name="paymentDueDay" min="1" max="28" defaultValue="1" required /></label>
                            <label className="admin-tenant-note">Review note (optional)<input className="form-control" name="reviewNote" maxLength="2000" /></label>
                            <div className="admin-tenant-card-actions">
                              <button className="btn btn-success btn-sm" disabled={busyId === request.id}>Approve and create lease</button>
                              <button className="btn btn-outline-danger btn-sm" type="button" disabled={busyId === request.id} onClick={() => update(request.id, `/api/tenants/admin/applications/${request.id}/review`, { decision: "reject" })}>Reject</button>
                            </div>
                          </form>
                        </>
                      )}

                      {section.key === "renewals" && (
                        <>
                          <p className="admin-tenant-message">Requested extension to {dateLabel(request.requestedEndDate)}</p>
                          <div className="admin-tenant-card-actions">
                            <button className="btn btn-success btn-sm" disabled={busyId === request.id} onClick={() => update(request.id, `/api/tenants/admin/renewals/${request.id}/review`, { decision: "approve" })}>Approve renewal</button>
                            <button className="btn btn-outline-danger btn-sm" disabled={busyId === request.id} onClick={() => update(request.id, `/api/tenants/admin/renewals/${request.id}/review`, { decision: "reject" })}>Reject</button>
                          </div>
                        </>
                      )}

                      {section.key === "rentRequests" && (
                        <>
                          <p className="admin-tenant-message">{request.periodKey} · ETB {Number(request.amount).toLocaleString("en-ET")} · due {dateLabel(request.dueDate)}</p>
                          <p className="admin-tenant-warning">Demo request only — no funds are collected.</p>
                          <div className="admin-tenant-card-actions">
                            <button className="btn btn-success btn-sm" disabled={busyId === request.id} onClick={() => update(request.id, `/api/tenants/admin/rent-requests/${request.id}/review`, { decision: "approve" })}>Approve demo request</button>
                            <button className="btn btn-outline-danger btn-sm" disabled={busyId === request.id} onClick={() => update(request.id, `/api/tenants/admin/rent-requests/${request.id}/review`, { decision: "reject" })}>Reject</button>
                          </div>
                        </>
                      )}

                      {section.key === "maintenanceRequests" && (
                        <>
                          <p className="admin-tenant-message"><strong>{request.title}</strong><br />{request.description}</p>
                          <div className="admin-tenant-card-actions">
                            <button className="btn btn-outline-success btn-sm" disabled={busyId === request.id} onClick={() => update(request.id, `/api/tenants/admin/maintenance-requests/${request.id}`, { status: "in_progress" })}>Mark in progress</button>
                            <button className="btn btn-success btn-sm" disabled={busyId === request.id} onClick={() => update(request.id, `/api/tenants/admin/maintenance-requests/${request.id}`, { status: "resolved" })}>Resolve</button>
                            <button className="btn btn-outline-danger btn-sm" disabled={busyId === request.id} onClick={() => update(request.id, `/api/tenants/admin/maintenance-requests/${request.id}`, { status: "rejected" })}>Reject</button>
                          </div>
                        </>
                      )}

                      {section.key === "appointments" && (
                        <>
                          <p className="admin-tenant-message">{request.purpose}<br />Requested: {dateLabel(request.scheduledAt)}</p>
                          <div className="admin-tenant-card-actions">
                            {request.status === "pending" ? (
                              <>
                                <button className="btn btn-success btn-sm" disabled={busyId === request.id} onClick={() => update(request.id, `/api/tenants/admin/appointments/${request.id}`, { status: "confirmed" })}>Confirm</button>
                                <button className="btn btn-outline-danger btn-sm" disabled={busyId === request.id} onClick={() => update(request.id, `/api/tenants/admin/appointments/${request.id}`, { status: "rejected" })}>Reject</button>
                              </>
                            ) : (
                              <>
                                <button className="btn btn-success btn-sm" disabled={busyId === request.id} onClick={() => update(request.id, `/api/tenants/admin/appointments/${request.id}`, { status: "completed" })}>Mark completed</button>
                                <button className="btn btn-outline-danger btn-sm" disabled={busyId === request.id} onClick={() => update(request.id, `/api/tenants/admin/appointments/${request.id}`, { status: "canceled" })}>Cancel</button>
                              </>
                            )}
                          </div>
                        </>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
