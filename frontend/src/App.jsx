import { useEffect } from "react";
import { Navigate, Routes, Route, useLocation } from "react-router-dom";

// Components
import Navbar from "./components/common/Navbar";
import DashboardLayout from "./components/DashboardLayout";

// Pages
import LandingPage from "./pages/shared/LandingPage";
import Properties from "./pages/shared/Properties";
import PropertyDetails from "./pages/shared/PropertyDetails";
import PaymentCheckout from "./pages/shared/PaymentCheckout";
import PaymentReturn from "./pages/shared/PaymentReturn";
import PaymentHistory from "./pages/shared/PaymentHistory";
import Contact from "./pages/shared/Contact";
import BuyerDashboard from "./pages/shared/BuyerDashboard";
import SellerDashboard from "./pages/seller/SellerDashboard";
import OwnerMaintenance from "./pages/seller/OwnerMaintenance";
import AddProperty from "./pages/seller/AddProperty";
import EditProperty from "./pages/seller/EditProperty";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminContacts from "./pages/admin/AdminContacts";
import AdminPayments from "./pages/admin/AdminPayments";
import AdminTenantWorkflows from "./pages/admin/AdminTenantWorkflows";
import Profile from "./pages/shared/Profile";
import Notifications from "./pages/shared/Notifications";
import { useAuth } from "./context/AuthContext";
import { useTranslation } from "./context/LanguageContext";

// Authentication
import Login from "./pages/auth/Login";

function RequireRole({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) {
    return (
      <Navigate
        to={
          user.role === "admin"
            ? "/admin-dashboard"
            : ["seller", "agent"].includes(user.role)
              ? "/seller-dashboard"
              : "/properties"
        }
        replace
      />
    );
  }
  return children;
}

