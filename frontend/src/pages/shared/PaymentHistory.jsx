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
    <main className="container-fluid min-vh-100 bg-light py-4">
      <div className="container">
        <div className="mb-4">
          <h1 className="h3 fw-bold mb-1">Payment request history</h1>
          <p className="text-secondary mb-0">
            {isBuyer
              ? "Track your demo property requests. They do not collect real money."
              : "Review requests made for your properties and see their outcomes."}
          </p>
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {loading ? (
          <div className="text-secondary" role="status">Loading history...</div>
        ) : payments.length === 0 ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4 text-secondary">
              No payment requests yet.
              {isBuyer && <Link className="ms-2" to="/properties">Browse properties</Link>}
            </div>
          </div>
        ) : (
          <div className="row g-3">
            {payments.map((payment) => (
              <div className="col-12" key={payment.id}>
                <article className="card border-0 shadow-sm">
                  <div className="card-body d-flex flex-wrap justify-content-between align-items-start gap-3">
                    <div>
                      <h2 className="h5 fw-semibold mb-1">{payment.propertyTitle}</h2>
                      <p className="text-secondary mb-2">
                        {payment.property?.area ? `${payment.property.area}, ` : ""}
                        {payment.property?.city || ""}
                        {!isBuyer && payment.buyerName ? ` · Client: ${payment.buyerName}` : ""}
                      </p>
                      <div className="small text-secondary">
                        {new Date(payment.createdAt).toLocaleString()} · Ref {payment.txRef}
                      </div>
                    </div>
                    <div className="text-end">
                      <div className="fw-bold">{formatPrice(payment.amount)}</div>
                      <span className={`badge mt-2 ${payment.status === "approved" || payment.status === "succeeded" ? "text-bg-success" : payment.status === "rejected" || payment.status === "failed" ? "text-bg-secondary" : "text-bg-warning"}`}>
                        {statusLabel(payment.status)}
                      </span>
                      {payment.paymentMethod === "demo_manual" && (
                        <div className="small text-secondary mt-2">Demo only · no money charged</div>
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
