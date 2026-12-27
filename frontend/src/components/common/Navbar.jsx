import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { HiUserCircle } from "react-icons/hi";
import { HiOutlineBars3, HiOutlineXMark } from "react-icons/hi2";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import ThemeToggle from "./ThemeToggle";
import ProfileDropdown from "./ProfileDropdown";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const copy =
    language === "am"
      ? {
          home: "መነሻ",
          properties: "ንብረቶች",
          contact: "አግኙን",
          list: "ንብረትዎን ያስመዝግቡ",
          login: "ግባ",
          dashboard: "ዳሽቦርድ",
          profile: "መገለጫ",
          signOut: "ውጣ",
          language: "ቋንቋ",
          menu: "ማውጫ",
          close: "ዝጋ",
        }
      : {
          home: "Home",
          properties: "Properties",
          contact: "Contact",
          list: "List your property",
          login: "Login",
          dashboard: "Dashboard",
          profile: "My Profile",
          signOut: "Sign out",
          language: "Language",
          menu: "Menu",
          close: "Close menu",
        };

  const dashboardPath =
    user?.role === "admin"
      ? "/admin-dashboard"
      : ["seller", "agent"].includes(user?.role)
        ? "/seller-dashboard"
        : user?.role === "buyer"
          ? "/buyer-dashboard"
          : "/properties";

  useEffect(() => {
    setDrawerOpen(false);
    document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  const handleSignOut = () => {
    setDrawerOpen(false);
    logout();
    navigate("/");
  };

  return (
    <>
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
            className="btn btn-outline-light btn-sm d-lg-none d-inline-flex align-items-center justify-content-center"
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label={copy.menu}
            aria-expanded={drawerOpen}
            aria-controls="publicMobileDrawer"
          >
            <HiOutlineBars3 size={22} aria-hidden="true" />
          </button>

          {/* Desktop navigation */}
          <div className="d-none d-lg-flex align-items-center gap-3">
            <ul className="navbar-nav align-items-center gap-3">
              <li className="nav-item">
                <Link className="nav-link fw-medium text-white" to="/">
                  {copy.home}
                </Link>
              </li>

              <li className="nav-item">
                <Link className="nav-link fw-medium text-white" to="/properties">
                  {copy.properties}
                </Link>
              </li>

              <li className="nav-item">
                <Link className="nav-link fw-medium text-white" to="/contact">
                  {copy.contact}
                </Link>
              </li>

              <li className="nav-item">
                <select
                  className="form-select form-select-sm bg-dark bg-opacity-25 text-white border-light border-opacity-25"
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                  aria-label={copy.language}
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

              <li className="nav-item ps-1">
                {user ? (
                  <ProfileDropdown variant="dark" />
                ) : (
                  <Link
                    className="btn btn-outline-light btn-sm d-inline-flex align-items-center gap-2"
                    to="/login"
                  >
                    <HiUserCircle className="fs-5" aria-hidden="true" />
                    {copy.login}
                  </Link>
                )}
              </li>
            </ul>
          </div>
        </div>
      </nav>

      {/* Compact mobile slide-out drawer */}
      {drawerOpen && (
        <div
          className="mobile-drawer-backdrop d-lg-none"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="publicMobileDrawer"
        className={`mobile-drawer-panel d-lg-none brand-surface text-white d-flex flex-column p-3${
          drawerOpen ? " open" : ""
        }`}
        aria-label={copy.menu}
        aria-hidden={!drawerOpen}
      >
        <div className="d-flex align-items-center justify-content-between pb-3 mb-3 border-bottom border-light border-opacity-10">
          <Link
            to="/"
            className="d-flex align-items-center gap-2 text-white text-decoration-none fw-bold"
            onClick={() => setDrawerOpen(false)}
          >
            <img
              src="/real-estate/hamdail-icon.png"
              alt=""
              width="30"
              height="30"
              className="rounded-circle object-fit-cover border border-light border-opacity-25"
            />
            <span>Hamdail</span>
          </Link>
          <button
            type="button"
            className="btn btn-link text-white p-1"
            onClick={() => setDrawerOpen(false)}
            aria-label={copy.close}
          >
            <HiOutlineXMark size={22} aria-hidden="true" />
          </button>
        </div>

        <nav className="nav nav-pills flex-column gap-1 sidebar-nav flex-grow-1">
          <Link
            className={`nav-link rounded-3 px-3 py-2 small${pathname === "/" ? " active" : ""}`}
            to="/"
            onClick={() => setDrawerOpen(false)}
          >
            {copy.home}
          </Link>
          <Link
            className={`nav-link rounded-3 px-3 py-2 small${pathname === "/properties" ? " active" : ""}`}
            to="/properties"
            onClick={() => setDrawerOpen(false)}
          >
            {copy.properties}
          </Link>
          <Link
            className={`nav-link rounded-3 px-3 py-2 small${pathname === "/contact" ? " active" : ""}`}
            to="/contact"
            onClick={() => setDrawerOpen(false)}
          >
            {copy.contact}
          </Link>
          {user && (
            <>
              <Link
                className="nav-link rounded-3 px-3 py-2 small"
                to={dashboardPath}
                onClick={() => setDrawerOpen(false)}
              >
                {copy.dashboard}
              </Link>
              <Link
                className="nav-link rounded-3 px-3 py-2 small"
                to="/profile"
                onClick={() => setDrawerOpen(false)}
              >
                {copy.profile}
              </Link>
            </>
          )}
        </nav>

        <div className="d-flex flex-column gap-2 pt-3 mt-3 border-top border-light border-opacity-10">
          <Link
            className="btn btn-warning btn-sm fw-bold text-dark w-100"
            to="/add-property"
            onClick={() => setDrawerOpen(false)}
          >
            {copy.list}
          </Link>

          <div className="d-flex align-items-center gap-2">
            <ThemeToggle />
            <select
              className="form-select form-select-sm bg-dark bg-opacity-25 text-white border-light border-opacity-25 flex-grow-1"
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              aria-label={copy.language}
            >
              <option value="en" className="text-dark">EN</option>
              <option value="am" className="text-dark">አማርኛ</option>
            </select>
          </div>

          {user ? (
            <button
              type="button"
              className="btn btn-outline-light btn-sm w-100"
              onClick={handleSignOut}
            >
              {copy.signOut}
            </button>
          ) : (
            <Link
              className="btn btn-outline-light btn-sm w-100 d-inline-flex align-items-center justify-content-center gap-2"
              to="/login"
              onClick={() => setDrawerOpen(false)}
            >
              <HiUserCircle className="fs-5" aria-hidden="true" />
              {copy.login}
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}
