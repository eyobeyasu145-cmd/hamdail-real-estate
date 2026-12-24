import { useCallback, useEffect, useState } from "react";
import { HiOutlineArrowDownTray } from "react-icons/hi2";
import { useLanguage } from "../../context/LanguageContext";
import { API_URL } from "../../api";

const formatPrice = (amount) =>
  `ETB ${Number(amount || 0).toLocaleString("en-ET", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function AdminPayments() {
  const { language } = useLanguage();
  const am = language === "am";
  const [payments, setPayments] = useState([]);
  const [filter, setFilter] = useState("awaiting_approval");
  const [loading, setLoading] = useState(true);
  const [busyRef, setBusyRef] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const exportCsv = () => {
    const escapeCsv = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const headers = ["TxRef", "Property", "Client", "Email", "Intent", "Amount (ETB)", "Status", "Created At"];
    const rows = payments.map((p) => [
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

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_URL}/api/payments/admin/requests?status=${encodeURIComponent(filter)}`,
        { headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) } },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to load payment requests.");
      setPayments(result.payments || []);
    } catch (loadError) {
      setError(loadError.message || "Unable to load payment requests.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const review = async (payment, decision) => {
    const action = decision === "approve" ? "approve" : "reject";
    if (!window.confirm(
      `${action === "approve" ? "Approve" : "Reject"} this demo request for "${payment.propertyTitle}"? No real payment was made.`,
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
          ? "Demo request approved. The property is now marked sold or rented; no money was collected."
          : "Demo request rejected. The property is available again.",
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
              {am ? "የክፍያ ጥያቄዎች" : "Demo payment requests"}
            </h1>
            <p className="text-body-secondary mb-0">
              {am
                ? "ማጽደቅ የንብረቱን ሁኔታ ብቻ ይለውጣል። ምንም ገንዘብ አይሰበሰብም።"
                : "Approvals only change the listing status. No funds are collected or verified."}
            </p>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-success btn-sm"
              onClick={exportCsv}
              disabled={payments.length === 0}
            >
              <HiOutlineArrowDownTray className="me-1" aria-hidden="true" />
              {am ? "CSV አውርድ" : "Export CSV"}
            </button>
            <select
              className="form-select form-select-sm w-auto"
              aria-label={am ? "የክፍያ ጥያቄዎችን አጣራ" : "Filter payment requests"}
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="awaiting_approval">{am ? "ማጽደቅ የሚጠባበቁ" : "Awaiting approval"}</option>
              <option value="approved">{am ? "የተፈቀዱ" : "Approved"}</option>
              <option value="rejected">{am ? "ውድቅ የተደረጉ" : "Rejected"}</option>
              <option value="all">{am ? "ሁሉም ጥያቄዎች" : "All requests"}</option>
            </select>
          </div>
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        {notice && <div className="alert alert-success" role="status">{notice}</div>}
        {loading ? (
          <div className="d-flex align-items-center gap-2 text-body-secondary" role="status">
            <span className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
            Loading requests...
          </div>
        ) : payments.length === 0 ? (
          <div className="card border shadow-sm rounded-4">
            <div className="card-body p-4 text-body-secondary">No requests in this view.</div>
          </div>
        ) : (
          <div className="row g-3">
            {payments.map((payment) => (
              <div className="col-12" key={payment.id}>
                <article className="card border shadow-sm rounded-4">
                  <div className="card-body p-4 d-flex flex-wrap justify-content-between gap-3">
                    <div>
                      <h2 className="h5 fw-bold mb-1">{payment.propertyTitle}</h2>
                      <p className="text-body-secondary mb-2 small">
                        {payment.property?.area ? `${payment.property.area}, ` : ""}
                        {payment.property?.city || ""} · {payment.intent === "rent" ? "Rental" : "Sale"}
                      </p>
                      <div className="small">
                        Client: <strong>{payment.buyer?.name || "Unknown"}</strong> ({payment.buyer?.email || "No email"})
                      </div>
                      <div className="small text-body-secondary mt-1">
                        {new Date(payment.createdAt).toLocaleString()} · Ref {payment.txRef}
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
                        {payment.status.replaceAll("_", " ")}
                      </span>
                    </div>
                    <div className="text-sm-end">
                      <div className="h5 fw-bold text-success mb-0">{formatPrice(payment.amount)}</div>
                      <div className="small text-body-secondary mb-3">Demo amount · not paid</div>
                      {payment.status === "awaiting_approval" && (
                        <div className="d-flex gap-2">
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
        )}
      </div>
    </div>
  );
}
