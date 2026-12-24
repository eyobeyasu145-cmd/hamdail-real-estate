import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { HiCheckCircle, HiCreditCard, HiClipboardDocumentCheck } from "react-icons/hi2";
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
  const [config, setConfig] = useState({ chapaEnabled: false, vatRatePercent: 15 });
  const [method, setMethod] = useState("demo_manual");
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [paymentError, setPaymentError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadCheckout() {
      setLoading(true);
      setLoadError("");
      try {
        const [propertyRes, configRes] = await Promise.all([
          fetch(`${API_URL}/api/properties/${encodeURIComponent(id)}`, {
            signal: controller.signal,
          }),
          fetch(`${API_URL}/api/payments/config`, { signal: controller.signal }),
        ]);

        const propertyResult = await propertyRes.json();
        if (!propertyRes.ok) {
          throw new Error(propertyResult.message || "Unable to load this listing.");
        }
        setProperty(propertyResult.property || null);

        if (configRes.ok) {
          const configResult = await configRes.json();
          const chapaEnabled = Boolean(configResult.chapaEnabled);
          setConfig({
            chapaEnabled,
            vatRatePercent: Number(configResult.vatRatePercent) || 15,
          });
          setMethod(chapaEnabled ? "chapa" : "demo_manual");
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setLoadError(err.message || "Unable to load this listing.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadCheckout();
    return () => controller.abort();
  }, [id]);

  const vatRate = config.vatRatePercent;
  const subtotalCents = Math.round(Number(property?.price || 0) * 100);
  const vatCents = Math.round((subtotalCents * vatRate) / 100);
  const total = (subtotalCents + vatCents) / 100;

  const startPayment = async () => {
    setPaying(true);
    setPaymentError("");
    try {
      if (method === "chapa") {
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
          throw new Error(result.message || "Unable to start Chapa checkout.");
        }
        if (typeof result.checkoutUrl !== "string") {
          throw new Error("Chapa did not return a checkout link.");
        }
        window.location.assign(result.checkoutUrl);
        return;
      }

      const response = await fetch(`${API_URL}/api/payments/request`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ propertyId: id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to submit request.");
      if (typeof result.payment?.txRef !== "string") {
        throw new Error("The approval request did not return a reference.");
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
  const isChapa = method === "chapa";

  return (
    <div className="container py-4 py-md-5" style={{ maxWidth: 1080 }}>
      <div className="row g-4 align-items-start">
        <div className="col-12 col-lg-8">
          <section className="card border shadow-sm rounded-4">
            <div className="card-body p-4 p-md-5 d-flex flex-column gap-4">
              <header className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                <div>
                  <span className="text-uppercase small fw-bold text-success">Checkout</span>
                  <h1 className="h3 fw-bold mt-1 mb-1">Choose payment method</h1>
                  <p className="text-body-secondary mb-0">
                    Complete your payment securely with Chapa or submit an offline approval request.
                  </p>
                </div>
                <span className="badge rounded-pill bg-success-subtle text-success-emphasis d-inline-flex align-items-center gap-1 px-3 py-2">
                  <HiCheckCircle /> Server-verified
                </span>
              </header>

              <div className="row g-3" role="radiogroup" aria-label="Payment method">
                <div className="col-12 col-md-6">
                  <button
                    type="button"
                    disabled={!config.chapaEnabled || paying}
                    aria-pressed={isChapa}
                    onClick={() => setMethod("chapa")}
                    className={`card w-100 h-100 text-start p-3 rounded-4 border-2 ${
                      isChapa
                        ? "border-success bg-success-subtle bg-opacity-25"
                        : "border bg-body"
                    }`}
                  >
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <HiCreditCard size={24} className="text-success" />
                      {config.chapaEnabled ? (
                        <span className="badge rounded-pill bg-success-subtle text-success-emphasis">
                          Recommended
                        </span>
                      ) : (
                        <span className="badge rounded-pill bg-secondary-subtle text-secondary-emphasis">
                          Not configured
                        </span>
                      )}
                    </div>
                    <strong className="d-block mb-1">Pay online with Chapa</strong>
                    <span className="small text-body-secondary">
                      CBE, Telebirr, Awash, Abyssinia &amp; cards via Chapa hosted checkout.
                    </span>
                  </button>
                </div>

                <div className="col-12 col-md-6">
                  <button
                    type="button"
                    disabled={paying}
                    aria-pressed={!isChapa}
                    onClick={() => setMethod("demo_manual")}
                    className={`card w-100 h-100 text-start p-3 rounded-4 border-2 ${
                      !isChapa
                        ? "border-success bg-success-subtle bg-opacity-25"
                        : "border bg-body"
                    }`}
                  >
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <HiClipboardDocumentCheck size={24} className="text-success" />
                      <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis">
                        Offline / Demo
                      </span>
                    </div>
                    <strong className="d-block mb-1">Admin approval request</strong>
                    <span className="small text-body-secondary">
                      Hold this listing and request admin review. No online charge is made.
                    </span>
                  </button>
                </div>
              </div>

              {isChapa ? (
                <div className="alert alert-success mb-0" role="note">
                  <strong className="d-block mb-1">Chapa hosted checkout</strong>
                  <span className="small">
                    You will be redirected to Chapa&apos;s secure HTTPS page to complete payment in ETB. Once verified by our backend, the listing is automatically updated.
                  </span>
                </div>
              ) : (
                <div className="alert alert-info mb-0" role="note">
                  <strong className="d-block mb-1">Offline / demo process — no money charged online</strong>
                  <span className="small">
                    Submitting sends a request to the admin for review. The listing will be held while it is reviewed. Use this option for office settlement or academic demonstrations.
                  </span>
                </div>
              )}

              {paymentError && (
                <div className="alert alert-danger d-flex flex-column gap-2 mb-0" role="alert">
                  <span>{paymentError}</span>
                  {isChapa && (
                    <div>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => {
                          setMethod("demo_manual");
                          setPaymentError("");
                        }}
                      >
                        Switch to Offline / Admin Approval Request
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="d-grid gap-2">
                <button
                  type="button"
                  className="btn btn-success btn-lg fw-semibold"
                  onClick={startPayment}
                  disabled={paying}
                >
                  {paying
                    ? isChapa
                      ? "Redirecting to Chapa..."
                      : "Sending request..."
                    : isChapa
                      ? `Pay ${formatPrice(total)} with Chapa →`
                      : "Send request to admin →"}
                </button>
                <Link className="btn btn-link text-success text-decoration-none fw-semibold" to={propertyLink}>
                  ← Back to property details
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
                <span>VAT ({vatRate}%)</span>
                <strong className="text-body">{formatPrice(vatCents / 100)}</strong>
              </div>
              <hr className="my-1" />
              <div className="d-flex justify-content-between align-items-baseline fw-bold">
                <span>Total</span>
                <span className="h5 fw-bold text-success mb-0">{formatPrice(total)}</span>
              </div>
              <div className="rounded-3 bg-body-tertiary border p-3 small text-body-secondary">
                {isChapa ? "Chapa payment" : "Approval request"} for{" "}
                <strong className="text-body">{property.title}</strong>. Amount shown includes {vatRate}% VAT.
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
