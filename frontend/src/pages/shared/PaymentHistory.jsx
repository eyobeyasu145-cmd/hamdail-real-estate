import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";

const formatPrice = (amount) =>
  `ETB ${Number(amount || 0).toLocaleString("en-ET", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function PaymentHistory() {
  const { token, user } = useAuth();
  const { language } = useLanguage();
  const am = language === "am";

  const copy = am
    ? {
        title: "የክፍያ ታሪክ",
        buyerSubtitle: "የቻፓ ኦንላይን ክፍያዎችዎን እና የኦፍላይን/ዴሞ ጥያቄዎችዎን ይከታተሉ።",
        ownerSubtitle: "ለንብረቶችዎ የተደረጉ ክፍያዎችን እና ጥያቄዎችን ይገምግሙ።",
        printReceipts: "ደረሰኞችን አትም / PDF አስቀምጥ",
        loading: "ታሪክ በመጫን ላይ…",
        empty: "እስካሁን ምንም የክፍያ ጥያቄዎች የሉም።",
        browse: "ንብረቶችን ይመልከቱ",
        client: "ደንበኛ",
        ref: "ማጣቀሻ",
        subtotal: "ንዑስ ድምር",
        vat: "ተጨማሪ እሴት ታክስ (15%)",
        offline: "ኦፍላይን / ዴሞ",
        offlineNote: "ኦፍላይን / ዴሞ · ምንም ኦንላይን ክፍያ የለም",
        statuses: {
          awaiting_approval: "የአስተዳዳሪ ማጽደቅ ይጠባበቃል",
          approved: "ጸድቋል (ዴሞ ብቻ)",
          rejected: "ውድቅ ተደርጓል",
          failed: "ማሳወቂያ አልተሳካም",
          succeeded: "በቻፓ ተከፍሏል",
          pending: "ክፍያ በመጠባበቅ ላይ",
        },
      }
    : {
        title: "Payment history",
        buyerSubtitle: "Track your Chapa online payments and offline/demo approval requests.",
        ownerSubtitle: "Review payments and requests made for your properties.",
        printReceipts: "Print / Save PDF Receipts",
        loading: "Loading history...",
        empty: "No payment requests yet.",
        browse: "Browse properties",
        client: "Client",
        ref: "Ref",
        subtotal: "Subtotal",
        vat: "VAT (15%)",
        offline: "Offline / Demo",
        offlineNote: "Offline / demo · no online charge",
        statuses: {
          awaiting_approval: "Awaiting admin approval",
          approved: "Approved (demo only)",
          rejected: "Rejected",
          failed: "Notification failed",
          succeeded: "Paid through Chapa",
          pending: "Payment pending",
        },
      };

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
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-1">{copy.title}</h1>
            <p className="text-body-secondary mb-0">
              {isBuyer ? copy.buyerSubtitle : copy.ownerSubtitle}
            </p>
          </div>
          {payments.length > 0 && (
            <button
              type="button"
              className="btn btn-outline-success btn-sm d-print-none"
              onClick={() => window.print()}
            >
              {copy.printReceipts}
            </button>
          )}
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {loading ? (
          <div className="d-flex align-items-center gap-2 text-body-secondary" role="status">
            <span className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
            {copy.loading}
          </div>
        ) : payments.length === 0 ? (
          <div className="card border shadow-sm rounded-4">
            <div className="card-body p-4 text-body-secondary">
              {copy.empty}
              {isBuyer && (
                <Link className="ms-2 fw-semibold text-success" to="/properties">
                  {copy.browse}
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
                        {!isBuyer && payment.buyerName ? ` · ${copy.client}: ${payment.buyerName}` : ""}
                      </p>
                      <div className="small text-body-secondary">
                        {new Date(payment.createdAt).toLocaleString()} · {copy.ref} {payment.txRef}
                      </div>
                      {payment.subtotal != null && payment.vatAmount != null && (
                        <div className="small text-body-secondary mt-1">
                          {copy.subtotal}: {formatPrice(payment.subtotal)} · {copy.vat}: {formatPrice(payment.vatAmount)}
                        </div>
                      )}
                    </div>
                    <div className="text-sm-end">
                      <div className="h5 fw-bold text-success mb-1">{formatPrice(payment.amount)}</div>
                      <div className="d-flex flex-wrap justify-content-sm-end gap-1">
                        <span className="badge rounded-pill bg-body-secondary text-body border">
                          {payment.paymentMethod === "chapa" ? "Chapa" : copy.offline}
                        </span>
                        <span
                          className={`badge rounded-pill ${
                            payment.status === "approved" || payment.status === "succeeded"
                              ? "bg-success-subtle text-success-emphasis"
                              : payment.status === "rejected" || payment.status === "failed"
                                ? "bg-secondary-subtle text-secondary-emphasis"
                                : "bg-warning-subtle text-warning-emphasis"
                          }`}
                        >
                          {copy.statuses[payment.status] || payment.status}
                        </span>
                      </div>
                      {payment.paymentMethod === "demo_manual" && (
                        <div className="small text-body-secondary mt-2">{copy.offlineNote}</div>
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
