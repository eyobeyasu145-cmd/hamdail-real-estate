import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { HiOutlineCheck, HiOutlineClipboardDocument, HiOutlineMagnifyingGlass } from "react-icons/hi2";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";

const formatPrice = (amount) =>
  `ETB ${Number(amount || 0).toLocaleString("en-ET", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDateGroup = (value) =>
  new Date(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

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
          approved: "ጸድቋል",
          rejected: "ውድቅ ተደርጓል",
          failed: "ማሳወቂያ አልተሳካም",
          succeeded: "በቻፓ ተከፍሏል",
          pending: "ክፍያ በመጠባበቅ ላይ",
        },
      }
    : {
        title: "Payment history",
        buyerSubtitle: "Track your Chapa online payments and offline payment requests.",
        ownerSubtitle: "Review payments and requests made for your properties.",
        printReceipts: "Print / Save PDF Receipts",
        loading: "Loading history...",
        empty: "No payment requests yet.",
        browse: "Browse properties",
        client: "Client",
        ref: "Ref",
        subtotal: "Subtotal",
        vat: "VAT (15%)",
        offline: "Offline payment",
        offlineNote: "Offline approval request",
        statuses: {
          awaiting_approval: "Awaiting admin approval",
          approved: "Approved",
          rejected: "Rejected",
          failed: "Notification failed",
          succeeded: "Paid through Chapa",
          pending: "Payment pending",
        },
      };

  const [payments, setPayments] = useState([]);
  const [filter, setFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [copiedRef, setCopiedRef] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const copyTxRef = (txRef) => {
    navigator.clipboard?.writeText(txRef).catch(() => {});
    setCopiedRef(txRef);
    window.setTimeout(() => setCopiedRef(""), 1500);
  };

  const counts = useMemo(() => {
    const approved = payments.filter((p) => ["approved", "succeeded"].includes(p.status)).length;
    const pending = payments.filter((p) => ["awaiting_approval", "pending"].includes(p.status)).length;
    const rejected = payments.filter((p) => ["rejected", "failed"].includes(p.status)).length;
    return { all: payments.length, approved, pending, rejected };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return payments.filter((p) => {
      const matchesStatus =
        filter === "all" ||
        (filter === "approved" && ["approved", "succeeded"].includes(p.status)) ||
        (filter === "pending" && ["awaiting_approval", "pending"].includes(p.status)) ||
        (filter === "rejected" && ["rejected", "failed"].includes(p.status));
      const matchesSearch =
        !q ||
        [p.propertyTitle, p.txRef, p.buyerName, p.property?.city, p.property?.area]
          .some((v) => String(v || "").toLowerCase().includes(q));
      return matchesStatus && matchesSearch;
    });
  }, [payments, filter, searchTerm]);

  const groupedPayments = useMemo(() => {
    const groups = new Map();
    filteredPayments.forEach((payment) => {
      const key = formatDateGroup(payment.createdAt);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(payment);
    });
    return Array.from(groups.entries());
  }, [filteredPayments]);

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

        {!loading && payments.length > 0 && (
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4 d-print-none">
            <div className="d-flex flex-wrap gap-2" role="tablist" aria-label="Filter transactions">
              {[
                ["all", am ? "ሁሉም" : "All", counts.all],
                ["approved", am ? "የተፈቀዱ" : "Approved", counts.approved],
                ["pending", am ? "በመጠባበቅ ላይ" : "Pending", counts.pending],
                ["rejected", am ? "ውድቅ" : "Rejected", counts.rejected],
              ].map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={filter === key}
                  className={`pill-filter${filter === key ? " active" : ""}`}
                  onClick={() => setFilter(key)}
                >
                  <span>{label}</span>
                  <span className="pill-filter-count">{count}</span>
                </button>
              ))}
            </div>
            <div className="input-group input-group-sm" style={{ maxWidth: 260 }}>
              <span className="input-group-text bg-body border-end-0">
                <HiOutlineMagnifyingGlass size={14} aria-hidden="true" />
              </span>
              <input
                type="search"
                className="form-control border-start-0"
                placeholder={am ? "ንብረት ወይም ማጣቀሻ ፈልግ…" : "Search property or ref..."}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
          </div>
        )}

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {loading ? (
          <div className="d-flex align-items-center gap-2 text-body-secondary" role="status">
            <span className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
            {copy.loading}
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="card border shadow-sm rounded-4">
            <div className="card-body p-4 text-body-secondary">
              {copy.empty}
              {isBuyer && payments.length === 0 && (
                <Link className="ms-2 fw-semibold text-success" to="/properties">
                  {copy.browse}
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="d-flex flex-column gap-4">
            {groupedPayments.map(([dateHeading, items]) => (
              <section key={dateHeading}>
                <h2 className="h6 text-uppercase text-body-secondary fw-bold mb-2 px-1">
                  {dateHeading}
                </h2>
                <div className="row g-3">
                  {items.map((payment) => (
                    <div className="col-12" key={payment.id}>
                      <article className="card border shadow-sm rounded-4">
                        <div className="card-body p-4 d-flex flex-wrap justify-content-between align-items-start gap-3">
                          <div>
                            <h3 className="h5 fw-bold mb-1">{payment.propertyTitle}</h3>
                            <p className="text-body-secondary mb-2 small">
                              {payment.property?.area ? `${payment.property.area}, ` : ""}
                              {payment.property?.city || ""}
                              {!isBuyer && payment.buyerName ? ` · ${copy.client}: ${payment.buyerName}` : ""}
                            </p>
                            <div className="small text-body-secondary d-flex flex-wrap align-items-center gap-2">
                              <span>{new Date(payment.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                              <span>·</span>
                              <button
                                type="button"
                                className="btn btn-link btn-sm p-0 text-decoration-none text-body-secondary d-inline-flex align-items-center gap-1"
                                onClick={() => copyTxRef(payment.txRef)}
                                title="Copy reference ID"
                              >
                                <span className="font-monospace small">{payment.txRef}</span>
                                {copiedRef === payment.txRef ? (
                                  <HiOutlineCheck className="text-success" size={14} />
                                ) : (
                                  <HiOutlineClipboardDocument size={14} />
                                )}
                              </button>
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
                                {payment.status === "approved" || payment.status === "succeeded" ? "✓ " : payment.status === "rejected" || payment.status === "failed" ? "× " : ""}
                                {copy.statuses[payment.status] || payment.status}
                              </span>
                            </div>
                          </div>
                        </div>
                      </article>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
