import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  HiOfficeBuilding,
  HiHome,
  HiShieldCheck,
  HiLightningBolt,
  HiCurrencyDollar,
  HiVideoCamera,
  HiArrowRight,
  HiSearch,
} from "react-icons/hi";
import PropertyCard from "../../components/common/PropertyCard";
import { useLanguage } from "../../context/LanguageContext";
import { API_URL } from "../../api";

const categories = [
  { name: "Modern Flats", am: "ዘመናዊ አፓርትመንት", type: "flat", icon: HiOfficeBuilding },
  { name: "Luxury Villas", am: "የቅንጦት ቪላ", type: "villa", icon: HiHome },
  { name: "Penthouse", am: "ፔንትሀውስ", type: "penthouse", icon: HiOfficeBuilding },
  { name: "Commercial", am: "የንግድ ንብረት", type: "commercial", icon: HiOfficeBuilding },
];

const features = [
  {
    title: "Verified Trust",
    amTitle: "የተረጋገጠ እምነት",
    desc: "Listings checked for ownership, condition, and legality.",
    amDesc: "ባለቤትነት፣ ሁኔታ እና ህጋዊነት የተረጋገጡ ንብረቶች።",
    icon: HiShieldCheck,
  },
  {
    title: "Smart Search",
    amTitle: "ብልህ ፍለጋ",
    desc: "Find properties that match your preferences.",
    amDesc: "ከምርጫዎችዎ ጋር የሚገጣጠሙ ንብረቶችን ያግኙ።",
    icon: HiLightningBolt,
  },
  {
    title: "Best Value",
    amTitle: "ምርጥ ዋጋ",
    desc: "Explore competitive prices and direct-owner listings.",
    amDesc: "ተወዳዳሪ ዋጋዎችን እና ከባለቤት ቀጥታ ንብረቶችን ያስሱ።",
    icon: HiCurrencyDollar,
  },
  {
    title: "Virtual Tours",
    amTitle: "ምናባዊ ጉብኝት",
    desc: "Explore properties from the comfort of your home.",
    amDesc: "ከቤትዎ በመቀመጥ ንብረቶችን ያስሱ።",
    icon: HiVideoCamera,
  },
];

