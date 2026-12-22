import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";

const formatPrice = (amount) =>
  `ETB ${Number(amount || 0).toLocaleString("en-ET", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const statusLabel = (status) =>
  ({
    awaiting_approval: "Awaiting admin approval",
    approved: "Approved (demo only)",
    rejected: "Rejected",
    failed: "Notification failed",
    succeeded: "Paid through Chapa",
    pending: "Payment pending",
  })[status] || status;

export default function PaymentHistory() {
  const { token, user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadHistory() {
      try {
        const response = await fetch(`${API_URL}/api/payments/history`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Unable to load payment history.");
        setPayments(result.payments || []);
      } catch (loadError) {
        if (loadError.name !== "AbortError") {
          setError(loadError.message || "Unable to load payment history.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadHistory();
    return () => controller.abort();
  }, [token]);

  const isBuyer = user?.role === "buyer";

  return (
    <div className="container-fluid py-4 px-3 px-lg-4">
      <div className="mx-auto" style={{ maxWidth: 1120 }}>
        <div className="mb-4">
          <h1 className="h3 fw-bold mb-1">Payment request history</h1>
          <p className="text-body-secondary mb-0">
            {isBuyer
              ? "Track your demo property requests. They do not collect real money."
              : "Review requests made for your properties and see their outcomes."}
          </p>
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {loading ? (
          <div className="d-flex align-items-center gap-2 text-body-secondary" role="status">
            <span className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
            Loading history...
          </div>
        ) : payments.length === 0 ? (
          <div className="card border shadow-sm rounded-4">
            <div className="card-body p-4 text-body-secondary">
              No payment requests yet.
              {isBuyer && (
                <Link className="ms-2 fw-semibold text-success" to="/properties">
                  Browse properties
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="row g-3">
            {payments.map((payment) => (
              <div className="col-12" key={payment.id}>
                <article className="card border shadow-sm rounded-4">
                  <div className="card-body p-4 d-flex flex-wrap justify-content-between align-items-start gap-3">
                    <div>
                      <h2 className="h5 fw-bold mb-1">{payment.propertyTitle}</h2>
                      <p className="text-body-secondary mb-2 small">
                        {payment.property?.area ? `${payment.property.area}, ` : ""}
                        {payment.property?.city || ""}
                        {!isBuyer && payment.buyerName ? ` · Client: ${payment.buyerName}` : ""}
                      </p>
                      <div className="small text-body-secondary">
                        {new Date(payment.createdAt).toLocaleString()} · Ref {payment.txRef}
                      </div>
                    </div>
                    <div className="text-sm-end">
                      <div className="h5 fw-bold text-success mb-1">{formatPrice(payment.amount)}</div>
                      <span
                        className={`badge rounded-pill ${
                          payment.status === "approved" || payment.status === "succeeded"
                            ? "bg-success-subtle text-success-emphasis"
                            : payment.status === "rejected" || payment.status === "failed"
                              ? "bg-secondary-subtle text-secondary-emphasis"
                              : "bg-warning-subtle text-warning-emphasis"
                        }`}
                      >
                        {statusLabel(payment.status)}
                      </span>
                      {payment.paymentMethod === "demo_manual" && (
                        <div className="small text-body-secondary mt-2">Demo only · no money charged</div>
                      )}
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
