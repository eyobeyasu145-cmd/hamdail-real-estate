import { useCallback, useEffect, useState } from "react";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";

const today = () => new Date().toISOString().slice(0, 10);
const nextYear = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().slice(0, 10);
};
const dateLabel = (value) => (value ? new Date(value).toLocaleString() : "—");
const propertyTitle = (request) =>
  request.property?.title ||
  request.lease?.property?.title ||
  request.lease?.propertyId ||
  "Rental";
const tenantLabel = (request) =>
  request.tenant?.name || request.lease?.tenant?.name || "Tenant";

export default function AdminTenantWorkflows() {
  const { token } = useAuth();
  const { language } = useLanguage();
  const am = language === "am";
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");
  const [appointmentEdits, setAppointmentEdits] = useState({});

  const setAppointmentField = (id, field, value) => {
    setAppointmentEdits((current) => ({
      ...current,
      [id]: { ...current[id], [field]: value },
    }));
  };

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

  const sections = data
    ? [
        { key: "applications", title: am ? "የኪራይ ማመልከቻዎች" : "Rental applications", items: data.applications },
        { key: "renewals", title: am ? "የውል እድሳቶች" : "Lease renewals", items: data.renewals },
        { key: "rentRequests", title: am ? "የዴሞ ኪራይ ጥያቄዎች" : "Demo rent requests", items: data.rentRequests },
        { key: "maintenanceRequests", title: am ? "ጥገና" : "Maintenance", items: data.maintenanceRequests },
        { key: "appointments", title: am ? "ቀጠሮዎች" : "Appointments", items: data.appointments },
      ]
    : [];

  return (
    <div className="container-fluid py-4 px-3 px-lg-4">
      <div className="mx-auto" style={{ maxWidth: 1120 }}>
        <header className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <span className="text-uppercase small fw-bold text-success">
              {am ? "የአስተዳዳሪ የስራ ቦታ" : "Admin Workspace"}
            </span>
            <h1 className="h3 fw-bold mb-1">
              {am ? "የተከራይ ጥያቄዎች" : "Tenant requests"}
            </h1>
            <p className="text-body-secondary mb-0">
              {am
                ? "ማመልከቻዎችን፣ ውሎችን እና የተከራይ አገልግሎት ጥያቄዎችን ይገምግሙ።"
                : "Review applications, leases and tenant service requests."}
            </p>
          </div>
          <button
            className="btn btn-outline-success"
            type="button"
            onClick={() => load().catch((loadError) => setError(loadError.message))}
          >
            {am ? "አድስ" : "Refresh"}
          </button>
        </header>

        <div className="alert alert-info" role="note">
          Rent requests are demo records only. Approving one does not collect or confirm receipt of money.
        </div>
        {error && <div className="alert alert-warning" role="alert">{error}</div>}
        {notice && <div className="alert alert-success" role="status">{notice}</div>}
        {!data && !error && (
          <div className="d-flex align-items-center gap-2 text-body-secondary" role="status">
            <span className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
            Loading tenant requests…
          </div>
        )}

        {data && (
          <div className="d-flex flex-column gap-4">
            {sections.map((section) => (
              <section className="card border shadow-sm rounded-4" key={section.key}>
                <div className="card-header bg-transparent d-flex justify-content-between align-items-center gap-2 px-4 py-3">
                  <h2 className="h6 fw-bold mb-0">{section.title}</h2>
                  <span className="badge rounded-pill bg-success-subtle text-success-emphasis">
                    {section.items.length} pending
                  </span>
                </div>
                <div className="card-body p-4">
                  {section.items.length === 0 ? (
                    <p className="text-body-secondary small mb-0">No pending requests.</p>
                  ) : (
                    <div className="row g-3">
                      {section.items.map((request) => (
                        <div className="col-12 col-lg-6" key={request.id}>
                          <article className="card border bg-body-tertiary rounded-3 h-100">
                            <div className="card-body p-3">
                              <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                                <div className="min-w-0">
                                  <h3 className="h6 fw-bold mb-0">{propertyTitle(request)}</h3>
                                  <p className="text-body-secondary small mb-0 text-break">
                                    {tenantLabel(request)}
                                    {request.tenant?.email ? ` · ${request.tenant.email}` : ""}
                                  </p>
                                </div>
                                <span className="badge rounded-pill bg-secondary-subtle text-secondary-emphasis text-capitalize flex-shrink-0">
                                  {request.status}
                                </span>
                              </div>

                              {section.key === "applications" && (
                                <>
                                  {request.message && (
                                    <p className="small text-body-secondary mb-2">{request.message}</p>
                                  )}
                                  <form
                                    className="row g-2 mt-1"
                                    onSubmit={(event) => submitApplication(event, request)}
                                  >
                                    <div className="col-12 col-sm-6">
                                      <label className="form-label small mb-1">Lease starts</label>
                                      <input className="form-control form-control-sm" type="date" name="startDate" defaultValue={today()} required />
                                    </div>
                                    <div className="col-12 col-sm-6">
                                      <label className="form-label small mb-1">Lease ends</label>
                                      <input className="form-control form-control-sm" type="date" name="endDate" defaultValue={nextYear()} required />
                                    </div>
                                    <div className="col-12 col-sm-6">
                                      <label className="form-label small mb-1">Monthly rent (ETB)</label>
                                      <input className="form-control form-control-sm" type="number" name="monthlyRent" min="0.01" step="0.01" defaultValue={request.property.monthlyRent || request.property.price} required />
                                    </div>
                                    <div className="col-12 col-sm-6">
                                      <label className="form-label small mb-1">Rent due day</label>
                                      <input className="form-control form-control-sm" type="number" name="paymentDueDay" min="1" max="28" defaultValue="1" required />
                                    </div>
                                    <div className="col-12">
                                      <label className="form-label small mb-1">Review note (optional)</label>
                                      <input className="form-control form-control-sm" name="reviewNote" maxLength="2000" />
                                    </div>
                                    <div className="col-12 d-flex flex-wrap gap-2 mt-2">
                                      <button className="btn btn-success btn-sm" disabled={busyId === request.id}>
                                        Approve and create lease
                                      </button>
                                      <button
                                        className="btn btn-outline-danger btn-sm"
                                        type="button"
                                        disabled={busyId === request.id}
                                        onClick={() => update(request.id, `/api/tenants/admin/applications/${request.id}/review`, { decision: "reject" })}
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  </form>
                                </>
                              )}

                              {section.key === "renewals" && (
                                <>
                                  <p className="small text-body-secondary mb-3">
                                    Requested extension to {dateLabel(request.requestedEndDate)}
                                  </p>
                                  <div className="d-flex flex-wrap gap-2">
                                    <button
                                      className="btn btn-success btn-sm"
                                      disabled={busyId === request.id}
                                      onClick={() => update(request.id, `/api/tenants/admin/renewals/${request.id}/review`, { decision: "approve" })}
                                    >
                                      Approve renewal
                                    </button>
                                    <button
                                      className="btn btn-outline-danger btn-sm"
                                      disabled={busyId === request.id}
                                      onClick={() => update(request.id, `/api/tenants/admin/renewals/${request.id}/review`, { decision: "reject" })}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                </>
                              )}

                              {section.key === "rentRequests" && (
                                <>
                                  <p className="small text-body-secondary mb-1">
                                    {request.periodKey} · ETB {Number(request.amount).toLocaleString("en-ET")} · due {dateLabel(request.dueDate)}
                                  </p>
                                  <p className="small fw-semibold text-warning-emphasis mb-3">
                                    Demo request only — no funds are collected.
                                  </p>
                                  <div className="d-flex flex-wrap gap-2">
                                    <button
                                      className="btn btn-success btn-sm"
                                      disabled={busyId === request.id}
                                      onClick={() => update(request.id, `/api/tenants/admin/rent-requests/${request.id}/review`, { decision: "approve" })}
                                    >
                                      Approve demo request
                                    </button>
                                    <button
                                      className="btn btn-outline-danger btn-sm"
                                      disabled={busyId === request.id}
                                      onClick={() => update(request.id, `/api/tenants/admin/rent-requests/${request.id}/review`, { decision: "reject" })}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                </>
                              )}

                              {section.key === "maintenanceRequests" && (
                                <>
                                  <p className="small text-body-secondary mb-2">
                                    <strong className="text-body">{request.title}</strong>
                                    <br />
                                    {request.description}
                                  </p>
                                  <div className="mb-2">
                                    <label className="form-label small mb-1" htmlFor={`maint-note-${request.id}`}>
                                      Response / Technician Note (optional)
                                    </label>
                                    <input
                                      id={`maint-note-${request.id}`}
                                      type="text"
                                      className="form-control form-control-sm"
                                      maxLength={2000}
                                      placeholder="Add technician schedule or resolution note..."
                                      value={appointmentEdits[`maint-${request.id}`]?.reviewNote || ""}
                                      onChange={(e) => setAppointmentField(`maint-${request.id}`, "reviewNote", e.target.value)}
                                    />
                                  </div>
                                  <div className="d-flex flex-wrap gap-2">
                                    <button
                                      className="btn btn-outline-success btn-sm"
                                      disabled={busyId === request.id}
                                      onClick={() => update(request.id, `/api/tenants/admin/maintenance-requests/${request.id}`, {
                                        status: "in_progress",
                                        ...(appointmentEdits[`maint-${request.id}`]?.reviewNote
                                          ? { reviewNote: appointmentEdits[`maint-${request.id}`].reviewNote }
                                          : {}),
                                      })}
                                    >
                                      Mark in progress
                                    </button>
                                    <button
                                      className="btn btn-success btn-sm"
                                      disabled={busyId === request.id}
                                      onClick={() => update(request.id, `/api/tenants/admin/maintenance-requests/${request.id}`, {
                                        status: "resolved",
                                        ...(appointmentEdits[`maint-${request.id}`]?.reviewNote
                                          ? { reviewNote: appointmentEdits[`maint-${request.id}`].reviewNote }
                                          : {}),
                                      })}
                                    >
                                      Resolve
                                    </button>
                                    <button
                                      className="btn btn-outline-danger btn-sm"
                                      disabled={busyId === request.id}
                                      onClick={() => update(request.id, `/api/tenants/admin/maintenance-requests/${request.id}`, {
                                        status: "rejected",
                                        ...(appointmentEdits[`maint-${request.id}`]?.reviewNote
                                          ? { reviewNote: appointmentEdits[`maint-${request.id}`].reviewNote }
                                          : {}),
                                      })}
                                    >
                                      Reject
                                    </button>
                                  </div>
                                </>
                              )}

                              {section.key === "appointments" && (
                                <>
                                  <p className="small text-body-secondary mb-2">
                                    {request.purpose}
                                    <br />
                                    Requested: <strong className="text-body">{dateLabel(request.scheduledAt)}</strong>
                                  </p>
                                  <div className="row g-2 mb-3">
                                    <div className="col-12 col-sm-6">
                                      <label className="form-label small mb-1" htmlFor={`appt-date-${request.id}`}>
                                        Reschedule (optional)
                                      </label>
                                      <input
                                        id={`appt-date-${request.id}`}
                                        type="datetime-local"
                                        className="form-control form-control-sm"
                                        min={new Date().toISOString().slice(0, 16)}
                                        value={appointmentEdits[request.id]?.scheduledAt || ""}
                                        onChange={(e) => setAppointmentField(request.id, "scheduledAt", e.target.value)}
                                      />
                                    </div>
                                    <div className="col-12 col-sm-6">
                                      <label className="form-label small mb-1" htmlFor={`appt-note-${request.id}`}>
                                        Review note (optional)
                                      </label>
                                      <input
                                        id={`appt-note-${request.id}`}
                                        type="text"
                                        className="form-control form-control-sm"
                                        maxLength={2000}
                                        placeholder="Optional note..."
                                        value={appointmentEdits[request.id]?.reviewNote || ""}
                                        onChange={(e) => setAppointmentField(request.id, "reviewNote", e.target.value)}
                                      />
                                    </div>
                                  </div>
                                  <div className="d-flex flex-wrap gap-2">
                                    {request.status === "pending" ? (
                                      <>
                                        <button
                                          className="btn btn-success btn-sm"
                                          disabled={busyId === request.id}
                                          onClick={() => update(request.id, `/api/tenants/admin/appointments/${request.id}`, {
                                            status: "confirmed",
                                            ...(appointmentEdits[request.id]?.scheduledAt
                                              ? { scheduledAt: new Date(appointmentEdits[request.id].scheduledAt).toISOString() }
                                              : {}),
                                            ...(appointmentEdits[request.id]?.reviewNote
                                              ? { reviewNote: appointmentEdits[request.id].reviewNote }
                                              : {}),
                                          })}
                                        >
                                          {appointmentEdits[request.id]?.scheduledAt ? "Reschedule & Confirm" : "Confirm"}
                                        </button>
                                        <button
                                          className="btn btn-outline-danger btn-sm"
                                          disabled={busyId === request.id}
                                          onClick={() => update(request.id, `/api/tenants/admin/appointments/${request.id}`, {
                                            status: "rejected",
                                            ...(appointmentEdits[request.id]?.reviewNote
                                              ? { reviewNote: appointmentEdits[request.id].reviewNote }
                                              : {}),
                                          })}
                                        >
                                          Reject
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        {appointmentEdits[request.id]?.scheduledAt && (
                                          <button
                                            className="btn btn-outline-success btn-sm"
                                            disabled={busyId === request.id}
                                            onClick={() => update(request.id, `/api/tenants/admin/appointments/${request.id}`, {
                                              status: "confirmed",
                                              scheduledAt: new Date(appointmentEdits[request.id].scheduledAt).toISOString(),
                                              ...(appointmentEdits[request.id]?.reviewNote
                                                ? { reviewNote: appointmentEdits[request.id].reviewNote }
                                                : {}),
                                            })}
                                          >
                                            Reschedule
                                          </button>
                                        )}
                                        <button
                                          className="btn btn-success btn-sm"
                                          disabled={busyId === request.id}
                                          onClick={() => update(request.id, `/api/tenants/admin/appointments/${request.id}`, {
                                            status: "completed",
                                            ...(appointmentEdits[request.id]?.reviewNote
                                              ? { reviewNote: appointmentEdits[request.id].reviewNote }
                                              : {}),
                                          })}
                                        >
                                          Mark completed
                                        </button>
                                        <button
                                          className="btn btn-outline-danger btn-sm"
                                          disabled={busyId === request.id}
                                          onClick={() => update(request.id, `/api/tenants/admin/appointments/${request.id}`, {
                                            status: "canceled",
                                            ...(appointmentEdits[request.id]?.reviewNote
                                              ? { reviewNote: appointmentEdits[request.id].reviewNote }
                                              : {}),
                                          })}
                                        >
                                          Cancel
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </>
                              )}
                            </div>
                          </article>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
