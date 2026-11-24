import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";
import "./PaymentCheckout.css";

const formatPrice = (amount) =>
  `ETB ${Number(amount || 0).toLocaleString("en-ET", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const paymentMethods = [
  { id: "cbe", name: "CBE", description: "Commercial Bank", className: "cbe" },
  { id: "telebirr", name: "telebirr", description: "Telebirr", className: "telebirr" },
  { id: "boa", name: "BoA", description: "Bank of Abyssinia", className: "boa" },
  { id: "chapa", name: "Chapa", description: "Chapa", className: "chapa" },
];

export default function PaymentCheckout() {
  const { id } = useParams();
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
      const response = await fetch(`${API_URL}/api/payments/initialize`, {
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
      if (typeof result.checkoutUrl !== "string") {
        throw new Error("Chapa did not provide a checkout link.");
      }
      window.location.assign(result.checkoutUrl);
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
              <div className="payment-checkout-step">Step 2 of 2</div>
              <h1>Payment method</h1>
              <p>Choose how you&apos;d like to pay in Ethiopian birr.</p>
            </div>
            <span className="payment-checkout-secure">
              <span aria-hidden="true">✓</span> Encrypted &amp; secure
            </span>
          </header>

          <div className="payment-method-grid" aria-label="Payment methods">
            {paymentMethods.map((method) => {
              const isAvailable = method.id === "chapa";
              return (
                <button
                  type="button"
                  className={`payment-method-card payment-method-${method.className}${isAvailable ? " is-selected" : ""}`}
                  aria-pressed={isAvailable}
                  aria-disabled={!isAvailable}
                  disabled={!isAvailable}
                  title={isAvailable ? "Available" : "Coming soon"}
                  key={method.id}
                >
                  {isAvailable && (
                    <span className="payment-method-check" aria-hidden="true">
                      ✓
                    </span>
                  )}
                  <span className="payment-method-logo">{method.name}</span>
                  <span className="payment-method-description">
                    {method.description}
                    {!isAvailable && (
                      <span className="payment-method-coming">Coming soon</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="payment-provider-note">
            <strong>Pay securely with Chapa</strong>
            <p>
              You&apos;ll continue to Chapa&apos;s secure checkout to choose an
              available payment option and complete your payment.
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
              {paying ? "Connecting to Chapa..." : `Pay ${formatPrice(total)}`}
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
            Paying for <strong>{property.title}</strong> with Chapa. Your total
            includes 15% VAT.
          </div>
        </aside>
      </div>
    </main>
  );
}
