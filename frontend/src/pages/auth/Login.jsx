import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { HiEye, HiEyeOff } from "react-icons/hi";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import ThemeToggle from "../../components/common/ThemeToggle";
import { API_URL } from "../../api";
import "./Auth.css";

function PasswordRequirements({ password, id }) {
  const passwordBytes = new TextEncoder().encode(password).length;
  const requirements = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "A lowercase letter", met: /[a-z]/.test(password) },
    { label: "An uppercase letter", met: /[A-Z]/.test(password) },
    { label: "A number", met: /[0-9]/.test(password) },
    { label: "A special character", met: /[^A-Za-z0-9]/.test(password) },
    { label: "No more than 72 UTF-8 bytes", met: password.length > 0 && passwordBytes <= 72 },
  ];

  return (
    <ul id={id} className="list-unstyled small mb-3" aria-label="Password requirements" aria-live="polite">
      {requirements.map(({ label, met }) => (
        <li key={label} className={met ? "text-success" : password ? "text-danger" : "text-muted"}>
          <span aria-hidden="true">{met ? "✓" : "○"}</span> {label}
        </li>
      ))}
    </ul>
  );
}

export default function Auth() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { login } = useAuth();
  const { language, setLanguage } = useLanguage();
  const processedVerificationLink = useRef("");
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
  const [role, setRole] = useState("buyer");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [resetCodeSent, setResetCodeSent] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const amharic = language === "am";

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
          throw new Error(
            result.message || "Verification link is invalid or expired.",
          );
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
    if (candidate.length < 8) {
      return "Password must have at least 8 characters.";
    }
    if (
      !/[a-z]/.test(candidate) ||
      !/[A-Z]/.test(candidate) ||
      !/[0-9]/.test(candidate) ||
      !/[^A-Za-z0-9]/.test(candidate)
    ) {
      return "Use uppercase and lowercase letters, a number, and a symbol.";
    }
    if (new TextEncoder().encode(candidate).length > 72) {
      return "Password must be no more than 72 UTF-8 bytes.";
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
      setMessage(result.message);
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
    try {
      if (!resetCodeSent) {
        const result = await postAuth("forgot-password", { email });
        setResetCodeSent(true);
        setMessage(result.message);
        return;
      }

      const passwordError = checkPasswordStrength(password);
      if (passwordError) {
        setMessage(passwordError);
        return;
      }
      if (password !== confirmPassword) {
        setMessage("Passwords do not match.");
        return;
      }

      const result = await postAuth("reset-password", { email, code, password });
      setPage("login");
      setPassword("");
      setConfirmPassword("");
      setCode("");
      setResetCodeSent(false);
      setMessage(result.message);
    } catch (error) {
      setMessage(error.message || "Unable to reset your password.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendResetCode = async () => {
    setLoading(true);
    setMessage("");
    try {
      const result = await postAuth("forgot-password", { email });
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
    setPassword("");
    setConfirmPassword("");
    setCode("");
    setResetCodeSent(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  return (
    <main className={`auth-page container-fluid min-vh-100 d-flex align-items-center justify-content-center p-3 ${page === "login" ? "login-auth-page" : ""}`}>
      {page !== "login" && <ThemeToggle className="auth-theme-toggle" />}
      {page === "login" && (
        <header className="login-topbar">
          <Link to="/" className="login-wordmark">
            <img src="/real-estate/hamdail-icon.png" alt="" />
            <span>Hamdail Real Estate</span>
          </Link>
          <nav className="login-topbar-actions" aria-label="Page actions">
            <Link to="/" className="login-back-home">
              {amharic ? "← ወደ መነሻ" : "← Back to home"}
            </Link>
            <label className="navbar-language login-language">
              <span className="visually-hidden">Language</span>
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                aria-label="Language"
              >
                <option value="en">EN</option>
                <option value="am">አማርኛ</option>
              </select>
            </label>
            <ThemeToggle className="auth-header-theme" />
          </nav>
        </header>
      )}
      <section className="card auth-card shadow p-4">
        {page !== "login" ? (
          <Link
            to="/"
            className="auth-brand text-center text-decoration-none mb-4"
          >
            Hamdail Real Estate
          </Link>
        ) : null}

        {/* Page selection */}
        {page !== "login" && (
          <div className="btn-group mb-4" role="group">
            <button
              type="button"
              className={`btn ${page === "login" ? "btn-success" : "btn-outline-success"}`}
              onClick={() => changePage("login")}
            >
              Login
            </button>
            <button
              type="button"
              className={`btn ${page === "register" ? "btn-success" : "btn-outline-success"}`}
              onClick={() => changePage("register")}
            >
              Register
            </button>
            <button
              type="button"
              className={`btn ${page === "reset" ? "btn-success" : "btn-outline-success"}`}
              onClick={() => changePage("reset")}
            >
              Reset
            </button>
          </div>
        )}

        <h1 className={page === "login" ? "login-title" : "h4 mb-3"}>
          {page === "login" && (amharic ? "እንኳን ደህና መጡ" : "Welcome back")}
          {page === "register" && "Create an account"}
          {page === "verify" && "Verify your email"}
          {page === "reset" && "Reset password"}
        </h1>
        {message && <div className="alert alert-info">{message}</div>}

        {/* this is for Register */}
        {page === "register" && (
          <form onSubmit={handleRegister}>
            <p className="form-text">
              Public registration is for buyers only. Owner, agent, and admin accounts are created by the administrator.
            </p>
            <label className="form-label">Full name</label>
            <input
              className="form-control mb-3"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <label className="form-label" htmlFor="registration-username">Username</label>
            <input
              id="registration-username"
              type="text"
              className="form-control mb-3"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              minLength={3}
              maxLength={40}
              pattern="[A-Za-z0-9._-]{3,40}"
              title="Use 3 to 40 letters, numbers, dots, underscores, or hyphens."
              required
            />

            <label className="form-label" htmlFor="registration-phone">Phone number</label>
            <input
              id="registration-phone"
              type="tel"
              className="form-control mb-3"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              placeholder="+251 911 000 000"
              pattern="\+?[0-9\s().-]{7,25}"
              title="Enter a phone number with 7 to 15 digits."
              required
            />

            <label className="form-label">Email address</label>
            <input
              type="email"
              className="form-control mb-3"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label className="form-label">Password</label>
            <div className="input-group mb-3">
              <input
                type={showPassword ? "text" : "password"}
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-describedby="registration-password-requirements"
                minLength={8}
                maxLength={72}
                required
              />
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <HiEyeOff /> : <HiEye />}
              </button>
            </div>
            <PasswordRequirements password={password} id="registration-password-requirements" />

            <label className="form-label">Confirm password</label>
            <div className="input-group mb-3">
              <input
                type={showConfirmPassword ? "text" : "password"}
                className="form-control"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                maxLength={72}
                required
              />
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label="Toggle confirm password visibility"
              >
                {showConfirmPassword ? <HiEyeOff /> : <HiEye />}
              </button>
            </div>
            <button className="btn btn-success w-100" type="submit" disabled={loading}>
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>
        )}

        {page === "verify" && (
          <div>
            <p>
              {email
                ? "Check your inbox and open the verification link we sent you."
                : "Open the verification link sent to your email address."}
            </p>
            <label className="form-label">Email address</label>
            <input
              type="email"
              className="form-control mb-3"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <button
              type="button"
              className="btn btn-outline-success w-100 mt-2"
              onClick={handleResendVerification}
              disabled={loading}
            >
              {loading ? "Sending..." : "Resend verification link"}
            </button>
          </div>
        )}

        {/* this is for reset password */}
        {page === "reset" && (
          <form onSubmit={handleResetPassword}>
            <label className="form-label">Email address</label>
            <input
              type="email"
              className="form-control mb-3"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            {!resetCodeSent ? (
              <button className="btn btn-success w-100" type="submit" disabled={loading}>
                {loading ? "Sending code..." : "Send reset code"}
              </button>
            ) : (
              <>
                <p className="form-text">
                  Reset codes are sent only to active, verified accounts. If you have not verified your email yet,
                  verify it first.
                </p>
                <button
                  type="button"
                  className="btn btn-link w-100 mb-2"
                  onClick={handleResendResetCode}
                  disabled={loading}
                >
                  Resend reset code
                </button>
                <label className="form-label">Six-digit reset code</label>
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  className="form-control mb-3"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                />
                <label className="form-label">New password</label>
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-control mb-3"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-describedby="reset-password-requirements"
                  minLength={8}
                  maxLength={72}
                  required
                />
                <PasswordRequirements password={password} id="reset-password-requirements" />
                <label className="form-label">Confirm new password</label>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  className="form-control mb-3"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  maxLength={72}
                  required
                />
              </>
            )}
            <button
              type="button"
              className="btn btn-link w-100"
              onClick={() => changePage("verify")}
            >
              Verify email first
            </button>
            {resetCodeSent && (
              <button className="btn btn-success w-100" type="submit" disabled={loading}>
                {loading ? "Resetting..." : "Reset Password"}
              </button>
            )}
          </form>
        )}

        {/* this is for login */}
        {page === "login" && (
          <form onSubmit={handleLogin}>
            <p className="login-subtitle">
              {amharic
                ? "ቤቶችን ለማስቀመጥ እና ባለቤቶችን ለማግኘት ይግቡ።"
                : "Log in to save homes and contact owners."}
            </p>
            <label className="form-label login-label" htmlFor="login-email">
              {amharic ? "የተጠቃሚ ስም ወይም ኢሜይል" : "Username or email"}
            </label>
            <div className="login-input-wrap">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m4 7 8 6 8-6" />
              </svg>
              <input
                id="login-email"
                type="text"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                placeholder={amharic ? "የተጠቃሚ ስም ወይም ኢሜይል ያስገቡ" : "you@example.com"}
                required
              />
            </div>

            <div className="login-password-heading">
              <label className="form-label login-label" htmlFor="login-password">
                {amharic ? "የይለፍ ቃል" : "Password"}
              </label>
              <button type="button" onClick={() => changePage("reset")}>
                {amharic ? "የይለፍ ቃል ረሱ?" : "Forgot password?"}
              </button>
            </div>
            <div className="login-input-wrap">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="5" y="10" width="14" height="10" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
              </svg>
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={amharic ? "የይለፍ ቃልዎን ያስገቡ" : "Enter your password"}
                required
              />
              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <HiEyeOff /> : <HiEye />}
              </button>
            </div>
            <button className="btn btn-success w-100 login-submit" type="submit" disabled={loading}>
              {loading
                ? amharic ? "በመግባት ላይ..." : "Logging in..."
                : amharic ? "ግባ" : "Login"}
            </button>
            <div className="login-links">
              <span>
                {amharic ? "አዲስ ነዎት?" : "New here?"}{" "}
                <button type="button" onClick={() => changePage("register")}>
                  {amharic ? "መለያ ይፍጠሩ" : "Create an account"}
                </button>
              </span>
            </div>
          </form>
        )}

        {page !== "login" && (
          <p className="small text-center text-secondary mt-4 mb-0">
            Find your place with Hamdail Real Estate.
          </p>
        )}
      </section>
      {page === "login" && (
        <footer className="login-footer">
          © 2026 Dire Dawa University - Department of Computer Science
        </footer>
      )}
    </main>
  );
}
