import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { HiCheckCircle } from "react-icons/hi2";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";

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
        if (!response.ok) throw new Error(result.message || "Unable to load this listing.");
        setProperty(result.property || null);
      } catch (err) {
        if (err.name !== "AbortError") setLoadError(err.message || "Unable to load this listing.");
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
      if (!response.ok) throw new Error(result.message || "Unable to start payment.");
      if (typeof result.payment?.txRef !== "string") {
        throw new Error("The demo request did not return a reference.");
      }
      navigate(`/payment/return?tx_ref=${encodeURIComponent(result.payment.txRef)}`);
    } catch (err) {
      setPaymentError(err.message || "Unable to connect to the payment service.");
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center text-body-secondary">
        <div className="spinner-border text-success mb-2" role="status" />
        <div>Loading checkout...</div>
      </div>
    );
  }

  if (!property || loadError) {
    return (
      <div className="container py-5">
        <section className="card border shadow-sm rounded-4 mx-auto" style={{ maxWidth: 640 }}>
          <div className="card-body p-4 p-md-5">
            <h1 className="h4 fw-bold">Checkout unavailable</h1>
            <p className="text-body-secondary">{loadError || "This listing could not be found."}</p>
            <Link to={`/property/${encodeURIComponent(id)}`} className="btn btn-outline-success">
              Back to listing
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const propertyLink = `/property/${encodeURIComponent(id)}`;

  return (
    <div className="container py-4 py-md-5" style={{ maxWidth: 1080 }}>
      <div className="row g-4 align-items-start">
        <div className="col-12 col-lg-8">
          <section className="card border shadow-sm rounded-4">
            <div className="card-body p-4 p-md-5 d-flex flex-column gap-4">
              <header className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                <div>
                  <span className="text-uppercase small fw-bold text-success">Demo process</span>
                  <h1 className="h3 fw-bold mt-1 mb-1">Request admin approval</h1>
                  <p className="text-body-secondary mb-0">Submit a demo request for this property.</p>
                </div>
                <span className="badge rounded-pill bg-success-subtle text-success-emphasis d-inline-flex align-items-center gap-1 px-3 py-2">
                  <HiCheckCircle /> No money charged
                </span>
              </header>

              <div className="alert alert-info mb-0" role="note">
                <strong className="d-block mb-1">Demo only — this does not collect money</strong>
                <span className="small">
                  Submitting sends a request to the admin for review. The listing will be held while it is reviewed. This is not a real payment.
                </span>
              </div>

              {paymentError && (
                <div className="alert alert-danger mb-0" role="alert">
                  {paymentError}
                </div>
              )}

              <div className="d-grid gap-2">
                <button
                  type="button"
                  className="btn btn-success btn-lg fw-semibold"
                  onClick={startPayment}
                  disabled={paying}
                >
                  {paying ? "Sending request..." : "Send request to admin →"}
                </button>
                <Link className="btn btn-link text-success text-decoration-none fw-semibold" to={propertyLink}>
                  ← Back to order details
                </Link>
              </div>
            </div>
          </section>
        </div>

        <aside className="col-12 col-lg-4 order-first order-lg-last">
          <div className="card border shadow-sm rounded-4">
            <div className="card-body p-4 d-flex flex-column gap-3">
              <h2 className="h6 fw-bold mb-0">Order summary</h2>
              <div className="d-flex justify-content-between small text-body-secondary">
                <span>Subtotal</span>
                <strong className="text-body">{formatPrice(subtotalCents / 100)}</strong>
              </div>
              <div className="d-flex justify-content-between small text-body-secondary">
                <span>VAT (15%)</span>
                <strong className="text-body">{formatPrice(vatCents / 100)}</strong>
              </div>
              <hr className="my-1" />
              <div className="d-flex justify-content-between align-items-baseline fw-bold">
                <span>Total</span>
                <span className="h5 fw-bold text-success mb-0">{formatPrice(total)}</span>
              </div>
              <div className="rounded-3 bg-body-tertiary border p-3 small text-body-secondary">
                Demo request for <strong className="text-body">{property.title}</strong>. Amount shown includes 15% VAT; no money will be charged.
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
