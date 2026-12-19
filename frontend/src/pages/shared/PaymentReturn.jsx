import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";

const formatPrice = (amount) =>
  `ETB ${Number(amount || 0).toLocaleString("en-ET")}`;

const PaymentReturn = () => {
  const [searchParams] = useSearchParams();
  const { token } = useAuth();
  const txRef = searchParams.get("tx_ref");
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPayment = useCallback(async () => {
    if (!txRef) {
      setError("The payment reference is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const isChapaTransaction = txRef.startsWith("property-");
      const response = await fetch(
        isChapaTransaction
          ? `${API_URL}/api/payments/verify`
          : `${API_URL}/api/payments/${encodeURIComponent(txRef)}`,
        {
          method: isChapaTransaction ? "POST" : "GET",
          headers: {
            ...(isChapaTransaction ? { "Content-Type": "application/json" } : {}),
            Authorization: `Bearer ${token}`,
          },
          ...(isChapaTransaction
            ? { body: JSON.stringify({ tx_ref: txRef }) }
            : {}),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Unable to load this request.");
      }
      setPayment(result.payment);
    } catch (verificationError) {
      setError(
        verificationError.message || "Unable to load this request.",
      );
    } finally {
      setLoading(false);
    }
  }, [token, txRef]);

  useEffect(() => {
    loadPayment();
  }, [loadPayment]);

  return (
    <div className="container py-5">
      <div className="card border-0 shadow-sm mx-auto" style={{ maxWidth: 560 }}>
        <div className="card-body p-4 text-center">
          {loading ? (
            <>
              <div className="spinner-border text-success mb-3" role="status" />
              <h1 className="h4">Loading your request</h1>
              <p className="text-secondary mb-0">
                Please wait while we load your demo request status.
              </p>
            </>
          ) : error ? (
            <>
              <h1 className="h4 text-danger">Request status unavailable</h1>
              <p className="text-secondary">{error}</p>
              <button
                type="button"
                className="btn btn-success"
                onClick={loadPayment}
              >
                Try again
              </button>
            </>
          ) : payment?.status === "succeeded" ? (
            <>
              <h1 className="h4 text-success">Payment confirmed</h1>
              <p className="text-secondary">
                Your payment of {formatPrice(payment.amount)} for{" "}
                {payment.propertyTitle} was verified by Chapa.
              </p>
              <Link className="btn btn-success" to="/payment-history">
                View payment history
              </Link>
            </>
          ) : payment?.status === "awaiting_approval" ? (
            <>
              <h1 className="h4 text-success">Request sent for review</h1>
              <p className="text-secondary">
                Your demo request for {payment.propertyTitle} is waiting for
                admin approval. No money was charged.
              </p>
              <div className="mx-auto my-3 text-start" style={{ maxWidth: 320 }}>
                <div className="d-flex justify-content-between small text-secondary">
                  <span>Subtotal</span>
                  <span>{formatPrice(payment.subtotal)}</span>
                </div>
                <div className="d-flex justify-content-between small text-secondary mt-2">
                  <span>VAT (15%)</span>
                  <span>{formatPrice(payment.vatAmount)}</span>
                </div>
                <hr />
                <div className="d-flex justify-content-between fw-bold">
                  <span>Amount shown (not paid)</span>
                  <span>{formatPrice(payment.amount)}</span>
                </div>
              </div>
              <Link className="btn btn-success" to="/payment-history">
                View request history
              </Link>
            </>
          ) : payment?.status === "approved" ? (
            <>
              <h1 className="h4 text-success">Demo request approved</h1>
              <p className="text-secondary">
                The admin approved the demo request for {payment.propertyTitle}.
                This does not confirm that any real money was paid.
              </p>
              <Link className="btn btn-success" to="/payment-history">
                View request history
              </Link>
            </>
          ) : payment?.status === "rejected" ||
            (payment?.status === "failed" && payment?.paymentMethod === "demo_manual") ? (
            <>
              <h1 className="h4 text-danger">Request not approved</h1>
              <p className="text-secondary">
                The demo request was not approved. No money was charged. The
                property may be available again.
              </p>
              <Link className="btn btn-success" to="/properties">
                Browse properties
              </Link>
            </>
          ) : payment?.status === "failed" ? (
            <>
              <h1 className="h4 text-danger">Payment not completed</h1>
              <p className="text-secondary">
                Chapa did not confirm this payment. You can return to the
                property and try again.
              </p>
              <Link className="btn btn-success" to="/properties">
                Browse properties
              </Link>
            </>
          ) : payment?.status === "pending" ? (
            <>
              <h1 className="h4">Payment is still pending</h1>
              <p className="text-secondary">
                Chapa has not confirmed this payment yet. Check again in a moment.
              </p>
              <button
                type="button"
                className="btn btn-success"
                onClick={loadPayment}
              >
                Check payment status
              </button>
            </>
          ) : (
            <>
              <h1 className="h4">Request status unavailable</h1>
              <p className="text-secondary">
                This request does not have a recognized status.
              </p>
              <Link className="btn btn-success" to="/payment-history">View request history</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentReturn;
