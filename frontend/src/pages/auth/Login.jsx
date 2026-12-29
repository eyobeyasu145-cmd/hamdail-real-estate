import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { HiEye, HiEyeOff } from "react-icons/hi";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import ThemeToggle from "../../components/common/ThemeToggle";
import { API_URL } from "../../api";

function PasswordRequirements({ password, id, amharic = false }) {
  const requirements = [
    { label: amharic ? "8 እስከ 64 ቁምፊዎች" : "8 to 64 characters", met: password.length >= 8 && password.length <= 64 },
    { label: amharic ? "ትንሽ ፊደል (a-z)" : "A lowercase letter", met: /[a-z]/.test(password) },
    { label: amharic ? "ትልቅ ፊደል (A-Z)" : "An uppercase letter", met: /[A-Z]/.test(password) },
    { label: amharic ? "ቁጥር (0-9)" : "A number", met: /[0-9]/.test(password) },
    { label: amharic ? "ልዩ ቁምፊ (!@#$)" : "A special character", met: /[^A-Za-z0-9]/.test(password) },
  ];
  const metCount = requirements.filter((item) => item.met).length;
  const filledSegments =
    metCount === 0 ? 0 : metCount <= 2 ? 1 : metCount === 3 ? 2 : metCount === 4 ? 3 : 4;
  const strengthMeta = [
    { label: "", color: "#334155" },
    { label: amharic ? "ደካማ" : "Weak", color: "#ef4444" },
    { label: amharic ? "መካከለኛ" : "Fair", color: "#f59e0b" },
    { label: amharic ? "ጥሩ" : "Good", color: "#10b981" },
    { label: amharic ? "ጠንካራ" : "Strong", color: "#34d399" },
  ][filledSegments];

  return (
    <div id={id} className="mb-3" aria-live="polite">
      <div className="d-flex align-items-center gap-2 mb-2">
        <div className="d-flex flex-grow-1 gap-1" aria-hidden="true">
          {[1, 2, 3, 4].map((segment) => (
            <div
              key={segment}
              className="flex-grow-1 rounded-pill"
              style={{
                height: 5,
                backgroundColor: segment <= filledSegments ? strengthMeta.color : "#334155",
                transition: "background-color 180ms ease",
              }}
            />
          ))}
        </div>
        <span
          className="small fw-semibold"
          style={{ color: strengthMeta.color, minWidth: 48, textAlign: "right", fontSize: "0.75rem" }}
        >
          {password ? strengthMeta.label : ""}
        </span>
      </div>

      <div className="row g-1 small" aria-label="Password requirements">
        <div className="col-12 col-sm-6">
          <ul className="list-unstyled mb-0">
            {requirements.slice(0, 3).map(({ label, met }) => (
              <li key={label} style={{ color: met ? "#34d399" : "#94a3b8", fontSize: "0.8rem" }}>
                <span aria-hidden="true">{met ? "✓" : "○"}</span> {label}
              </li>
            ))}
          </ul>
        </div>
        <div className="col-12 col-sm-6">
          <ul className="list-unstyled mb-0">
            {requirements.slice(3).map(({ label, met }) => (
              <li key={label} style={{ color: met ? "#34d399" : "#94a3b8", fontSize: "0.8rem" }}>
                <span aria-hidden="true">{met ? "✓" : "○"}</span> {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function Auth() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { login } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const processedVerificationLink = useRef("");
  const messageRef = useRef(null);
  const [page, setPage] = useState(
    pathname === "/register"
      ? "register"
      : pathname === "/verify-email"
        ? "verify"
        : pathname.startsWith("/reset-password")
          ? "reset"
          : "login",
  );
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [role] = useState("buyer");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [resetCodeSent, setResetCodeSent] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState(() => {
    const params = new URLSearchParams(search);
    return params.get("expired") === "1"
      ? "Session expired, please sign in again."
      : "";
  });
  const [messageTone, setMessageTone] = useState("info");
  const [showRegisterHint, setShowRegisterHint] = useState(false);
  const [loading, setLoading] = useState(false);
  const amharic = language === "am";

  useEffect(() => {
    if (!pathname.startsWith("/reset-password")) return;
    const params = new URLSearchParams(search);
    const paramEmail = params.get("email");
    const paramCode = params.get("code");
    if (paramEmail) setEmail(paramEmail);
    if (paramCode && /^\d{6}$/.test(paramCode)) {
      setCode(paramCode);
      setResetCodeSent(true);
    }
  }, [pathname, search]);

  useEffect(() => {
    if (message && messageRef.current) {
      messageRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [message]);

  useEffect(() => {
    if (page === "login") {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
  }, [page]);

  const postAuth = async (endpoint, body) => {
    const response = await fetch(`${API_URL}/api/auth/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok) {
      const error = new Error(result.message || "The request could not be completed.");
      error.code = result.code;
      error.email = result.email;
      throw error;
    }
    return result;
  };

  useEffect(() => {
    if (pathname !== "/verify-email") return;

    const params = new URLSearchParams(search);
    const token = params.get("token");
    const userId = params.get("userId");
    if (!token && !userId) return;
    const linkKey = `${userId}:${token}`;
    if (processedVerificationLink.current === linkKey) return;
    processedVerificationLink.current = linkKey;

    window.history.replaceState(window.history.state, "", "/verify-email");
    setLoading(true);
    setMessage("");
    fetch(`${API_URL}/api/auth/verify-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, token }),
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.message || "Verification link is invalid or expired.");
        }
        setMessage(result.message);
        setPage("login");
        navigate("/login", { replace: true });
      })
      .catch((error) => {
        setMessage(error.message || "Verification link is invalid or expired.");
      })
      .finally(() => setLoading(false));
  }, [navigate, pathname, search]);

  const checkPasswordStrength = (candidate) => {
    if (candidate.length < 8) return "Password must have at least 8 characters.";
    if (
      !/[a-z]/.test(candidate) ||
      !/[A-Z]/.test(candidate) ||
      !/[0-9]/.test(candidate) ||
      !/[^A-Za-z0-9]/.test(candidate)
    ) {
      return "Use uppercase and lowercase letters, a number, and a symbol.";
    }
    if (candidate.length > 64) {
      return "Use 8 to 64 characters for your password.";
    }
    return null;
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      const result = await postAuth("login", { identifier: email, password });
      login(result.user, result.token);
      if (["seller", "agent"].includes(result.user.role)) {
        navigate("/seller-dashboard");
      } else if (result.user.role === "buyer") {
        navigate("/buyer-dashboard");
      } else if (result.user.role === "admin") {
        navigate("/admin-dashboard");
      } else {
        navigate("/");
      }
    } catch (error) {
      if (error.code === "EMAIL_NOT_VERIFIED") {
        setPage("verify");
        setEmail(error.email || email);
        setPassword("");
      }
      setMessage(error.message || "Unable to connect to the sign-in service.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    const passwordError = checkPasswordStrength(password);
    if (passwordError) {
      setMessage(passwordError);
      return;
    }
    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const result = await postAuth("register", { name, username, role, phone, email, password });
      setEmail(result.email || email);
      setMessage(
        amharic
          ? "የማረጋገጫ ሊንክ ወደ ኢሜይልዎ ልከናል። እባክዎ የገቢ መልዕክት ሳጥንዎን (Inbox) እና ስፓም ወይም ጃንክ አቃፊዎን (Spam/Junk) ይመልከቱ — ስፓም ውስጥ ከተገኘ 'Not Spam' ብለው ምልክት ያድርጉ።"
          : result.message
            ? `${result.message} Please check your Inbox as well as your Spam or Junk folder (if found in Spam, mark it as 'Not Spam').`
            : "We sent a verification link to your email. Please check your Inbox as well as your Spam or Junk folder (if found in Spam, mark it as 'Not Spam').",
      );
      setCode("");
      setPage("verify");
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      if (error.email) {
        setEmail(error.email);
        setPage("verify");
      }
      setMessage(error.message || "Unable to connect to the registration service.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setLoading(true);
    setMessage("");
    try {
      const result = await postAuth("resend-verification", { email });
      setMessage(result.message);
    } catch (error) {
      setMessage(error.message || "Unable to request a verification link.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setShowRegisterHint(false);
    try {
      if (!resetCodeSent) {
        const result = await postAuth("forgot-password", { email, phone });
        setResetCodeSent(true);
        setMessageTone("success");
        setMessage(
          amharic
            ? "ባለ 6 አሃዝ የዳግም ማስጀመሪያ ኮድ ወደ ኢሜይልዎ ልከናል። እባክዎ የገቢ መልዕክት ሳጥንዎን (Inbox) እና ስፓም/ጃንክ አቃፊዎን ይመልከቱ።"
            : `${result.message} Please check your Inbox as well as your Spam or Junk folder.`,
        );
        return;
      }

      const passwordError = checkPasswordStrength(password);
      if (passwordError) {
        setMessageTone("danger");
        setMessage(passwordError);
        return;
      }
      if (password !== confirmPassword) {
        setMessageTone("danger");
        setMessage("Passwords do not match.");
        return;
      }

      const result = await postAuth("reset-password", { email, code, password });
      setPage("login");
      setPassword("");
      setConfirmPassword("");
      setCode("");
      setResetCodeSent(false);
      setMessageTone("success");
      setMessage(result.message);
    } catch (error) {
      setMessageTone("danger");
      setShowRegisterHint(error.code === "EMAIL_NOT_FOUND");
      setMessage(error.message || "Unable to reset your password.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendResetCode = async () => {
    setLoading(true);
    setMessage("");
    try {
      const result = await postAuth("forgot-password", { email, phone });
      setMessage(result.message);
    } catch (error) {
      setMessage(error.message || "Unable to request a password reset code.");
    } finally {
      setLoading(false);
    }
  };

  const changePage = (nextPage) => {
    setPage(nextPage);
    setMessage("");
    setMessageTone("info");
    setShowRegisterHint(false);
    setPassword("");
    setConfirmPassword("");
    setCode("");
    setResetCodeSent(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  return (
    <div className="min-vh-100 d-flex flex-column auth-backdrop">
      <header className="navbar navbar-dark px-3 px-md-4" style={{ backgroundColor: "rgba(2, 6, 23, 0.35)", backdropFilter: "blur(6px)" }}>
        <Link to="/" className="navbar-brand d-flex align-items-center gap-2 fw-bold text-white">
          <img
            src="/real-estate/hamdail-icon.png"
            alt=""
            width="32"
            height="32"
            className="rounded-circle object-fit-cover border border-light border-opacity-25"
          />
          <span>Hamdail Real Estate</span>
        </Link>
        <div className="d-flex align-items-center gap-2 gap-sm-3">
          <Link to="/" className="text-warning text-decoration-none small fw-semibold d-none d-sm-inline">
            {amharic ? "← ወደ መነሻ" : "← Back to home"}
          </Link>
          <select
            className="form-select form-select-sm bg-dark bg-opacity-50 text-white border-light border-opacity-25 w-auto"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            aria-label="Language"
          >
            <option value="en" className="text-dark">EN</option>
            <option value="am" className="text-dark">አማ</option>
            <option value="om" className="text-dark">OM</option>
          </select>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-grow-1 d-flex align-items-center justify-content-center p-3 p-md-4">
        <section
          className="auth-card shadow-lg w-100 p-4 p-md-5"
          style={{ maxWidth: page === "register" ? 540 : 440 }}
        >
          <div className="text-center mb-4">
            <img
              src="/real-estate/hamdail-icon.png"
              alt="Hamdail Real Estate crest"
              width="64"
              height="64"
              className="rounded-circle object-fit-cover border border-2 border-light border-opacity-25 shadow-sm mb-3 mx-auto d-block"
            />
            <h1 className="h3 fw-bold text-white mb-1">
              {page === "login" && (amharic ? "እንኳን ደህና መጡ" : "Welcome Back")}
              {page === "register" && (amharic ? "መለያ ይፍጠሩ" : "Create an account")}
              {page === "verify" && (amharic ? "ኢሜይልዎን ያረጋግጡ" : "Verify your email")}
              {page === "reset" && (amharic ? "የይለፍ ቃል ዳግም ያስጀምሩ" : "Reset password")}
            </h1>
            {page === "login" && (
              <p className="small mb-0" style={{ color: "#94a3b8" }}>
                {amharic
                  ? "ቤቶችን ለማስቀመጥ እና ባለቤቶችን ለማግኘት ይግቡ።"
                  : "Sign in to save homes and connect with owners."}
              </p>
            )}
            {page === "register" && (
              <p className="small mb-0" style={{ color: "#94a3b8" }}>
                {amharic
                  ? "ቤትዎን ለማግኘት ሃምዳይል ሪል እስቴትን ይቀላቀሉ።"
                  : "Join Hamdail Real Estate to find your home."}
              </p>
            )}
          </div>

          {page === "register" && (
            <form onSubmit={handleRegister}>
              <div className="mb-3">
                <label className="form-label small fw-semibold text-white" htmlFor="reg-name">
                  {amharic ? "ሙሉ ስም" : "Full name"}
                </label>
                <input
                  id="reg-name"
                  className="form-control auth-input py-2 px-3"
                  placeholder={amharic ? "ሙሉ ስም" : "Full name"}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-semibold text-white" htmlFor="registration-username">
                    {amharic ? "የተጠቃሚ ስም" : "Username"}
                  </label>
                  <input
                    id="registration-username"
                    type="text"
                    className="form-control auth-input py-2 px-3"
                    placeholder={amharic ? "የተጠቃሚ ስም" : "Username"}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    minLength={3}
                    maxLength={40}
                    pattern="[A-Za-z0-9._-]{3,40}"
                    title="Use 3 to 40 letters, numbers, dots, underscores, or hyphens."
                    required
                  />
                </div>
                <div className="col-12 col-sm-6">
                  <label className="form-label small fw-semibold text-white" htmlFor="registration-phone">
                    {amharic ? "ስልክ ቁጥር" : "Phone number"}
                  </label>
                  <input
                    id="registration-phone"
                    type="tel"
                    inputMode="numeric"
                    className="form-control auth-input py-2 px-3"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    autoComplete="tel"
                    placeholder="0911223344"
                    maxLength={10}
                    pattern="0[79][0-9]{8}"
                    title="Enter a valid 10-digit Ethiopian phone number starting with 09 or 07."
                    required
                  />
                  {phone && !/^0[79]\d{8}$/.test(phone) && (
                    <div className="small mt-1" style={{ color: "#fca5a5" }}>
                      Enter a valid 10-digit Ethiopian phone number starting with 09 or 07.
                    </div>
                  )}
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label small fw-semibold text-white" htmlFor="reg-email">
                  {amharic ? "ኢሜይል አድራሻ" : "Email address"}
                </label>
                <input
                  id="reg-email"
                  type="email"
                  className="form-control auth-input py-2 px-3"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="mb-2">
                <label className="form-label small fw-semibold text-white" htmlFor="reg-password">
                  {amharic ? "የይለፍ ቃል" : "Password"}
                </label>
                <div className="position-relative">
                  <input
                    id="reg-password"
                    type={showPassword ? "text" : "password"}
                    className="form-control auth-input py-2 ps-3 pe-5"
                    placeholder={amharic ? "የይለፍ ቃል" : "Password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-describedby="registration-password-requirements"
                    minLength={8}
                    maxLength={64}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-link position-absolute top-50 end-0 translate-middle-y text-decoration-none pe-3"
                    style={{ color: "#94a3b8" }}
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <HiEyeOff size={18} /> : <HiEye size={18} />}
                  </button>
                </div>
              </div>

              <PasswordRequirements password={password} id="registration-password-requirements" amharic={amharic} />

              <div className="mb-3">
                <label className="form-label small fw-semibold text-white" htmlFor="reg-confirm">
                  {amharic ? "የይለፍ ቃል ያረጋግጡ" : "Confirm password"}
                </label>
                <div className="position-relative">
                  <input
                    id="reg-confirm"
                    type={showConfirmPassword ? "text" : "password"}
                    className="form-control auth-input py-2 ps-3 pe-5"
                    placeholder={amharic ? "የይለፍ ቃል ያረጋግጡ" : "Confirm password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={8}
                    maxLength={64}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-link position-absolute top-50 end-0 translate-middle-y text-decoration-none pe-3"
                    style={{ color: "#94a3b8" }}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPassword ? <HiEyeOff size={18} /> : <HiEye size={18} />}
                  </button>
                </div>
                {confirmPassword && password !== confirmPassword && (
                  <div className="small mt-1" style={{ color: "#fca5a5" }}>
                    {amharic ? "የይለፍ ቃሎች አይዛመዱም።" : "Passwords do not match."}
                  </div>
                )}
              </div>

              {message && (
                <div ref={messageRef} className="alert alert-danger small py-2 mb-3" role="alert">
                  {message}
                </div>
              )}

              <button className="btn btn-auth-emerald w-100 py-3" type="submit" disabled={loading}>
                {loading
                  ? amharic ? "መለያ በመፍጠር ላይ…" : "Creating account..."
                  : amharic ? "መለያ ይፍጠሩ" : "Create Account"}
              </button>

              <p className="text-center small mt-3 mb-0" style={{ color: "#94a3b8" }}>
                {amharic ? "መለያ አለዎት?" : "Already have an account?"}{" "}
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none auth-link align-baseline"
                  onClick={() => changePage("login")}
                >
                  {amharic ? "ግባ" : "Log In"}
                </button>
              </p>
            </form>
          )}

          {page === "verify" && (
            <div>
              {message && (
                <div ref={messageRef} className="alert alert-info small py-2 mb-3" role="alert">
                  {message}
                </div>
              )}
              <p className="small" style={{ color: "#cbd5e1" }}>
                {amharic
                  ? "የማረጋገጫ ሊንክ ወደ ኢሜይልዎ ልከናል። እባክዎ የገቢ መልዕክት ሳጥንዎን (Inbox) እና ስፓም ወይም ጃንክ አቃፊዎን (Spam/Junk) ይመልከቱ (ስፓም ውስጥ ከተገኘ 'Not Spam' ብለው ምልክት ያድርጉ)።"
                  : "We sent a verification link to your email. Please check your Inbox as well as your Spam or Junk folder (if found in Spam, mark it as 'Not Spam')."}
              </p>
              <div className="mb-3">
                <label className="form-label small fw-semibold text-white" htmlFor="verify-email">
                  {amharic ? "ኢሜይል አድራሻ" : "Email address"}
                </label>
                <input id="verify-email" type="email" className="form-control auth-input py-2 px-3" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <button
                type="button"
                className="btn btn-auth-emerald w-100 py-2"
                onClick={handleResendVerification}
                disabled={loading}
              >
                {loading
                  ? amharic ? "በመላክ ላይ…" : "Sending..."
                  : amharic ? "የማረጋገጫ ሊንክ እንደገና ላክ" : "Resend verification link"}
              </button>

              <p className="text-center small mt-3 mb-0" style={{ color: "#94a3b8" }}>
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none auth-link align-baseline"
                  onClick={() => changePage("login")}
                >
                  {amharic ? "← ወደ መግቢያ ተመለስ" : "← Back to Log In"}
                </button>
              </p>
            </div>
          )}

          {page === "reset" && (
            <form onSubmit={handleResetPassword}>
              {message && (
                <div
                  ref={messageRef}
                  className={`alert alert-${messageTone === "success" ? "success" : messageTone === "danger" ? "danger" : "info"} small py-2 mb-3`}
                  role="alert"
                >
                  <div>{message}</div>
                  {showRegisterHint && (
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 fw-semibold mt-1 text-decoration-underline"
                      onClick={() => changePage("register")}
                    >
                      {amharic ? "መለያ ይፍጠሩ" : "Create an account"}
                    </button>
                  )}
                </div>
              )}
              <div className="mb-3">
                <label className="form-label small fw-semibold text-white" htmlFor="reset-email">
                  {amharic ? "ኢሜይል አድራሻ" : "Email address"}
                </label>
                <input id="reset-email" type="email" className="form-control auth-input py-2 px-3" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>

              {!resetCodeSent ? (
                <>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-white" htmlFor="reset-phone">
                      {amharic ? "የተመዘገበ ስልክ ቁጥር" : "Registered phone number"}
                    </label>
                    <input
                      id="reset-phone"
                      type="tel"
                      inputMode="numeric"
                      className="form-control auth-input py-2 px-3"
                      placeholder="0911223344"
                      maxLength={10}
                      pattern="0[79][0-9]{8}"
                      title="Enter a valid 10-digit Ethiopian phone number starting with 09 or 07."
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      required
                    />
                  </div>
                  <button className="btn btn-auth-emerald w-100 py-2" type="submit" disabled={loading}>
                    {loading ? (amharic ? "በመላክ ላይ…" : "Sending code...") : amharic ? "የዳግም ማስጀመሪያ ኮድ ላክ" : "Send reset code"}
                  </button>
                </>
              ) : (
                <>
                  <p className="small" style={{ color: "#94a3b8" }}>
                    {amharic
                      ? "የዳግም ማስጀመሪያ ኮድ የሚላከው ለተረጋገጡ መለያዎች ብቻ ነው።"
                      : "Reset codes are sent only to active, verified accounts."}
                  </p>
                  <button
                    type="button"
                    className="btn btn-link btn-sm w-100 mb-2 auth-link text-decoration-none"
                    onClick={handleResendResetCode}
                    disabled={loading}
                  >
                    {amharic ? "ኮዱን እንደገና ላክ" : "Resend reset code"}
                  </button>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-white" htmlFor="reset-code">
                      {amharic ? "ባለ 6 አሃዝ ኮድ" : "Six-digit reset code"}
                    </label>
                    <input
                      id="reset-code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      className="form-control auth-input py-2 px-3"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label small fw-semibold text-white" htmlFor="reset-password">
                      {amharic ? "አዲስ የይለፍ ቃል" : "New password"}
                    </label>
                    <input
                      id="reset-password"
                      type={showPassword ? "text" : "password"}
                      className="form-control auth-input py-2 px-3"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      aria-describedby="reset-password-requirements"
                      minLength={8}
                      maxLength={64}
                      required
                    />
                  </div>
                  <PasswordRequirements password={password} id="reset-password-requirements" />
                  <div className="mb-3">
                    <label className="form-label small fw-semibold text-white" htmlFor="reset-confirm">
                      {amharic ? "አዲስ የይለፍ ቃል ያረጋግጡ" : "Confirm new password"}
                    </label>
                    <input
                      id="reset-confirm"
                      type={showConfirmPassword ? "text" : "password"}
                      className="form-control auth-input py-2 px-3"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      minLength={8}
                      maxLength={64}
                      required
                    />
                  </div>
                  <button className="btn btn-auth-emerald w-100 py-2 mb-2" type="submit" disabled={loading}>
                    {loading ? (amharic ? "በማዘመን ላይ…" : "Resetting...") : amharic ? "የይለፍ ቃል ዳግም አስጀምር" : "Reset Password"}
                  </button>
                </>
              )}

              <div className="d-flex justify-content-between align-items-center mt-3 small">
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none auth-link"
                  onClick={() => changePage("login")}
                >
                  {amharic ? "← ወደ መግቢያ ተመለስ" : "← Back to Log In"}
                </button>
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none auth-link"
                  onClick={() => changePage("verify")}
                >
                  {amharic ? "መጀመሪያ ኢሜይል ያረጋግጡ" : "Verify email first"}
                </button>
              </div>
            </form>
          )}

          {page === "login" && (
            <form onSubmit={handleLogin}>
              <div className="mb-3">
                <label className="form-label small fw-semibold text-white" htmlFor="login-email">
                  {amharic ? "የተጠቃሚ ስም ወይም ኢሜይል" : "Username or Email"}
                </label>
                <input
                  id="login-email"
                  type="text"
                  className="form-control auth-input py-3 px-3"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  placeholder={amharic ? "የተጠቃሚ ስም ወይም ኢሜይል ያስገቡ" : "you@example.com"}
                  required
                />
              </div>

              <div className="mb-4">
                <div className="d-flex justify-content-between align-items-baseline mb-1">
                  <label className="form-label small fw-semibold text-white mb-0" htmlFor="login-password">
                    {amharic ? "የይለፍ ቃል" : "Password"}
                  </label>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none auth-link"
                    onClick={() => changePage("reset")}
                  >
                    {amharic ? "የይለፍ ቃል ረሱ?" : "Forgot password?"}
                  </button>
                </div>
                <div className="position-relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    className="form-control auth-input py-3 ps-3 pe-5"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={amharic ? "የይለፍ ቃልዎን ያስገቡ" : "Enter your password"}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-link position-absolute top-50 end-0 translate-middle-y text-decoration-none pe-3"
                    style={{ color: "#94a3b8" }}
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <HiEyeOff size={20} /> : <HiEye size={20} />}
                  </button>
                </div>
              </div>

              {message && (
                <div ref={messageRef} className="alert alert-danger small py-2 mb-3" role="alert">
                  {message}
                </div>
              )}

              <button className="btn btn-auth-emerald w-100 py-3" type="submit" disabled={loading}>
                {loading
                  ? amharic ? "በመግባት ላይ..." : "Logging in..."
                  : amharic ? "ግባ" : "Log In"}
              </button>

              <p className="text-center small mt-4 mb-0" style={{ color: "#94a3b8" }}>
                {amharic ? "አዲስ ነዎት?" : "New here?"}{" "}
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none auth-link align-baseline"
                  onClick={() => changePage("register")}
                >
                  {amharic ? "መለያ ይፍጠሩ" : "Create an account"}
                </button>
              </p>
            </form>
          )}
        </section>
      </main>

      <footer className="text-center py-3 small text-white border-top border-light border-opacity-10" style={{ backgroundColor: "rgba(2, 6, 23, 0.35)" }}>
        {t("footer.copyright")}
      </footer>
    </div>
  );
}
