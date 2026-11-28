import { Link, useNavigate } from "react-router-dom";
import { HiUserCircle } from "react-icons/hi";
import { useAuth } from "../../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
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
              <Link className="nav-link" to="/">
                Home
              </Link>
            </li>

            <li className="nav-item">
              <Link className="nav-link" to="/properties">
                Properties
              </Link>
            </li>

            <li className="nav-item">
              <Link className="nav-link" to="/contact">
                Contact
              </Link>
            </li>

            {user ? (
              <>
                <li className="nav-item">
                  <Link className="nav-link" to="/profile">
                    {user.name || "My profile"}
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link" to={dashboardPath}>
                    Dashboard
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
                    Sign out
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
                  Login
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}
