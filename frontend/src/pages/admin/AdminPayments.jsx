import { useCallback, useEffect, useState } from "react";
import { API_URL } from "../../api";

const formatPrice = (amount) =>
  `ETB ${Number(amount || 0).toLocaleString("en-ET", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [filter, setFilter] = useState("awaiting_approval");
  const [loading, setLoading] = useState(true);
  const [busyRef, setBusyRef] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_URL}/api/payments/admin/requests?status=${encodeURIComponent(filter)}`,
        { headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) } },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load payment requests.");
      setPayments(result.payments || []);
    } catch (loadError) {
      setError(loadError.message || "Unable to load payment requests.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const review = async (payment, decision) => {
    const action = decision === "approve" ? "approve" : "reject";
    if (!window.confirm(
      `${action === "approve" ? "Approve" : "Reject"} this demo request for "${payment.propertyTitle}"? No real payment was made.`,
    )) return;

    setBusyRef(payment.txRef);
    setError("");
    setNotice("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_URL}/api/payments/admin/${encodeURIComponent(payment.txRef)}/review`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ decision }),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to review this request.");
      setNotice(
        decision === "approve"
          ? "Demo request approved. The property is now marked sold or rented; no money was collected."
          : "Demo request rejected. The property is available again.",
      );
      await loadPayments();
    } catch (reviewError) {
      setError(reviewError.message || "Unable to review this request.");
    } finally {
      setBusyRef("");
    }
  };

  return (
    <main className="container-fluid min-vh-100 bg-light py-4">
      <div className="container">
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-1">Demo payment requests</h1>
            <p className="text-secondary mb-0">
              Approvals only change the listing status. No funds are collected or verified.
            </p>
          </div>
          <select
            className="form-select"
            aria-label="Filter payment requests"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            style={{ maxWidth: 240 }}
          >
            <option value="awaiting_approval">Awaiting approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All requests</option>
          </select>
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {notice && <div className="alert alert-success" role="status">{notice}</div>}
        {loading ? (
          <div className="text-secondary" role="status">Loading requests...</div>
        ) : payments.length === 0 ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4 text-secondary">No requests in this view.</div>
          </div>
        ) : (
          <div className="row g-3">
            {payments.map((payment) => (
              <div className="col-12" key={payment.id}>
                <article className="card border-0 shadow-sm">
                  <div className="card-body d-flex flex-wrap justify-content-between gap-3">
                    <div>
                      <h2 className="h5 fw-semibold mb-1">{payment.propertyTitle}</h2>
                      <p className="text-secondary mb-2">
                        {payment.property?.area ? `${payment.property.area}, ` : ""}
                        {payment.property?.city || ""} · {payment.intent === "rent" ? "Rental" : "Sale"}
                      </p>
                      <div>Client: <strong>{payment.buyer?.name || "Unknown"}</strong> ({payment.buyer?.email || "No email"})</div>
                      <div className="small text-secondary mt-1">
                        {new Date(payment.createdAt).toLocaleString()} · Ref {payment.txRef}
                      </div>
                      <span className={`badge mt-2 ${payment.status === "approved" ? "text-bg-success" : payment.status === "rejected" ? "text-bg-secondary" : "text-bg-warning"}`}>
                        {payment.status.replaceAll("_", " ")}
                      </span>
                    </div>
                    <div className="text-end">
                      <div className="h5 fw-bold">{formatPrice(payment.amount)}</div>
                      <div className="small text-secondary mb-3">Demo amount · not paid</div>
                      {payment.status === "awaiting_approval" && (
                        <div className="d-flex gap-2">
                          <button
                            type="button"
                            className="btn btn-success"
                            disabled={Boolean(busyRef)}
                            onClick={() => review(payment, "approve")}
                          >
                            {busyRef === payment.txRef ? "Saving..." : "Approve"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger"
                            disabled={Boolean(busyRef)}
                            onClick={() => review(payment, "reject")}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
