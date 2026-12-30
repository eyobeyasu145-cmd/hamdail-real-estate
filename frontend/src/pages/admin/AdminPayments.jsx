import { useCallback, useEffect, useMemo, useState } from "react";
import {
  HiOutlineArrowDownTray,
  HiOutlineCheck,
  HiOutlineClipboardDocument,
  HiOutlineMagnifyingGlass,
} from "react-icons/hi2";
import { useLanguage } from "../../context/LanguageContext";
import { API_URL } from "../../api";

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

export default function AdminPayments() {
  const { language } = useLanguage();
  const am = language === "am";
  const [payments, setPayments] = useState([]);
  const [filter, setFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [copiedRef, setCopiedRef] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyRef, setBusyRef] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/payments/admin/requests?status=all`, {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load payment requests.");
      setPayments(result.payments || []);
    } catch (loadError) {
      setError(loadError.message || "Unable to load payment requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const counts = useMemo(
    () => ({
      all: payments.length,
      awaiting_approval: payments.filter((p) => p.status === "awaiting_approval").length,
      approved: payments.filter((p) => p.status === "approved").length,
      rejected: payments.filter((p) => p.status === "rejected").length,
    }),
    [payments],
  );

  const filteredPayments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return payments.filter((p) => {
      const matchesStatus = filter === "all" || p.status === filter;
      const matchesSearch =
        !q ||
        [p.propertyTitle, p.txRef, p.buyer?.name, p.buyer?.email, p.property?.city, p.property?.area]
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

  const copyTxRef = (txRef) => {
    navigator.clipboard?.writeText(txRef).catch(() => {});
    setCopiedRef(txRef);
    window.setTimeout(() => setCopiedRef(""), 1500);
  };

  const exportCsv = () => {
    const escapeCsv = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const headers = ["TxRef", "Property", "Client", "Email", "Intent", "Amount (ETB)", "Status", "Created At"];
    const rows = filteredPayments.map((p) => [
      p.txRef,
      p.propertyTitle,
      p.buyer?.name || "",
      p.buyer?.email || "",
      p.intent,
      p.amount,
      p.status,
      p.createdAt,
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `hamdail_payment_requests_${filter}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const review = async (payment, decision) => {
    const action = decision === "approve" ? "approve" : "reject";
    if (!window.confirm(
      `${action === "approve" ? "Approve" : "Reject"} this payment request for "${payment.propertyTitle}"?`,
    )) return;

    setBusyRef(payment.txRef);
    setError("");
    setNotice("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_URL}/api/payments/admin/${encodeURIComponent(payment.txRef)}/review`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ decision }),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to review this request.");
      setNotice(
        decision === "approve"
          ? "Payment request approved. Listing status updated."
          : "Payment request rejected. Listing is available again.",
      );
      await loadPayments();
    } catch (reviewError) {
      setError(reviewError.message || "Unable to review this request.");
    } finally {
      setBusyRef("");
    }
  };

  return (
    <div className="container-fluid py-4 px-3 px-lg-4">
      <div className="mx-auto" style={{ maxWidth: 1120 }}>
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-1">
              {am ? "የክፍያ ጥያቄዎች" : "Payment requests"}
            </h1>
            <p className="text-body-secondary mb-0">
              {am
                ? "የተላኩ የክፍያ ጥያቄዎችን ይገምግሙ እና ያጽድቁ።"
                : "Review and approve submitted payment requests."}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline-success btn-sm"
            onClick={exportCsv}
            disabled={filteredPayments.length === 0}
          >
            <HiOutlineArrowDownTray className="me-1" aria-hidden="true" />
            {am ? "CSV አውርድ" : "Export CSV"}
          </button>
        </div>

        <div className="row g-2 align-items-center mb-4">
          <div className="col-12 col-md">
            <div className="d-flex gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Filter payment requests">
              {[
                ["all", am ? "ሁሉም" : "All", counts.all],
                ["awaiting_approval", am ? "በመጠባበቅ ላይ" : "Pending", counts.awaiting_approval],
                ["approved", am ? "የተፈቀዱ" : "Approved", counts.approved],
                ["rejected", am ? "ውድቅ" : "Rejected", counts.rejected],
              ].map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={filter === key}
                  className={`pill-filter text-nowrap flex-shrink-0${filter === key ? " active" : ""}`}
                  onClick={() => setFilter(key)}
                >
                  <span>{label}</span>
                  <span className="pill-filter-count">{count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="col-12 col-md-auto">
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-body border-end-0">
                <HiOutlineMagnifyingGlass size={14} aria-hidden="true" />
              </span>
              <input
                type="search"
                className="form-control border-start-0"
                placeholder={am ? "ንብረት፣ ደንበኛ ወይም ማጣቀሻ…" : "Search property, client, ref..."}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
          </div>
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {notice && <div className="alert alert-success" role="status">{notice}</div>}
        {loading ? (
          <div className="d-flex align-items-center gap-2 text-body-secondary" role="status">
            <span className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
            Loading requests...
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="card border shadow-sm rounded-4">
            <div className="card-body p-4 text-body-secondary">No requests in this view.</div>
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
                        <div className="card-body p-4 d-flex flex-wrap justify-content-between gap-3">
                          <div>
                            <h3 className="h5 fw-bold mb-1">{payment.propertyTitle}</h3>
                            <p className="text-body-secondary mb-2 small">
                              {payment.property?.area ? `${payment.property.area}, ` : ""}
                              {payment.property?.city || ""} · {payment.intent === "rent" ? "Rental" : "Sale"}
                            </p>
                            <div className="small">
                              Client: <strong>{payment.buyer?.name || "Unknown"}</strong> ({payment.buyer?.email || "No email"})
                            </div>
                            <div className="small text-body-secondary mt-1 d-flex flex-wrap align-items-center gap-2">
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
                            <span
                              className={`badge rounded-pill mt-2 ${
                                payment.status === "approved"
                                  ? "bg-success-subtle text-success-emphasis"
                                  : payment.status === "rejected"
                                    ? "bg-secondary-subtle text-secondary-emphasis"
                                    : "bg-warning-subtle text-warning-emphasis"
                              }`}
                            >
                              {payment.status === "approved" ? "✓ " : payment.status === "rejected" ? "× " : ""}
                              {payment.status.replaceAll("_", " ")}
                            </span>
                          </div>
                          <div className="text-sm-end">
                            <div className="h5 fw-bold text-success mb-1">{formatPrice(payment.amount)}</div>
                            {payment.subtotal != null && payment.vatAmount != null && (
                              <div className="small text-body-secondary mb-2">
                                Subtotal: {formatPrice(payment.subtotal)} · VAT (15%): {formatPrice(payment.vatAmount)}
                              </div>
                            )}
                            {payment.status === "awaiting_approval" && (
                              <div className="d-flex gap-2 justify-content-sm-end">
                                <button
                                  type="button"
                                  className="btn btn-success btn-sm"
                                  disabled={Boolean(busyRef)}
                                  onClick={() => review(payment, "approve")}
                                >
                                  {busyRef === payment.txRef ? "Saving..." : "Approve"}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline-danger btn-sm"
                                  disabled={Boolean(busyRef)}
                                  onClick={() => review(payment, "reject")}
                                >
                                  Reject
                                </button>
                              </div>
                            )}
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
