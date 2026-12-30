import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { API_URL } from "../../api";

export default function AdminContacts() {
  const { token } = useAuth();
  const { language } = useLanguage();
  const am = language === "am";
  const [messages, setMessages] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const authToken = token || localStorage.getItem("token");
    if (!authToken) {
      setError("Authentication required. Please sign in again.");
      setLoading(false);
      return;
    }

    const loadMessages = async () => {
      try {
        const response = await fetch(`${API_URL}/api/admin/contacts`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || `Unable to load contact messages (HTTP ${response.status}).`);
        setMessages(Array.isArray(result.messages) ? result.messages : []);
      } catch (loadError) {
        setError(loadError.message || "Unable to connect to the contact inbox.");
      } finally {
        setLoading(false);
      }
    };
    loadMessages();
  }, [token]);

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) =>
      [m.name, m.email, m.phone, m.message].some((v) => String(v || "").toLowerCase().includes(q)),
    );
  }, [messages, search]);

  return (
    <section className="container py-4" style={{ maxWidth: 1120 }}>
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">{am ? "የመገናኛ መልዕክቶች" : "Contact Inbox"}</h1>
          <p className="text-body-secondary mb-0">
            {am ? "በመገናኛ ቅጽ የተላኩ መልዕክቶች።" : "Messages submitted through the contact form."}
          </p>
        </div>
        <input
          type="search"
          className="form-control w-auto"
          style={{ minWidth: 240 }}
          placeholder={am ? "መልዕክት ፈልግ…" : "Search messages..."}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="d-flex align-items-center gap-2 text-body-secondary" role="status">
          <span className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
          {am ? "መልዕክቶችን በመጫን ላይ…" : "Loading messages..."}
        </div>
      ) : filteredMessages.length ? (
        <div className="row g-3">
          {filteredMessages.map((message) => (
            <article className="col-12" key={message._id || message.id}>
              <div className="card border shadow-sm rounded-4">
                <div className="card-body p-4">
                  <div className="d-flex flex-wrap justify-content-between gap-2 mb-1">
                    <h2 className="h5 fw-bold mb-0">{message.name}</h2>
                    <small className="text-body-secondary">
                      {new Date(message.createdAt).toLocaleString()}
                    </small>
                  </div>
                  <p className="small mb-3">
                    <a href={`mailto:${message.email}`}>{message.email}</a>
                    {" · "}
                    <a href={`tel:${message.phone}`}>{message.phone}</a>
                  </p>
                  <p className="mb-3 bg-body-tertiary border rounded-3 p-3" style={{ whiteSpace: "pre-wrap" }}>
                    {message.message}
                  </p>
                  <a
                    className="btn btn-outline-success btn-sm"
                    href={`mailto:${message.email}?subject=${encodeURIComponent("Re: Hamdail Real Estate Inquiry")}`}
                  >
                    {am ? "በኢሜይል መልስ" : "Reply via email"}
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card border shadow-sm rounded-4">
          <div className="card-body p-4 text-body-secondary">
            {am ? "ምንም መልዕክቶች የሉም።" : "No contact messages yet."}
          </div>
        </div>
      )}
    </section>
  );
}
