import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { API_URL } from "../../api";

export default function AdminContacts() {
  const { token } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadMessages = async () => {
      try {
        const response = await fetch(`${API_URL}/api/admin/contacts`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Unable to load contact messages.");
        setMessages(result.messages || []);
      } catch (loadError) {
        setError(loadError.message || "Unable to connect to the contact inbox.");
      } finally {
        setLoading(false);
      }
    };
    loadMessages();
  }, [token]);

  return (
    <section className="container py-4" style={{ maxWidth: 1120 }}>
      <h1 className="h3 fw-bold mb-1">Contact Inbox</h1>
      <p className="text-body-secondary mb-4">Messages submitted through the contact form.</p>
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <div className="d-flex align-items-center gap-2 text-body-secondary" role="status">
          <span className="spinner-border spinner-border-sm text-success" aria-hidden="true" />
          Loading messages...
        </div>
      ) : messages.length ? (
        <div className="row g-3">
          {messages.map((message) => (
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
                  <p className="mb-0 bg-body-tertiary border rounded-3 p-3" style={{ whiteSpace: "pre-wrap" }}>
                    {message.message}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card border shadow-sm rounded-4">
          <div className="card-body p-4 text-body-secondary">No contact messages yet.</div>
        </div>
      )}
    </section>
  );
}
