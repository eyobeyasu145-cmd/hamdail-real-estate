import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  HiOutlineArrowDownTray,
  HiOutlineArrowPath,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineBanknotes,
  HiOutlineBuildingOffice2,
  HiOutlineCheckCircle,
  HiOutlineClock,
  HiOutlineEye,
  HiOutlineMagnifyingGlass,
  HiOutlinePencilSquare,
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineUserGroup,
} from "react-icons/hi2";

const formatPrice = (price) => {
  const amount = Number(price);
  if (!Number.isFinite(amount)) return "—";
  return `ETB ${amount.toLocaleString("en-ET")}`;
};

const getLocation = (property) => {
  const area = property.area || property.locality || "";
  const city = property.city || "";
  return [area, city].filter(Boolean).join(", ") || "—";
};

const getStatusClass = (status) => {
  switch ((status || "").toLowerCase()) {
    case "sale":
    case "rent":
    case "active":
      return "bg-success-subtle text-success-emphasis";
    case "sold":
    case "rented":
      return "bg-primary-subtle text-primary-emphasis";
    case "pending":
      return "bg-warning-subtle text-warning-emphasis";
    default:
      return "bg-secondary-subtle text-secondary-emphasis";
  }
};

export default function SellerDashboard({ isAdmin = false }) {
  const { user, token } = useAuth();
  const { language } = useLanguage();
  const am = language === "am";

  const copy = am
    ? {
        adminTitle: "የንብረት አስተዳደር",
        agentTitle: "የወኪል ዳሽቦርድ",
        ownerTitle: "የንብረት ባለቤት ዳሽቦርድ",
        adminSubtitle: "ሁሉንም የንብረት ማስታወቂያዎች ይገምግሙ እና ያስተዳድሩ።",
        ownerSubtitle: "በድሬዳዋ ያሉትን ንብረቶችዎን ያስተዳድሩ።",
        refresh: "አድስ",
        exportCsv: "CSV አውርድ",
        addProperty: "ንብረት ጨምር",
        loading: "ዳሽቦርድ በመጫን ላይ…",
        errorHeading: "ችግር ተፈጥሯል",
        tryAgain: "እንደገና ሞክር",
        totalListings: "ጠቅላላ ንብረቶች",
        activeListings: "ንቁ ማስታወቂያዎች",
        pendingApproval: "ማጽደቅ የሚጠባበቁ",
        totalViews: "ጠቅላላ እይታዎች",
        totalEarnings: "ጠቅላላ ገቢ",
        soldRented: "የተሸጡ / የተከራዩ",
        activeLeads: "ንቁ ጥያቄዎች",
        allProperties: "ሁሉም ንብረቶች",
        yourProperties: "የእርስዎ ንብረቶች",
        showing: "በማሳየት ላይ",
        of: "ከ",
        listings: "ንብረቶች",
        searchPlaceholder: "ንብረቶችን ፈልግ…",
        allStatuses: "ሁሉም ሁኔታዎች",
        forSale: "ለሽያጭ",
        forRent: "ለኪራይ",
        active: "ንቁ",
        sold: "ተሽጧል",
        rented: "ተከራይቷል",
        pending: "በመጠባበቅ ላይ",
        noListingsTitle: "እስካሁን ምንም ንብረት የለም",
        noMatchTitle: "ከፍለጋዎ ጋር የሚዛመድ ንብረት የለም",
        noListingsDesc: "ማስታወቂያዎችዎን ለማስተዳደር የመጀመሪያ ንብረትዎን ያክሉ።",
        noMatchDesc: "ሌላ የፍለጋ ቃል ይሞክሩ ወይም ማጣሪያውን ይቀይሩ።",
        addFirst: "የመጀመሪያ ንብረት ያክሉ",
        colProperty: "ንብረት",
        colLocation: "አድራሻ",
        colType: "አይነት",
        colPrice: "ዋጋ",
        colStatus: "ሁኔታ",
        colViews: "እይታዎች",
        colActions: "እርምጃዎች",
        approved: "ጸድቋል",
        needsReview: "ግምገማ ያስፈልጋል",
        approve: "አጽድቅ",
        unpublish: "አትታይ",
        viewListing: "ይመልከቱ",
        edit: "አርትዕ",
        delete: "ሰርዝ",
        history: "ታሪክ",
        untitled: "ስም የሌለው ንብረት",
        deletedMsg: "ንብረቱ በተሳካ ሁኔታ ተሰርዟል።",
        verifiedMsg: "ንብረቱ ጸድቋል።",
        unpublishedMsg: "ንብረቱ ከመታየት ታግዷል።",
        viewPayments: "የክፍያ ታሪክ ይመልከቱ",
        quickActions: "ፈጣን እርምጃዎች",
      }
    : {
        adminTitle: "Property Management",
        agentTitle: "Agent Dashboard",
        ownerTitle: "Property Owner Dashboard",
        adminSubtitle: "Review and manage all property listings.",
        ownerSubtitle: "Manage your property listings in Dire Dawa.",
        refresh: "Refresh",
        exportCsv: "Export CSV",
        addProperty: "Add Property",
        loading: "Loading dashboard...",
        errorHeading: "Something went wrong",
        tryAgain: "Try again",
        totalListings: "Total Listings",
        activeListings: "Active Listings",
        pendingApproval: "Pending Approval",
        totalViews: "Total Views",
        totalEarnings: "Total Earnings",
        soldRented: "Sold / Rented",
        activeLeads: "Active Leads",
        allProperties: "All Properties",
        yourProperties: "Your Properties",
        showing: "Showing",
        of: "of",
        listings: "listings",
        searchPlaceholder: "Search properties...",
        allStatuses: "All statuses",
        forSale: "For sale",
        forRent: "For rent",
        active: "Active",
        sold: "Sold",
        rented: "Rented",
        pending: "Pending",
        noListingsTitle: "You have no property listings yet",
        noMatchTitle: "No properties match your search",
        noListingsDesc: "Add your first property to start managing your listings.",
        noMatchDesc: "Try another search term or change the status filter.",
        addFirst: "Add your first property",
        colProperty: "Property",
        colLocation: "Location",
        colType: "Type",
        colPrice: "Price",
        colStatus: "Status",
        colViews: "Views",
        colActions: "Actions",
        approved: "Approved",
        needsReview: "Needs review",
        approve: "Approve",
        unpublish: "Unpublish",
        viewListing: "View listing",
        edit: "Edit",
        delete: "Delete",
        history: "History",
        untitled: "Untitled property",
        deletedMsg: "Property deleted successfully.",
        verifiedMsg: "Listing verified.",
        unpublishedMsg: "Listing rejected/unpublished.",
        viewPayments: "View Payment History",
        quickActions: "Quick Actions",
      };

  const [properties, setProperties] = useState([]);
  const [earnings, setEarnings] = useState(0);
  const [stats, setStats] = useState({
    totalViews: 0,
    totalInquiries: 0,
    activeListings: 0,
    soldProperties: 0,
    pendingApproval: 0,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const getHeaders = useCallback(() => {
    const authToken = token || localStorage.getItem("token");
    return {
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    };
  }, [token]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotice("");

    try {
      const requests = [
        fetch(`${API_URL}/api/properties`, {
          method: "GET",
          headers: getHeaders(),
        }),
      ];
      if (!isAdmin) {
        requests.push(
          fetch(`${API_URL}/api/payments/history`, {
            method: "GET",
            headers: getHeaders(),
          }),
        );
      }

      const [propertiesRes, paymentsRes] = await Promise.allSettled(requests);
      if (propertiesRes.status !== "fulfilled" || !propertiesRes.value.ok) {
        const status = propertiesRes.status === "fulfilled" ? propertiesRes.value.status : "network";
        throw new Error(`Could not load properties (HTTP ${status}).`);
      }

      const result = await propertiesRes.value.json();
      const list = Array.isArray(result)
        ? result
        : Array.isArray(result.properties)
          ? result.properties
          : Array.isArray(result.data)
            ? result.data
            : [];

      setProperties(list);
      const calculatedStats = {
        totalViews: list.reduce((sum, p) => sum + (Number(p.views) || 0), 0),
        totalInquiries: list.reduce((sum, p) => sum + (Number(p.inquiriesCount ?? p.totalInquiries) || 0), 0),
        activeListings: list.filter((p) => ["sale", "rent", "active"].includes((p.status || "").toLowerCase())).length,
        soldProperties: list.filter((p) => ["sold", "rented"].includes((p.status || "").toLowerCase())).length,
        pendingApproval: list.filter((p) => !p.isVerified || String(p.status || "").toLowerCase() === "pending").length,
      };
      setStats({
        ...calculatedStats,
        ...(result.stats && typeof result.stats === "object" ? result.stats : {}),
      });

      if (!isAdmin && paymentsRes?.status === "fulfilled" && paymentsRes.value.ok) {
        const paymentResult = await paymentsRes.value.json();
        const total = (paymentResult.payments || [])
          .filter((p) => ["succeeded", "approved"].includes(String(p.status || "").toLowerCase()))
          .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        setEarnings(total);
      }
    } catch (err) {
      setError(err.message || "Could not connect to the server.");
      setProperties([]);
      setStats({ totalViews: 0, totalInquiries: 0, activeListings: 0, soldProperties: 0, pendingApproval: 0 });
    } finally {
      setLoading(false);
    }
  }, [getHeaders, isAdmin]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const filteredProperties = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();
    return properties
      .filter((property) => {
        const matchesSearch = [
          property.title,
          property.city,
          property.area,
          property.locality,
          property.propertyType,
          property.status,
        ].some((value) => String(value || "").toLowerCase().includes(search));
        const matchesStatus =
          statusFilter === "all" || String(property.status || "").toLowerCase() === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }, [properties, searchTerm, statusFilter]);

  const handleExport = () => {
    const headers = ["Title", "Location", "Type", "Price (ETB)", "Status", "Verified", "Views"];
    const escapeCsv = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = filteredProperties.map((property) => [
      property.title || "",
      getLocation(property),
      property.propertyType || "",
      property.price ?? "",
      property.status || "",
      property.isVerified ? "Yes" : "No",
      Number(property.views) || 0,
    ]);
    const csvContent = [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hamdail_property_listings.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (property) => {
    const id = property._id || property.id;
    if (!id) return;
    if (!window.confirm(`Delete "${property.title || copy.untitled}"? This cannot be undone.`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/api/properties/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
      if (!response.ok) throw new Error(`Delete failed (HTTP ${response.status}).`);
      setProperties((current) => current.filter((item) => (item._id || item.id) !== id));
      setNotice(copy.deletedMsg);
    } catch (err) {
      setError(err.message || "Could not delete this property.");
    }
  };

  const handleVerification = async (property) => {
    const id = property._id || property.id;
    if (!id) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/api/properties/${encodeURIComponent(id)}/verification`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({
          decision: property.isVerified ? "reject" : "verify",
          reason: property.isVerified ? "Admin unpublished this listing." : "Verified through Hamdail review.",
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to update listing approval.");
      setProperties((current) => current.map((item) => ((item._id || item.id) === id ? result.property : item)));
      setNotice(property.isVerified ? copy.unpublishedMsg : copy.verifiedMsg);
    } catch (verificationError) {
      setError(verificationError.message || "Unable to update listing approval.");
    }
  };

  const statCards = isAdmin
    ? [
        { title: copy.totalViews, value: Number(stats.totalViews || 0).toLocaleString(), icon: HiOutlineEye },
        { title: copy.activeLeads, value: Number(stats.totalInquiries || 0).toLocaleString(), icon: HiOutlineUserGroup },
        { title: copy.activeListings, value: Number(stats.activeListings || 0).toLocaleString(), icon: HiOutlineBuildingOffice2 },
        { title: copy.soldRented, value: Number(stats.soldProperties || 0).toLocaleString(), icon: HiOutlineCheckCircle },
      ]
    : [
        { title: copy.totalListings, value: properties.length.toLocaleString(), icon: HiOutlineBuildingOffice2 },
        { title: copy.activeListings, value: Number(stats.activeListings || 0).toLocaleString(), icon: HiOutlineCheckCircle },
        { title: copy.pendingApproval, value: Number(stats.pendingApproval || 0).toLocaleString(), icon: HiOutlineClock },
        { title: copy.totalViews, value: Number(stats.totalViews || 0).toLocaleString(), icon: HiOutlineEye },
        { title: copy.totalEarnings, value: formatPrice(earnings), icon: HiOutlineBanknotes },
      ];

  if (loading) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center py-5">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">{copy.loading}</span>
        </div>
        <p className="mt-3 text-body-secondary">{copy.loading}</p>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4 px-3 px-lg-4">
      <div className="mx-auto" style={{ maxWidth: 1320 }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-1">
              {isAdmin ? copy.adminTitle : user?.role === "agent" ? copy.agentTitle : copy.ownerTitle}
            </h1>
            <p className="text-body-secondary mb-0">
              {isAdmin ? copy.adminSubtitle : copy.ownerSubtitle}
            </p>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline-secondary" onClick={loadDashboard}>
              <HiOutlineArrowPath className="me-1" aria-hidden="true" /> {copy.refresh}
            </button>
            <button
              type="button"
              className="btn btn-outline-success"
              onClick={handleExport}
              disabled={filteredProperties.length === 0}
            >
              <HiOutlineArrowDownTray className="me-1" aria-hidden="true" /> {copy.exportCsv}
            </button>
            <Link to="/add-property" className="btn btn-success">
              <HiOutlinePlus className="me-1" aria-hidden="true" /> {copy.addProperty}
            </Link>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            <div className="fw-semibold">{copy.errorHeading}</div>
            <div>{error}</div>
            <button type="button" className="btn btn-sm btn-outline-danger mt-2" onClick={loadDashboard}>
              {copy.tryAgain}
            </button>
          </div>
        )}

        {notice && <div className="alert alert-success" role="status">{notice}</div>}

        <div className="row g-3 mb-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div className={`col-12 col-sm-6 ${isAdmin ? "col-xl-3" : "col-xl"}`} key={card.title}>
                <div className="card border shadow-sm rounded-4 h-100">
                  <div className="card-body d-flex align-items-center justify-content-between gap-2">
                    <div className="min-w-0">
                      <p className="text-body-secondary small mb-1">{card.title}</p>
                      <h2 className="h4 fw-bold mb-0 text-truncate">{card.value}</h2>
                    </div>
                    <div
                      className={`rounded-3 p-3 flex-shrink-0 ${
                        isAdmin ? "bg-success-subtle text-success" : "bg-warning-subtle text-warning-emphasis"
                      }`}
                      aria-hidden="true"
                    >
                      <Icon size={22} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {!isAdmin && (
          <div className="card border shadow-sm rounded-4 mb-4">
            <div className="card-body p-3 px-4 d-flex flex-wrap align-items-center gap-2">
              <span className="small fw-bold text-body-secondary me-2">{copy.quickActions}:</span>
              <Link to="/add-property" className="btn btn-sm btn-outline-success rounded-pill">
                + {copy.addProperty}
              </Link>
              <Link to="/payment-history" className="btn btn-sm btn-outline-secondary rounded-pill">
                {copy.viewPayments}
              </Link>
            </div>
          </div>
        )}

        <div className="card border shadow-sm rounded-4 overflow-hidden">
          <div className="card-header bg-transparent pt-4 px-4 pb-3 border-bottom">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <h2 className="h5 fw-bold mb-1">{isAdmin ? copy.allProperties : copy.yourProperties}</h2>
                <p className="text-body-secondary small mb-0">
                  {copy.showing} {filteredProperties.length} {copy.of} {properties.length} {copy.listings}
                </p>
              </div>
              <div className="d-flex flex-wrap gap-2">
                <div className="input-group" style={{ minWidth: 230 }}>
                  <span className="input-group-text bg-transparent">
                    <HiOutlineMagnifyingGlass aria-hidden="true" />
                  </span>
                  <input
                    type="search"
                    className="form-control"
                    placeholder={copy.searchPlaceholder}
                    aria-label={copy.searchPlaceholder}
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                  />
                </div>
                <select
                  className="form-select w-auto"
                  aria-label={copy.allStatuses}
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="all">{copy.allStatuses}</option>
                  <option value="sale">{copy.forSale}</option>
                  <option value="rent">{copy.forRent}</option>
                  <option value="active">{copy.active}</option>
                  <option value="sold">{copy.sold}</option>
                  <option value="rented">{copy.rented}</option>
                  <option value="pending">{copy.pending}</option>
                </select>
              </div>
            </div>
          </div>

          <div className="card-body p-0">
            {filteredProperties.length === 0 ? (
              <div className="text-center py-5 px-3">
                <HiOutlineBuildingOffice2 size={42} className="text-body-secondary mb-3" />
                <h3 className="h6 fw-bold">
                  {properties.length === 0 ? copy.noListingsTitle : copy.noMatchTitle}
                </h3>
                <p className="text-body-secondary mb-3">
                  {properties.length === 0 ? copy.noListingsDesc : copy.noMatchDesc}
                </p>
                {properties.length === 0 && (
                  <Link to="/add-property" className="btn btn-success">
                    <HiOutlinePlus className="me-1" aria-hidden="true" /> {copy.addFirst}
                  </Link>
                )}
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-group-divider bg-body-tertiary">
                    <tr>
                      <th className="px-4">{copy.colProperty}</th>
                      <th>{copy.colLocation}</th>
                      <th>{copy.colType}</th>
                      <th>{copy.colPrice}</th>
                      <th>{copy.colStatus}</th>
                      <th>{copy.colViews}</th>
                      <th className="text-end pe-4">{copy.colActions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProperties.map((property) => {
                      const id = property._id || property.id;
                      const image = Array.isArray(property.images) ? property.images[0] : property.images;
                      const isClosedListing = ["sold", "rented"].includes(String(property.status || "").toLowerCase());

                      return (
                        <tr key={id || property.title}>
                          <td className="px-4">
                            <div className="d-flex align-items-center gap-3">
                              {image ? (
                                <img
                                  src={image}
                                  alt={property.title || copy.untitled}
                                  className="rounded-3 object-fit-cover flex-shrink-0"
                                  style={{ width: 64, height: 50 }}
                                  onError={(e) => {
                                    e.currentTarget.src = "/real-estate/Real-estate.png";
                                  }}
                                />
                              ) : (
                                <div
                                  className="d-flex align-items-center justify-content-center bg-body-secondary rounded-3 flex-shrink-0 text-body-secondary"
                                  style={{ width: 64, height: 50 }}
                                >
                                  <HiOutlineBuildingOffice2 size={22} />
                                </div>
                              )}
                              <div>
                                <div className="fw-semibold">{property.title || copy.untitled}</div>
                                <small className="text-body-secondary">
                                  {property.bhk ? `${property.bhk} BHK` : ""}
                                  {property.areaSize ? ` · ${property.areaSize} m²` : ""}
                                </small>
                              </div>
                            </div>
                          </td>
                          <td>{getLocation(property)}</td>
                          <td className="text-capitalize">{property.propertyType || "—"}</td>
                          <td className="fw-semibold text-success">{formatPrice(property.price)}</td>
                          <td>
                            <span className={`badge rounded-pill ${getStatusClass(property.status)}`}>
                              {property.status || "—"}
                            </span>
                            <div>
                              <span
                                className={`badge mt-1 ${
                                  property.isVerified
                                    ? "bg-success-subtle text-success-emphasis"
                                    : "bg-warning-subtle text-warning-emphasis"
                                }`}
                              >
                                {property.isVerified ? copy.approved : copy.needsReview}
                              </span>
                            </div>
                          </td>
                          <td>{Number(property.views || 0).toLocaleString()}</td>
                          <td className="text-end pe-4">
                            <div className="d-inline-flex gap-2">
                              {id && (
                                <Link
                                  to={`/property/${id}`}
                                  className="btn btn-sm btn-outline-secondary"
                                  aria-label={copy.viewListing}
                                  title={copy.viewListing}
                                >
                                  <HiOutlineArrowTopRightOnSquare />
                                </Link>
                              )}
                              {isAdmin && (
                                <button
                                  type="button"
                                  className={`btn btn-sm ${property.isVerified ? "btn-outline-warning" : "btn-outline-success"}`}
                                  onClick={() => handleVerification(property)}
                                >
                                  {property.isVerified ? copy.unpublish : copy.approve}
                                </button>
                              )}
                              {!isClosedListing ? (
                                <>
                                  <Link
                                    to={id ? `/edit-property/${id}` : "#"}
                                    className={`btn btn-sm btn-outline-success ${id ? "" : "disabled"}`}
                                    aria-label={copy.edit}
                                    title={copy.edit}
                                  >
                                    <HiOutlinePencilSquare />
                                  </Link>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-danger"
                                    onClick={() => handleDelete(property)}
                                    aria-label={copy.delete}
                                    title={copy.delete}
                                  >
                                    <HiOutlineTrash />
                                  </button>
                                </>
                              ) : (
                                <span className="small text-body-secondary align-self-center">{copy.history}</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
