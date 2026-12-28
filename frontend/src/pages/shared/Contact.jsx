import { useEffect, useState } from "react";
import {
  HiPhone,
  HiMail,
  HiLocationMarker,
  HiCheckCircle,
  HiChatAlt2,
  HiClock,
  HiPaperAirplane,
} from "react-icons/hi";
import { FaTelegram } from "react-icons/fa";
import { API_URL } from "../../api";

const CONTACT_INFO = {
  phone: "+251914907073",
  email: "eyobeyasu@gmail.com",
  telegram: "nove_363",
  address: "Dire Dawa, Ethiopia",
  hours: "Mon – Sat: 9:00 AM – 6:00 PM",
};

export default function Contact() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sent) return;
    const timer = setTimeout(() => setSent(false), 5000);
    return () => clearTimeout(timer);
  }, [sent]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Unable to submit your message.");
      }
      setSent(true);
      setForm({ name: "", email: "", phone: "", message: "" });
    } catch (submitError) {
      setError(submitError.message || "Unable to connect to the contact service.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-body-tertiary min-vh-100">
      <section className="brand-surface text-white text-center py-5">
        <div className="container">
          <HiChatAlt2 size={40} className="mb-3 text-warning" />
          <h1 className="fw-bold mb-2">Get In Touch</h1>
          <p className="text-white-50 mb-0">
            Have a question or want to schedule a property visit? We're here to help.
          </p>
        </div>
      </section>

      <div className="container py-5">
        <div className="row g-4 mb-5">
          <div className="col-12 col-md-4">
            <a
              href={`tel:${CONTACT_INFO.phone}`}
              className="card card-hover border shadow-sm rounded-4 h-100 p-4 text-decoration-none text-body"
            >
              <span
                className="rounded-3 bg-success-subtle text-success d-inline-flex align-items-center justify-content-center mb-3"
                style={{ width: 48, height: 48 }}
              >
                <HiPhone size={24} />
              </span>
              <h2 className="h6 text-uppercase text-body-secondary">Call Us</h2>
              <p className="fw-semibold mb-1">{CONTACT_INFO.phone}</p>
              <small className="text-body-secondary">Mon–Sat, 9 AM–6 PM</small>
            </a>
          </div>

          <div className="col-12 col-md-4">
            <a
              href={`mailto:${CONTACT_INFO.email}`}
              className="card card-hover border shadow-sm rounded-4 h-100 p-4 text-decoration-none text-body"
            >
              <span
                className="rounded-3 bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center mb-3"
                style={{ width: 48, height: 48 }}
              >
                <HiMail size={24} />
              </span>
              <h2 className="h6 text-uppercase text-body-secondary">Email Us</h2>
              <p className="fw-semibold mb-1 text-break">{CONTACT_INFO.email}</p>
              <small className="text-body-secondary">Send us your questions</small>
            </a>
          </div>

          <div className="col-12 col-md-4">
            <a
              href={`https://t.me/${CONTACT_INFO.telegram}`}
              target="_blank"
              rel="noreferrer"
              className="card card-hover border shadow-sm rounded-4 h-100 p-4 text-decoration-none text-body"
            >
              <span
                className="rounded-3 bg-info-subtle text-info-emphasis d-inline-flex align-items-center justify-content-center mb-3"
                style={{ width: 48, height: 48 }}
              >
                <FaTelegram size={24} />
              </span>
              <h2 className="h6 text-uppercase text-body-secondary">Telegram</h2>
              <p className="fw-semibold mb-1">@{CONTACT_INFO.telegram}</p>
              <small className="text-body-secondary">Chat with us</small>
            </a>
          </div>
        </div>

        <div className="row g-4">
          <div className="col-12 col-lg-7">
            <div className="card border shadow-sm rounded-4">
              <div className="card-body p-4">
                <h2 className="h4 fw-bold">Send Us a Message</h2>
                <p className="text-body-secondary">
                  Fill out the form and we'll get back to you.
                </p>

                {sent ? (
                  <div className="alert alert-success d-flex align-items-center gap-2" role="status">
                    <HiCheckCircle />
                    Message submitted successfully.
                  </div>
                ) : (
                  <form onSubmit={handleSubmit}>
                    {error && <div className="alert alert-danger">{error}</div>}
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label htmlFor="name" className="form-label fw-semibold">Full Name</label>
                        <input
                          id="name"
                          name="name"
                          type="text"
                          className="form-control"
                          placeholder="Your name"
                          value={form.name}
                          onChange={handleChange}
                          required
                        />
                      </div>

                      <div className="col-12 col-md-6">
                        <label htmlFor="phone" className="form-label fw-semibold">Phone Number</label>
                        <input
                          id="phone"
                          name="phone"
                          type="tel"
                          inputMode="numeric"
                          className="form-control"
                          placeholder="0911223344"
                          maxLength={10}
                          pattern="0[79][0-9]{8}"
                          title="Enter a valid 10-digit Ethiopian phone number starting with 09 or 07."
                          value={form.phone}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                            })
                          }
                          required
                        />
                        {form.phone && !/^0[79]\d{8}$/.test(form.phone) && (
                          <div className="text-danger small mt-1">
                            Enter a valid 10-digit Ethiopian phone number starting with 09 or 07.
                          </div>
                        )}
                      </div>

                      <div className="col-12">
                        <label htmlFor="email" className="form-label fw-semibold">Email Address</label>
                        <input
                          id="email"
                          name="email"
                          type="email"
                          className="form-control"
                          placeholder="you@example.com"
                          value={form.email}
                          onChange={handleChange}
                          required
                        />
                      </div>

                      <div className="col-12">
                        <label htmlFor="message" className="form-label fw-semibold">Message</label>
                        <textarea
                          id="message"
                          name="message"
                          className="form-control"
                          rows="5"
                          placeholder="How can we help you?"
                          value={form.message}
                          onChange={handleChange}
                          required
                        />
                      </div>

                      <div className="col-12">
                        <button type="submit" className="btn btn-success px-4" disabled={loading}>
                          {loading ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                              Sending...
                            </>
                          ) : (
                            <>
                              <HiPaperAirplane className="me-2" />
                              Send Message
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-5">
            <div className="card brand-surface text-white border-0 shadow-sm rounded-4 mb-3">
              <div className="card-body p-4">
                <h2 className="h5 fw-bold mb-4">Contact Information</h2>
                <p className="d-flex align-items-center gap-2">
                  <HiPhone className="text-warning flex-shrink-0" />
                  <a className="text-white text-decoration-none" href={`tel:${CONTACT_INFO.phone}`}>
                    {CONTACT_INFO.phone}
                  </a>
                </p>
                <p className="d-flex align-items-center gap-2">
                  <HiMail className="text-warning flex-shrink-0" />
                  <a className="text-white text-decoration-none text-break" href={`mailto:${CONTACT_INFO.email}`}>
                    {CONTACT_INFO.email}
                  </a>
                </p>
                <p className="d-flex align-items-center gap-2">
                  <FaTelegram className="text-warning flex-shrink-0" />
                  <a
                    className="text-white text-decoration-none"
                    href={`https://t.me/${CONTACT_INFO.telegram}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    @{CONTACT_INFO.telegram}
                  </a>
                </p>
                <p className="d-flex align-items-center gap-2">
                  <HiLocationMarker className="text-warning flex-shrink-0" />
                  <span>{CONTACT_INFO.address}</span>
                </p>
                <p className="mb-0 d-flex align-items-center gap-2">
                  <HiClock className="text-warning flex-shrink-0" />
                  <span>{CONTACT_INFO.hours}</span>
                </p>
              </div>
            </div>

            <div className="card border shadow-sm rounded-4">
              <div className="card-body p-4">
                <h2 className="h5 fw-bold mb-3">Quick Connect</h2>
                <div className="d-grid gap-2">
                  <a className="btn btn-outline-success" href={`tel:${CONTACT_INFO.phone}`}>
                    <HiPhone className="me-2" /> Call Now
                  </a>
                  <a
                    className="btn btn-outline-secondary"
                    href={`https://t.me/${CONTACT_INFO.telegram}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <FaTelegram className="me-2" /> Open Telegram
                  </a>
                  <a className="btn btn-outline-secondary" href={`mailto:${CONTACT_INFO.email}`}>
                    <HiMail className="me-2" /> Send Email
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
