import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { HiOutlineArrowDownTray } from "react-icons/hi2";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { API_URL } from "../../api";

export default function AdminUsers() {
  const { token } = useAuth();
  const { language } = useLanguage();
  const am = language === "am";
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get("search") || "");
  const [openFilter, setOpenFilter] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [agentForm, setAgentForm] = useState({ name: "", email: "", phone: "" });
  const [creatingAgent, setCreatingAgent] = useState(false);
  const filterRef = useRef(null);

  useEffect(() => {
    const query = searchParams.get("search");
    if (query !== null) setSearchTerm(query);
  }, [searchParams]);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const response = await fetch(`${API_URL}/api/admin/users`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Unable to load users.");
        setUsers(result.users || []);
      } catch (loadError) {
        setError(loadError.message || "Unable to connect to the user service.");
      } finally {
        setLoading(false);
      }
    };
    if (token) loadUsers();
    else {
      setError("Sign in as an admin to manage users.");
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setOpenFilter(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      const search = searchTerm.toLowerCase();
      const matchesSearch =
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search) ||
        String(user.phone || "").toLowerCase().includes(search);
      return matchesRole && matchesSearch;
    });
  }, [users, roleFilter, searchTerm]);

  const toggleStatus = async (user) => {
    setError("");
    setNotice("");
    const status = user.status === "active" ? "inactive" : "active";
    try {
      const response = await fetch(
        `${API_URL}/api/admin/users/${encodeURIComponent(user._id || user.id)}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to update user.");
      setUsers((current) => current.map((item) => (item._id === user._id ? result.user : item)));
      setNotice("User status updated.");
    } catch (updateError) {
      setError(updateError.message || "Unable to update user.");
    }
  };

  const deleteUser = async (user) => {
    if (!window.confirm(`Remove ${user.name}? Users who own listings cannot be deleted.`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        `${API_URL}/api/admin/users/${encodeURIComponent(user._id || user.id)}`,
        { method: "DELETE", headers: { Authorization: `Bearer ${token}` } },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to delete user.");
      setUsers((current) =>
        current.filter((item) => (item._id || item.id) !== (user._id || user.id)),
      );
      setNotice("User deleted.");
    } catch (deleteError) {
      setError(deleteError.message || "Unable to delete user.");
    }
  };

  const createAgent = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setCreatingAgent(true);
    try {
      const response = await fetch(`${API_URL}/api/admin/users/agents`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(agentForm),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to create agent account.");
      setUsers((current) => [result.user, ...current]);
      setAgentForm({ name: "", email: "", phone: "" });
      setNotice(result.message || "Agent account created.");
    } catch (createError) {
      setError(createError.message || "Unable to create agent account.");
    } finally {
      setCreatingAgent(false);
    }
  };

  const roleLabel = (role) => {
    if (role === "seller") return "Owner";
    return role.charAt(0).toUpperCase() + role.slice(1);
  };

  const exportCsv = () => {
    const escapeCsv = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const headers = ["ID", "Name", "Email", "Phone", "Role", "Status", "Created At"];
    const rows = filteredUsers.map((u) => [
      u._id || u.id,
      u.name,
      u.email,
      u.phone || "",
      u.role,
      u.status,
      u.createdAt || "",
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hamdail_users.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container-fluid py-4 px-3 px-lg-4">
      <div className="mx-auto" style={{ maxWidth: 1320 }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-1">{am ? "ተጠቃሚዎችን አስተዳድር" : "Manage Users"}</h1>
            <p className="text-body-secondary mb-0">
              {am
                ? "የሃምዳይል ሪል እስቴት ተጠቃሚ መለያዎችን ይመልከቱ እና ያስተዳድሩ።"
                : "View and manage Hamdail Real Estate user accounts."}
            </p>
          </div>
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-success btn-sm"
              onClick={exportCsv}
              disabled={filteredUsers.length === 0}
            >
              <HiOutlineArrowDownTray className="me-1" aria-hidden="true" />
              {am ? "CSV አውርድ" : "Export CSV"}
            </button>
            <span className="badge rounded-pill bg-body-secondary text-body border fs-6 px-3 py-2">
              {filteredUsers.length} {am ? "ተጠቃሚዎች" : "users"}
            </span>
          </div>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {notice && <div className="alert alert-success">{notice}</div>}

        <form className="card border shadow-sm rounded-4 mb-4" onSubmit={createAgent}>
          <div className="card-body p-4">
            <h2 className="h5 fw-bold mb-1">Add an employee agent</h2>
            <p className="text-body-secondary small mb-3">
              Only admins can create agent accounts. After creation, the agent can use Forgot password to set their own password.
            </p>
            <div className="row g-3">
              <div className="col-12 col-md-4">
                <label className="form-label fw-semibold" htmlFor="agent-name">Name</label>
                <input
                  id="agent-name"
                  className="form-control"
                  value={agentForm.name}
                  onChange={(event) => setAgentForm({ ...agentForm, name: event.target.value })}
                  maxLength={120}
                  required
                />
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label fw-semibold" htmlFor="agent-email">Email</label>
                <input
                  id="agent-email"
                  type="email"
                  className="form-control"
                  value={agentForm.email}
                  onChange={(event) => setAgentForm({ ...agentForm, email: event.target.value })}
                  maxLength={254}
                  required
                />
              </div>
              <div className="col-12 col-md-3">
                <label className="form-label fw-semibold" htmlFor="agent-phone">Phone (optional)</label>
                <input
                  id="agent-phone"
                  type="tel"
                  inputMode="numeric"
                  className="form-control"
                  placeholder="0911223344"
                  maxLength={10}
                  pattern="0[79][0-9]{8}"
                  title="Enter a valid 10-digit Ethiopian phone number starting with 09 or 07."
                  value={agentForm.phone}
                  onChange={(event) =>
                    setAgentForm({
                      ...agentForm,
                      phone: event.target.value.replace(/\D/g, "").slice(0, 10),
                    })
                  }
                />
                {agentForm.phone && !/^0[79]\d{8}$/.test(agentForm.phone) && (
                  <div className="text-danger small mt-1">
                    Enter a valid 10-digit Ethiopian phone number starting with 09 or 07.
                  </div>
                )}
              </div>
              <div className="col-12 col-md-1 d-flex align-items-end">
                <button className="btn btn-success w-100" disabled={creatingAgent}>
                  {creatingAgent ? "..." : "Add"}
                </button>
              </div>
            </div>
          </div>
        </form>

        <div className="card border shadow-sm rounded-4 overflow-hidden">
          <div className="card-body p-4">
            <div className="row g-3 align-items-center mb-3">
              <div className="col-12 col-md">
                <input
                  type="search"
                  className="form-control"
                  placeholder="Search name, email, or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  aria-label="Search users"
                />
              </div>

              <div className="col-12 col-md-auto" ref={filterRef}>
                <div className="dropdown">
                  <button
                    type="button"
                    className="btn btn-outline-secondary dropdown-toggle w-100"
                    onClick={() => setOpenFilter((open) => !open)}
                    aria-expanded={openFilter}
                  >
                    Role: {roleLabel(roleFilter)}
                  </button>

                  {openFilter && (
                    <div className="dropdown-menu show position-absolute end-0 shadow-sm">
                      {["all", "buyer", "seller", "agent", "admin"].map((role) => (
                        <button
                          type="button"
                          className={`dropdown-item ${roleFilter === role ? "active" : ""}`}
                          key={role}
                          onClick={() => {
                            setRoleFilter(role);
                            setOpenFilter(false);
                          }}
                        >
                          {roleLabel(role)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table align-middle table-hover mb-0">
                <thead className="bg-body-tertiary">
                  <tr>
                    <th scope="col">User Info</th>
                    <th scope="col">Role</th>
                    <th scope="col">Contact Details</th>
                    <th scope="col">Account Status</th>
                    <th scope="col" className="text-end">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => (
                      <tr key={user._id || user.id}>
                        <td>
                          <div className="fw-semibold">{user.name}</div>
                          <small className="text-body-secondary">ID: {user._id || user.id}</small>
                        </td>
                        <td>
                          <span className="badge rounded-pill bg-body-secondary text-body border">
                            {roleLabel(user.role)}
                          </span>
                        </td>
                        <td>
                          <div>{user.email}</div>
                          <small className="text-body-secondary">{user.phone}</small>
                        </td>
                        <td>
                          <span
                            className={`badge rounded-pill ${
                              user.status === "active"
                                ? "bg-success-subtle text-success-emphasis"
                                : "bg-secondary-subtle text-secondary-emphasis"
                            }`}
                          >
                            {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                          </span>
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-2">
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                user.status === "active" ? "btn-outline-warning" : "btn-outline-success"
                              }`}
                              onClick={() => toggleStatus(user)}
                            >
                              {user.status === "active" ? "Deactivate" : "Activate"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => deleteUser(user)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="text-center text-body-secondary py-5">
                        {loading ? "Loading users..." : "No users match your search or selected role."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
