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
    <nav className="navbar navbar-expand-lg navbar-dark shadow-sm sticky-top site-navbar">
      <div className="container-fluid px-3">
        <Link
          className="navbar-brand d-flex align-items-center me-auto gap-2"
          to="/"
        >
          <img
            src="/real-estate/hamdail-icon.png"
            alt="Hamdail Real Estate logo"
            className="site-navbar-logo"
          />

          <span className="fw-bold fs-5">Hamdail Real Estate</span>
        </Link>

        {/* Bootstrap JavaScript controls the mobile menu. */}
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarMenu"
          aria-controls="navbarMenu"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        {/* Navigation menu */}
        <div
          id="navbarMenu"
          className="collapse navbar-collapse justify-content-end"
        >
          <ul className="navbar-nav align-items-lg-center gap-lg-3 ">
            <li className="nav-item">
              <ThemeToggle className="site-theme-toggle" />
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/">
                {copy.home}
              </Link>
            </li>

            <li className="nav-item">
              <Link className="nav-link" to="/properties">
                {copy.properties}
              </Link>
            </li>

            <li className="nav-item">
              <Link className="nav-link" to="/contact">
                {copy.contact}
              </Link>
            </li>

            <li className="nav-item">
              <label className="navbar-language">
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
            </li>

            <li className="nav-item">
              <Link
                className="btn navbar-list-property"
                to="/add-property"
              >
                {copy.list}
              </Link>
            </li>

            {user ? (
              <>
                <li className="nav-item">
                  <Link className="nav-link" to="/profile">
                    {user.name || copy.profile}
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link" to={dashboardPath}>
                    {copy.dashboard}
                  </Link>
                </li>
                <li className="nav-item">
                  <button
                    className="btn btn-link nav-link"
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
              <li className="nav-item border-start ps-lg-3 ms-lg-2">
                <Link
                  className="nav-link d-flex align-items-center gap-2"
                  to="/login"
                >
                  <HiUserCircle className="fs-4" />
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