function App() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const isDashboardUser = ["buyer", "seller", "agent", "admin"].includes(
    user?.role,
  );
  const isDashboardPath =
    /^\/(?:seller-dashboard|dashboard|my-properties|add-property|owner\/maintenance|edit-property(?:\/.*)?|admin-dashboard|admin(?:\/.*)?|admin-users)\/?$/.test(
      pathname,
    ) ||
    (isDashboardUser && ["/profile", "/contact", "/notifications"].includes(pathname)) ||
    (["buyer", "seller", "agent"].includes(user?.role) &&
      pathname === "/payment-history") ||
    (user?.role === "buyer" &&
      (pathname === "/buyer-dashboard" ||
        pathname === "/properties" ||
        /^\/property\/[^/]+\/?$/.test(pathname) ||
        /^\/payment\/checkout\/[^/]+\/?$/.test(pathname) ||
        pathname === "/payment/return"));
  const withDashboard = (page) => <DashboardLayout>{page}</DashboardLayout>;

  useEffect(() => {
    const titles = {
      "/": "Hamdail Real Estate | Buy, Sell & Rent Properties in Dire Dawa, Ethiopia",
      "/properties": "Properties for Sale & Rent in Dire Dawa | Hamdail Real Estate",
      "/contact": "Contact Us | Hamdail Real Estate",
      "/login": "Log In | Hamdail Real Estate",
      "/register": "Create an Account | Hamdail Real Estate",
      "/verify-email": "Verify Email | Hamdail Real Estate",
      "/reset-password": "Reset Password | Hamdail Real Estate",
      "/buyer-dashboard": "Tenant Dashboard | Hamdail Real Estate",
      "/seller-dashboard": "Owner Dashboard | Hamdail Real Estate",
      "/admin-dashboard": "Admin Dashboard | Hamdail Real Estate",
      "/profile": "My Profile | Hamdail Real Estate",
      "/notifications": "Notifications | Hamdail Real Estate",
    };

    if (titles[pathname]) {
      document.title = titles[pathname];
    } else if (!pathname.startsWith("/property/")) {
      document.title = "Hamdail Real Estate | Dire Dawa, Ethiopia";
    }
  }, [pathname]);

  return (
    <Routes>
      {/* Authentication pages - no Navbar */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Login />} />
      <Route path="/verify-email" element={<Login />} />
      <Route path="/reset-password" element={<Login />} />

      {/* Main website - with Navbar */}
      <Route
        path="/*"
        element={
          <div
            className={`d-flex flex-column bg-body-tertiary${isDashboardPath ? "" : " min-vh-100"}`}
          >
            {!isDashboardPath && <Navbar />}

            <main className="flex-grow-1">
              <Routes>
                {/* Home page */}
                <Route path="/" element={<LandingPage />} />

                {/* Property listings */}
                <Route
                  path="/properties"
                  element={
                    user?.role === "buyer" ? (
                      withDashboard(<Properties />)
                    ) : (
                      <Properties />
                    )
                  }
                />
                <Route
                  path="/buyer-dashboard"
                  element={
                    <RequireRole roles={["buyer"]}>
                      {withDashboard(<BuyerDashboard />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <RequireRole roles={["buyer", "seller", "agent", "admin"]}>
                      {withDashboard(<Notifications />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <RequireRole roles={["buyer", "seller", "agent", "admin"]}>
                      {isDashboardUser ? (
                        withDashboard(<Profile />)
                      ) : (
                        <Profile />
                      )}
                    </RequireRole>
                  }
                />

                {/* Property details */}
                <Route
                  path="/property/:id"
                  element={
                    user?.role === "buyer" ? (
                      withDashboard(<PropertyDetails />)
                    ) : (
                      <PropertyDetails />
                    )
                  }
                />
                <Route
                  path="/payment/return"
                  element={
                    <RequireRole roles={["buyer"]}>
                      {withDashboard(<PaymentReturn />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/payment/checkout/:id"
                  element={
                    <RequireRole roles={["buyer"]}>
                      {withDashboard(<PaymentCheckout />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/payment-history"
                  element={
                    <RequireRole roles={["buyer", "seller", "agent"]}>
                      {withDashboard(<PaymentHistory />)}
                    </RequireRole>
                  }
                />

                {/* Contact page */}
                <Route
                  path="/contact"
                  element={
                    isDashboardUser ? withDashboard(<Contact />) : <Contact />
                  }
                />

                {/* Seller dashboard */}
                <Route
                  path="/seller-dashboard"
                  element={
                    <RequireRole roles={["seller", "agent", "admin"]}>
                      {withDashboard(<SellerDashboard />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/dashboard"
                  element={
                    user?.role === "buyer" ? (
                      withDashboard(<BuyerDashboard />)
                    ) : (
                      <RequireRole roles={["seller", "agent", "admin"]}>
                        {withDashboard(<SellerDashboard />)}
                      </RequireRole>
                    )
                  }
                />
                <Route
                  path="/my-properties"
                  element={
                    <RequireRole roles={["seller", "agent", "admin"]}>
                      {withDashboard(<SellerDashboard />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/properties"
                  element={
                    <RequireRole roles={["admin"]}>
                      {withDashboard(<SellerDashboard isAdmin />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/owner/maintenance"
                  element={
                    <RequireRole roles={["seller", "agent", "admin"]}>
                      {withDashboard(<OwnerMaintenance />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/add-property"
                  element={
                    <RequireRole roles={["seller", "agent", "admin"]}>
                      {withDashboard(<AddProperty />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/edit-property/:id"
                  element={
                    <RequireRole roles={["seller", "agent", "admin"]}>
                      {withDashboard(<EditProperty />)}
                    </RequireRole>
                  }
                />

                {/* Admin pages */}
                <Route
                  path="/admin-dashboard"
                  element={
                    <RequireRole roles={["admin"]}>
                      {withDashboard(<AdminDashboard />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <RequireRole roles={["admin"]}>
                      {withDashboard(<AdminUsers />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin-users"
                  element={
                    <RequireRole roles={["admin"]}>
                      {withDashboard(<AdminUsers />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/contacts"
                  element={
                    <RequireRole roles={["admin"]}>
                      {withDashboard(<AdminContacts />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/payments"
                  element={
                    <RequireRole roles={["admin"]}>
                      {withDashboard(<AdminPayments />)}
                    </RequireRole>
                  }
                />
                <Route
                  path="/admin/tenant-requests"
                  element={
                    <RequireRole roles={["admin"]}>
                      {withDashboard(<AdminTenantWorkflows />)}
                    </RequireRole>
                  }
                />

                {/* Unknown page */}
                <Route
                  path="*"
                  element={
                    <div className="container py-5 text-center">
                      <h1 className="display-5 fw-bold">Page Not Found</h1>
                      <p className="text-body-secondary">
                        The page you're looking for doesn't exist or is still
                        under construction.
                      </p>
                    </div>
                  }
                />
              </Routes>
            </main>

            {!isDashboardPath && (
              <footer className="bg-body border-top text-center py-4 mt-auto">
                <small className="text-body-secondary">
                  {t("footer.copyright")}
                </small>
              </footer>
            )}
          </div>
        }
      />
    </Routes>
  );
}

export default App;
