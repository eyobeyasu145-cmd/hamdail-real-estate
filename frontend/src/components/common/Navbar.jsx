import { Link, useNavigate } from "react-router-dom";
import { HiUserCircle } from "react-icons/hi";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import ThemeToggle from "./ThemeToggle";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const copy = language === "am"
    ? {
        home: "መነሻ",
        properties: "ንብረቶች",
        contact: "አግኙን",
        list: "ንብረትዎን ያስመዝግቡ",
        login: "ግባ",
        profile: "መገለጫ",
        dashboard: "ዳሽቦርድ",
        signOut: "ውጣ",
      }
    : {
        home: "Home",
        properties: "Properties",
        contact: "Contact",
        list: "List your property",
        login: "Login",
        profile: "My profile",
        dashboard: "Dashboard",
        signOut: "Sign out",
      };
  const dashboardPath =
    user?.role === "admin"
      ? "/admin-dashboard"
      : ["seller", "agent"].includes(user?.role)
        ? "/seller-dashboard"
        : user?.role === "buyer"
          ? "/buyer-dashboard"
          : "/properties";

  return (
    <nav className="navbar navbar-expand-lg navbar-dark brand-surface shadow-sm sticky-top border-bottom border-light border-opacity-10 py-2">
      <div className="container-fluid px-3 px-lg-4">
        <Link
          className="navbar-brand d-flex align-items-center gap-2 me-auto"
          to="/"
        >
          <img
            src="/real-estate/hamdail-icon.png"
            alt="Hamdail Real Estate logo"
            width="34"
            height="34"
            className="rounded-circle object-fit-cover border border-light border-opacity-25"
          />
          <span className="fw-bold fs-5">Hamdail Real Estate</span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarMenu"
          aria-controls="navbarMenu"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div
          id="navbarMenu"
          className="collapse navbar-collapse justify-content-end"
        >
          <ul className="navbar-nav align-items-lg-center gap-2 gap-lg-3 pt-3 pt-lg-0">
            <li className="nav-item">
              <Link className="nav-link fw-medium" to="/">
                {copy.home}
              </Link>
            </li>

            <li className="nav-item">
              <Link className="nav-link fw-medium" to="/properties">
                {copy.properties}
              </Link>
            </li>

            <li className="nav-item">
              <Link className="nav-link fw-medium" to="/contact">
                {copy.contact}
              </Link>
            </li>

            <li className="nav-item">
              <select
                className="form-select form-select-sm bg-dark bg-opacity-25 text-white border-light border-opacity-25"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                aria-label="Language"
              >
                <option value="en" className="text-dark">EN</option>
                <option value="am" className="text-dark">አማርኛ</option>
              </select>
            </li>

            <li className="nav-item">
              <ThemeToggle />
            </li>

            <li className="nav-item">
              <Link
                className="btn btn-warning btn-sm fw-bold text-dark text-nowrap"
                to="/add-property"
              >
                {copy.list}
              </Link>
            </li>

            {user ? (
              <>
                <li className="nav-item ps-lg-2">
                  <Link className="nav-link fw-medium" to="/profile">
                    {user.name || copy.profile}
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link fw-medium" to={dashboardPath}>
                    {copy.dashboard}
                  </Link>
                </li>
                <li className="nav-item">
                  <button
                    className="btn btn-outline-light btn-sm"
                    type="button"
                    onClick={() => {
                      logout();
                      navigate("/");
                    }}
                  >
                    {copy.signOut}
                  </button>
                </li>
              </>
            ) : (
              <li className="nav-item ps-lg-2 pt-2 pt-lg-0">
                <Link
                  className="btn btn-outline-light btn-sm d-inline-flex align-items-center gap-2"
                  to="/login"
                >
                  <HiUserCircle className="fs-5" />
                  {copy.login}
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}
