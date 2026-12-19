import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";
import "./PaymentCheckout.css";

const formatPrice = (amount) =>
  `ETB ${Number(amount || 0).toLocaleString("en-ET", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function PaymentCheckout() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [paymentError, setPaymentError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProperty() {
      setLoading(true);
      setLoadError("");
      try {
        const response = await fetch(
          `${API_URL}/api/properties/${encodeURIComponent(id)}`,
          { signal: controller.signal },
        );
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.message || "Unable to load this listing.");
        }
        setProperty(result.property || null);
      } catch (loadError) {
        if (loadError.name !== "AbortError") {
          setLoadError(loadError.message || "Unable to load this listing.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadProperty();
    return () => controller.abort();
  }, [id]);

  const subtotalCents = Math.round(Number(property?.price || 0) * 100);
  const vatCents = Math.round((subtotalCents * 15) / 100);
  const total = (subtotalCents + vatCents) / 100;

  const startPayment = async () => {
    setPaying(true);
    setPaymentError("");
    try {
      const response = await fetch(`${API_URL}/api/payments/request`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ propertyId: id }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Unable to start payment.");
      }
      if (typeof result.payment?.txRef !== "string") {
        throw new Error("The demo request did not return a reference.");
      }
      navigate(`/payment/return?tx_ref=${encodeURIComponent(result.payment.txRef)}`);
    } catch (paymentError) {
      setPaymentError(
        paymentError.message || "Unable to connect to the payment service.",
      );
      setPaying(false);
    }
  };

  if (loading) {
    return <div className="payment-checkout-loading">Loading checkout...</div>;
  }

  if (!property || loadError) {
    return (
      <main className="payment-checkout-page">
        <section className="payment-checkout-card payment-checkout-error">
          <h1>Checkout unavailable</h1>
          <p>{loadError || "This listing could not be found."}</p>
          <Link to={`/property/${encodeURIComponent(id)}`}>Back to listing</Link>
        </section>
      </main>
    );
  }

  const propertyLink = `/property/${encodeURIComponent(id)}`;

  return (
    <main className="payment-checkout-page">
      <div className="payment-checkout-layout">
        <section className="payment-checkout-card payment-checkout-main">
          <header className="payment-checkout-header">
            <div>
              <div className="payment-checkout-step">Demo process</div>
              <h1>Request admin approval</h1>
              <p>Submit a demo request for this property.</p>
            </div>
            <span className="payment-checkout-secure">
              <span aria-hidden="true">✓</span> No money charged
            </span>
          </header>

          <div className="payment-provider-note" role="note">
            <strong>Demo only — this does not collect money</strong>
            <p>
              Submitting sends a request to the admin for review. The listing
              will be held while it is reviewed. This is not a real payment.
            </p>
          </div>

          <div className="payment-checkout-actions">
            {paymentError && (
              <div className="payment-checkout-alert" role="alert">
                {paymentError}
              </div>
            )}
            <button
              type="button"
              className="payment-submit-button"
              onClick={startPayment}
              disabled={paying}
            >
              {paying ? "Sending request..." : "Send request to admin"}
              <span aria-hidden="true">→</span>
            </button>
            <Link className="payment-back-link" to={propertyLink}>
              ← Back to order details
            </Link>
          </div>
        </section>

        <aside className="payment-checkout-card payment-order-summary">
          <h2>Order summary</h2>
          <p>
            <span>Subtotal</span>
            <strong>{formatPrice(subtotalCents / 100)}</strong>
          </p>
          <p>
            <span>VAT (15%)</span>
            <strong>{formatPrice(vatCents / 100)}</strong>
          </p>
          <div className="payment-summary-divider" />
          <p className="payment-summary-total">
            <span>Total</span>
            <strong>{formatPrice(total)}</strong>
          </p>
          <div className="payment-summary-note">
            Demo request for <strong>{property.title}</strong>. Amount shown
            includes 15% VAT; no money will be charged.
          </div>
        </aside>
      </div>
    </main>
  );
}
