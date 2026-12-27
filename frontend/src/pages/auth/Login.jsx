import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { HiEye, HiEyeOff } from "react-icons/hi";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import ThemeToggle from "../../components/common/ThemeToggle";
import { API_URL } from "../../api";

function PasswordRequirements({ password, id }) {
  const requirements = [
    { label: "Use 8 to 64 characters", met: password.length >= 8 && password.length <= 64 },
    { label: "A lowercase letter", met: /[a-z]/.test(password) },
    { label: "An uppercase letter", met: /[A-Z]/.test(password) },
    { label: "A number", met: /[0-9]/.test(password) },
    { label: "A special character", met: /[^A-Za-z0-9]/.test(password) },
  ];

  return (
    <ul id={id} className="list-unstyled small mb-3" aria-label="Password requirements" aria-live="polite">
      {requirements.map(({ label, met }) => (
        <li key={label} className={met ? "text-success" : password ? "text-danger" : "text-body-secondary"}>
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
  const [loading, setLoading] = useState(false);
  const amharic = language === "am";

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
    <div className="min-vh-100 d-flex flex-column brand-surface">
      <header className="navbar navbar-dark px-3 px-md-4 border-bottom border-light border-opacity-10">
        <Link to="/" className="navbar-brand d-flex align-items-center gap-2 fw-bold">
          <img
            src="/real-estate/hamdail-icon.png"
            alt=""
            width="32"
            height="32"
            className="rounded-circle object-fit-cover border border-warning border-opacity-50"
          />
          <span>Hamdail Real Estate</span>
        </Link>
        <div className="d-flex align-items-center gap-2 gap-sm-3">
          <Link to="/" className="text-warning text-decoration-none small fw-semibold d-none d-sm-inline">
            {amharic ? "← ወደ መነሻ" : "← Back to home"}
          </Link>
          <select
            className="form-select form-select-sm bg-dark bg-opacity-25 text-white border-light border-opacity-25 w-auto"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            aria-label="Language"
          >
            <option value="en" className="text-dark">EN</option>
            <option value="am" className="text-dark">አማርኛ</option>
          </select>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-grow-1 d-flex align-items-center justify-content-center p-3 p-md-4">
        <section className="card border-0 shadow-lg rounded-4 w-100" style={{ maxWidth: 460 }}>
          <div className="card-body p-4 p-md-5">
            <div className="btn-group w-100 mb-4" role="group" aria-label="Account actions">
              {[
                ["login", "Login"],
                ["register", "Register"],
                ["reset", "Reset"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`btn btn-sm fw-semibold ${page === key ? "btn-success" : "btn-outline-secondary"}`}
                  onClick={() => changePage(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            <h1 className="h4 fw-bold text-center mb-1">
              {page === "login" && (amharic ? "እንኳን ደህና መጡ" : "Welcome back")}
              {page === "register" && "Create an account"}
              {page === "verify" && "Verify your email"}
              {page === "reset" && "Reset password"}
            </h1>
            {page === "login" && (
              <p className="text-body-secondary small text-center mb-4">
                {amharic
                  ? "ቤቶችን ለማስቀመጥ እና ባለቤቶችን ለማግኘት ይግቡ።"
                  : "Log in to save homes and contact owners."}
              </p>
            )}

            {message && (
              <div ref={messageRef} className="alert alert-info small py-2 mb-3" role="alert">
                {message}
              </div>
            )}

            {page === "register" && (
              <form onSubmit={handleRegister}>
                <p className="form-text mb-3">
                  Public registration is for buyers only. Owner, agent, and admin accounts are created by the administrator.
                </p>
                <div className="mb-3">
                  <label className="form-label fw-semibold" htmlFor="reg-name">Full name</label>
                  <input id="reg-name" className="form-control" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold" htmlFor="registration-username">Username</label>
                  <input
                    id="registration-username"
                    type="text"
                    className="form-control"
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
                <div className="mb-3">
                  <label className="form-label fw-semibold" htmlFor="registration-phone">Phone number</label>
                  <input
                    id="registration-phone"
                    type="tel"
                    className="form-control"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                    placeholder="+251 911 000 000"
                    pattern="\+?[0-9\s().-]{7,25}"
                    title="Enter a phone number with 7 to 15 digits."
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold" htmlFor="reg-email">Email address</label>
                  <input id="reg-email" type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <div className="mb-2">
                  <label className="form-label fw-semibold" htmlFor="reg-password">Password</label>
                  <div className="input-group">
                    <input
                      id="reg-password"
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
                </div>
                <PasswordRequirements password={password} id="registration-password-requirements" />
                <div className="mb-3">
                  <label className="form-label fw-semibold" htmlFor="reg-confirm">Confirm password</label>
                  <div className="input-group">
                    <input
                      id="reg-confirm"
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
                </div>
                <button className="btn btn-success w-100 fw-semibold" type="submit" disabled={loading}>
                  {loading ? "Creating account..." : "Create Account"}
                </button>
              </form>
            )}

            {page === "verify" && (
              <div>
                <p className="text-body-secondary small">
                  {amharic
                    ? "የማረጋገጫ ሊንክ ወደ ኢሜይልዎ ልከናል። እባክዎ የገቢ መልዕክት ሳጥንዎን (Inbox) እና ስፓም ወይም ጃንክ አቃፊዎን (Spam/Junk) ይመልከቱ (ስፓም ውስጥ ከተገኘ 'Not Spam' ብለው ምልክት ያድርጉ)።"
                    : "We sent a verification link to your email. Please check your Inbox as well as your Spam or Junk folder (if found in Spam, mark it as 'Not Spam')."}
                </p>
                <div className="mb-3">
                  <label className="form-label fw-semibold" htmlFor="verify-email">
                    {amharic ? "ኢሜይል አድራሻ" : "Email address"}
                  </label>
                  <input id="verify-email" type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <button
                  type="button"
                  className="btn btn-outline-success w-100"
                  onClick={handleResendVerification}
                  disabled={loading}
                >
                  {loading
                    ? amharic
                      ? "በመላክ ላይ…"
                      : "Sending..."
                    : amharic
                      ? "የማረጋገጫ ሊንክ እንደገና ላክ"
                      : "Resend verification link"}
                </button>
              </div>
            )}

            {page === "reset" && (
              <form onSubmit={handleResetPassword}>
                <div className="mb-3">
                  <label className="form-label fw-semibold" htmlFor="reset-email">Email address</label>
                  <input id="reset-email" type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>

                {!resetCodeSent ? (
                  <button className="btn btn-success w-100 fw-semibold" type="submit" disabled={loading}>
                    {loading ? "Sending code..." : "Send reset code"}
                  </button>
                ) : (
                  <>
                    <p className="form-text">
                      Reset codes are sent only to active, verified accounts. If you have not verified your email yet, verify it first.
                    </p>
                    <button
                      type="button"
                      className="btn btn-link btn-sm w-100 mb-2"
                      onClick={handleResendResetCode}
                      disabled={loading}
                    >
                      Resend reset code
                    </button>
                    <div className="mb-3">
                      <label className="form-label fw-semibold" htmlFor="reset-code">Six-digit reset code</label>
                      <input
                        id="reset-code"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        className="form-control"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        required
                      />
                    </div>
                    <div className="mb-2">
                      <label className="form-label fw-semibold" htmlFor="reset-password">New password</label>
                      <input
                        id="reset-password"
                        type={showPassword ? "text" : "password"}
                        className="form-control"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        aria-describedby="reset-password-requirements"
                        minLength={8}
                        maxLength={72}
                        required
                      />
                    </div>
                    <PasswordRequirements password={password} id="reset-password-requirements" />
                    <div className="mb-3">
                      <label className="form-label fw-semibold" htmlFor="reset-confirm">Confirm new password</label>
                      <input
                        id="reset-confirm"
                        type={showConfirmPassword ? "text" : "password"}
                        className="form-control"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        minLength={8}
                        maxLength={72}
                        required
                      />
                    </div>
                    <button className="btn btn-success w-100 fw-semibold mb-2" type="submit" disabled={loading}>
                      {loading ? "Resetting..." : "Reset Password"}
                    </button>
                  </>
                )}

                <button
                  type="button"
                  className="btn btn-link btn-sm w-100 mt-1"
                  onClick={() => changePage("verify")}
                >
                  Verify email first
                </button>
              </form>
            )}

            {page === "login" && (
              <form onSubmit={handleLogin}>
                <div className="mb-3">
                  <label className="form-label fw-semibold" htmlFor="login-email">
                    {amharic ? "የተጠቃሚ ስም ወይም ኢሜይል" : "Username or email"}
                  </label>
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

                <div className="mb-3">
                  <div className="d-flex justify-content-between align-items-baseline mb-1">
                    <label className="form-label fw-semibold mb-0" htmlFor="login-password">
                      {amharic ? "የይለፍ ቃል" : "Password"}
                    </label>
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-decoration-none"
                      onClick={() => changePage("reset")}
                    >
                      {amharic ? "የይለፍ ቃል ረሱ?" : "Forgot password?"}
                    </button>
                  </div>
                  <div className="input-group">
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
                      className="btn btn-outline-secondary"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <HiEyeOff /> : <HiEye />}
                    </button>
                  </div>
                </div>

                <button className="btn btn-success w-100 fw-semibold py-2" type="submit" disabled={loading}>
                  {loading
                    ? amharic ? "በመግባት ላይ..." : "Logging in..."
                    : amharic ? "ግባ" : "Login"}
                </button>

                <p className="text-center small text-body-secondary mt-3 mb-0">
                  {amharic ? "አዲስ ነዎት?" : "New here?"}{" "}
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none align-baseline"
                    onClick={() => changePage("register")}
                  >
                    {amharic ? "መለያ ይፍጠሩ" : "Create an account"}
                  </button>
                </p>
              </form>
            )}
          </div>
        </section>
      </main>

      <footer className="text-center py-3 small text-white-50 border-top border-light border-opacity-10">
        © 2026 Dire Dawa University - Department of Computer Science
      </footer>
    </div>
  );
}