function LandingPage() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const amharic = language === "am";
  const copy = amharic
    ? {
        eyebrow: "ቤትዎን የሚያገኙበት የተሻለ መንገድ",
        title: "ቤትዎን ያግኙ",
        location: "በድሬዳዋ",
        lead: "ለሽያጭም ለኪራይም በድሬዳዋ ያሉ ቤቶችን በአንድ ቦታ ያግኙ።",
        buy: "ግዛ",
        rent: "ተከራይ",
        searchPlaceholder: "በድሬዳዋ የጎረቤት ስም ይፈልጉ",
        allTypes: "ሁሉም ዓይነቶች",
        search: "ፈልግ",
        popular: "ታዋቂ፦",
        browseCategory: "በዓይነት ያስሱ",
        featured: "ተለይተው የቀረቡ ንብረቶች",
        viewAll: "ሁሉንም ይመልከቱ",
        why: "ለምን ሀምዳይል ሪል እስቴት?",
        ready: "ቤትዎን ለማግኘት ዝግጁ ነዎት?",
        readyText: "ንብረቶችን ያስሱ እና ቀጣዩን ቤትዎን ያግኙ።",
        browse: "ንብረቶችን ይመልከቱ",
        noListings: "እስካሁን የተለጠፈ ንብረት የለም።",
        listings: "ዝርዝሮች",
        trust: [
          ["የተረጋገጡ ንብረቶች", "እያንዳንዱ ቤት ተፈትሷል"],
          ["ቀጥተኛ ባለቤት ግንኙነት", "በWhatsApp ወይም Telegram"],
          ["ነፃ ዳሰሳ", "ዋጋዎች በብር"],
        ],
      }
    : {
        eyebrow: "A better way to find your place",
        title: "Find Your Home",
        location: "in Dire Dawa",
        lead: "Browse homes for sale and rent across Dire Dawa, all in one place.",
        buy: "Buy",
        rent: "Rent",
        searchPlaceholder: "Search by neighborhood in Dire Dawa",
        allTypes: "All types",
        search: "Search",
        popular: "Popular:",
        browseCategory: "Browse by Category",
        featured: "Featured Properties",
        viewAll: "View All",
        why: "Why Choose Hamdail Real Estate?",
        ready: "Ready to Find Your Home?",
        readyText: "Explore properties and discover your next home.",
        browse: "Browse Properties",
        noListings: "No property listings are available yet.",
        listings: "listings",
        trust: [
          ["Verified listings", "Every home checked"],
          ["Direct owner contact", "Call, WhatsApp, or Telegram"],
          ["Free to browse", "Prices clearly in ETB"],
        ],
      };

  const [location, setLocation] = useState("");
  const [listingStatus, setListingStatus] = useState("sale");
  const [propertyType, setPropertyType] = useState("");
  const [properties, setProperties] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/api/properties`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Unable to load properties.");
        setProperties(result.properties || []);
      })
      .catch((loadError) => {
        setError(loadError.message || "Unable to connect to the property service.");
      });
  }, []);

  const featured = properties.slice(0, 3);
  const search = (e) => {
    e.preventDefault();
    const params = new URLSearchParams({ status: listingStatus });
    if (location.trim()) params.set("location", location.trim());
    if (propertyType) params.set("propertyType", propertyType);
    navigate(`/properties?${params.toString()}`);
  };

  return (
    <div className="bg-body-tertiary">
      {/* Hero */}
      <section
        className="text-white text-center py-5"
        style={{
          backgroundImage:
            'linear-gradient(145deg, rgba(13, 59, 46, 0.78) 0%, rgba(15, 23, 42, 0.84) 100%), url("/real-estate/dire-dawa-hero.jpg")',
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="container py-lg-5" style={{ maxWidth: 960 }}>
          <span
            className="badge rounded-pill text-warning text-uppercase px-3 py-2 mb-3 fw-semibold border border-warning border-opacity-50"
            style={{ backgroundColor: "rgba(15, 23, 42, 0.58)", backdropFilter: "blur(6px)" }}
          >
            {copy.eyebrow}
          </span>
          <h1
            className="display-3 fw-bold mb-3 text-white"
            style={{ textShadow: "0 2px 14px rgba(0, 0, 0, 0.55)" }}
          >
            {copy.title}{" "}
            <span className="d-block text-warning">{copy.location}</span>
          </h1>
          <p
            className="lead text-white mx-auto mb-4 fw-medium"
            style={{ maxWidth: 620, textShadow: "0 1px 10px rgba(0, 0, 0, 0.65)" }}
          >
            {copy.lead}
          </p>

          <form
            className="bg-body rounded-4 p-2 p-md-3 shadow-lg mx-auto"
            style={{ maxWidth: 820 }}
            onSubmit={search}
          >
            <div className="row g-2 align-items-center">
              <div className="col-12 col-md-auto">
                <div className="btn-group w-100" role="group" aria-label="Listing type">
                  {[
                    ["sale", copy.buy],
                    ["rent", copy.rent],
                  ].map(([status, label]) => (
                    <button
                      type="button"
                      key={status}
                      className={`btn btn-sm px-3 py-2 fw-semibold ${
                        listingStatus === status ? "btn-success" : "btn-outline-secondary"
                      }`}
                      aria-pressed={listingStatus === status}
                      onClick={() => setListingStatus(status)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="col-12 col-md">
                <div className="input-group">
                  <span className="input-group-text bg-transparent border-end-0 text-body-secondary">
                    <HiSearch />
                  </span>
                  <input
                    className="form-control border-start-0"
                    placeholder={copy.searchPlaceholder}
                    aria-label={copy.searchPlaceholder}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
              </div>

              <div className="col-12 col-sm-6 col-md-auto">
                <select
                  className="form-select"
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  aria-label="Property type"
                >
                  <option value="">{copy.allTypes}</option>
                  {categories.map((cat) => (
                    <option key={cat.type} value={cat.type}>
                      {amharic ? cat.am : cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-sm-6 col-md-auto">
                <button className="btn btn-warning fw-bold text-dark w-100 px-4" type="submit">
                  {copy.search}
                </button>
              </div>
            </div>
          </form>

          <div className="d-flex flex-wrap justify-content-center align-items-center gap-2 mt-3 small">
            <span className="text-white fw-semibold" style={{ textShadow: "0 1px 6px rgba(0, 0, 0, 0.7)" }}>
              {copy.popular}
            </span>
            {["Sabian", "Megala", "Kezira", "Addis Herera"].map((area) => (
              <button
                type="button"
                key={area}
                className="btn btn-sm btn-outline-light rounded-pill py-1 px-3 fw-medium"
                style={{ backgroundColor: "rgba(15, 23, 42, 0.45)", backdropFilter: "blur(4px)" }}
                onClick={() => setLocation(area)}
              >
                {area}
              </button>
            ))}
          </div>

          <div className="row g-3 mt-4 mx-auto" style={{ maxWidth: 760 }}>
            {copy.trust.map(([title, detail]) => (
              <div className="col-12 col-md-4" key={title}>
                <div
                  className="p-3 rounded-3 border border-light border-opacity-25 h-100"
                  style={{ backgroundColor: "rgba(15, 23, 42, 0.62)", backdropFilter: "blur(6px)" }}
                >
                  <strong className="d-block small text-white">{title}</strong>
                  <span className="small text-white" style={{ opacity: 0.9 }}>{detail}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container py-5">
        <h2 className="h2 fw-bold mb-4">{copy.browseCategory}</h2>
        <div className="row g-3 g-md-4">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const count = properties.filter((p) => p.propertyType === cat.type).length;
            return (
              <div className="col-6 col-lg-3" key={cat.type}>
                <button
                  type="button"
                  className="card card-hover border shadow-sm rounded-4 w-100 h-100 p-4 text-center bg-body"
                  onClick={() => navigate(`/properties?propertyType=${cat.type}`)}
                >
                  <span
                    className="rounded-4 bg-success-subtle text-success d-inline-flex align-items-center justify-content-center mx-auto mb-3 fs-3"
                    style={{ width: 56, height: 56 }}
                  >
                    <Icon />
                  </span>
                  <h3 className="h6 fw-bold mb-1 text-body">{amharic ? cat.am : cat.name}</h3>
                  <small className="text-body-secondary">
                    {count} {copy.listings} →
                  </small>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Properties */}
      <section className="bg-body py-5 border-top border-bottom">
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <h2 className="h2 fw-bold mb-0">{copy.featured}</h2>
            <button
              type="button"
              className="btn btn-outline-success d-inline-flex align-items-center gap-2"
              onClick={() => navigate("/properties")}
            >
              {copy.viewAll} <HiArrowRight />
            </button>
          </div>

          {error && <div className="alert alert-warning">{error}</div>}
          <div className="row g-4">
            {featured.map((property) => (
              <div className="col-12 col-md-6 col-lg-4" key={property._id || property.id}>
                <PropertyCard property={property} />
              </div>
            ))}
          </div>
          {!error && featured.length === 0 && (
            <p className="text-body-secondary mb-0">{copy.noListings}</p>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="container py-5">
        <h2 className="h2 fw-bold mb-4">{copy.why}</h2>
        <div className="row g-4">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div className="col-12 col-md-6 col-lg-3" key={feature.title}>
                <article className="card card-hover border shadow-sm rounded-4 h-100 p-4">
                  <div
                    className="rounded-4 bg-success-subtle text-success d-inline-flex align-items-center justify-content-center mb-3 fs-3"
                    style={{ width: 52, height: 52 }}
                  >
                    <Icon />
                  </div>
                  <h3 className="h5 fw-bold">{amharic ? feature.amTitle : feature.title}</h3>
                  <p className="text-body-secondary small mb-0">
                    {amharic ? feature.amDesc : feature.desc}
                  </p>
                </article>
              </div>
            );
          })}
        </div>
      </section>

      {/* Call to action */}
      <section className="brand-surface text-center text-white py-5">
        <div className="container py-3">
          <h2 className="h2 fw-bold mb-2">{copy.ready}</h2>
          <p className="text-white-50 mb-4">{copy.readyText}</p>
          <button
            type="button"
            className="btn btn-warning btn-lg fw-bold text-dark d-inline-flex align-items-center gap-2 px-4"
            onClick={() => navigate("/properties")}
          >
            {copy.browse} <HiArrowRight />
          </button>
        </div>
      </section>
    </div>
  );
}

export default LandingPage;
