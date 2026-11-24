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

  const verifyPayment = useCallback(async () => {
    if (!txRef) {
      setError("The payment reference is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/payments/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ tx_ref: txRef }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Unable to verify this payment.");
      }
      setPayment(result.payment);
    } catch (verificationError) {
      setError(
        verificationError.message || "Unable to connect to the payment service.",
      );
    } finally {
      setLoading(false);
    }
  }, [token, txRef]);

  useEffect(() => {
    verifyPayment();
  }, [verifyPayment]);

  const propertyLink = payment?.propertyId
    ? `/property/${encodeURIComponent(payment.propertyId)}`
    : "/properties";

  return (
    <div className="container py-5">
      <div className="card border-0 shadow-sm mx-auto" style={{ maxWidth: 560 }}>
        <div className="card-body p-4 text-center">
          {loading ? (
            <>
              <div className="spinner-border text-success mb-3" role="status" />
              <h1 className="h4">Verifying your payment</h1>
              <p className="text-secondary mb-0">
                Please wait while we confirm the transaction with Chapa.
              </p>
            </>
          ) : error ? (
            <>
              <h1 className="h4 text-danger">Payment verification unavailable</h1>
              <p className="text-secondary">{error}</p>
              <button
                type="button"
                className="btn btn-success"
                onClick={verifyPayment}
              >
                Try again
              </button>
            </>
          ) : payment?.status === "succeeded" ? (
            <>
              <h1 className="h4 text-success">Payment confirmed</h1>
              <p className="text-secondary">
                Your payment of {formatPrice(payment.amount)} for{" "}
                {payment.propertyTitle} was verified.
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
                  <span>Total paid</span>
                  <span>{formatPrice(payment.amount)}</span>
                </div>
              </div>
              <Link className="btn btn-success" to={propertyLink}>
                Back to property
              </Link>
            </>
          ) : payment?.status === "failed" ? (
            <>
              <h1 className="h4 text-danger">Payment not completed</h1>
              <p className="text-secondary">
                Chapa did not confirm this payment. You can return to the listing
                and try again.
              </p>
              <Link className="btn btn-success" to={propertyLink}>
                Back to property
              </Link>
            </>
          ) : (
            <>
              <h1 className="h4">Payment is still pending</h1>
              <p className="text-secondary">
                Chapa has not confirmed this payment yet. Check again in a moment.
              </p>
              <button
                type="button"
                className="btn btn-success"
                onClick={verifyPayment}
              >
                Check payment status
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentReturn;
