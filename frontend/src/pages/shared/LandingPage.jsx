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
} from "react-icons/hi";

import PropertyCard from "../../components/common/PropertyCard";
import { useLanguage } from "../../context/LanguageContext";
import { API_URL } from "../../api";
import "./LandingPage.css";

const categories = [
  { name: "Modern Flats", type: "flat", icon: <HiOfficeBuilding /> },
  { name: "Luxury Villas", type: "villa", icon: <HiHome /> },
  { name: "Penthouse", type: "penthouse", icon: <HiOfficeBuilding /> },
  { name: "Commercial", type: "commercial", icon: <HiOfficeBuilding /> },
];

const features = [
  {
    title: "Verified Trust",
    desc: "Listings checked for ownership, condition, and legality.",
    icon: <HiShieldCheck />,
  },
  {
    title: "Smart Search",
    desc: "Find properties that match your preferences.",
    icon: <HiLightningBolt />,
  },
  {
    title: "Best Value",
    desc: "Explore competitive prices and direct-owner listings.",
    icon: <HiCurrencyDollar />,
  },
  {
    title: "Virtual Tours",
    desc: "Explore properties from the comfort of your home.",
    icon: <HiVideoCamera />,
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
        location: "በድርዳዋ",
        lead: "ለሽያጭም ለኪራይም በድራወዋ ያሉ ቤቶችን በአንድ ቦታ ያግኙ።",
        buy: "ግዛ",
        rent: "ተከራይ",
        searchPlaceholder: "በድራወዋ የጎረቤት ስም ይፈልጉ",
        type: "ዓይነት",
        price: "ዋጋ (ብር)",
        search: "ፈልግ",
        popular: "ታዋቂ፦",
        browseCategory: "በዓይነት ያስሱ",
        featured: "ተለይተው የቀረቡ ንብረቶች",
        viewAll: "ሁሉንም ይመልከቱ",
        why: "ለምን ሀምዳይል ሪል እስታት?",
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
    : null;
  const [location, setLocation] = useState("");
  const [listingStatus, setListingStatus] = useState("sale");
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
    navigate(
      `/properties?${new URLSearchParams({
        status: listingStatus,
        ...(location.trim() ? { location: location.trim() } : {}),
      }).toString()}`,
    );
  };

  return (
    <main className="home-page">
      {/* Hero */}
      <section className="hero text-white text-center">
        <div className="container">
          <p className="hero-eyebrow motion">{copy?.eyebrow || "A better way to find your place"}</p>
          <h1 className="display-4 fw-bold mb-3 motion delay-1">
            {copy?.title || "Find Your Home"}
            <span>{copy?.location || "in Dire Dawa"}</span>
          </h1>
          <p className="lead mb-4 motion delay-2">
            {copy?.lead || "Browse homes for sale and rent across Dire Dawa, all in one place."}
          </p>

          <form className="search-box motion delay-3" onSubmit={search}>
            <div className="search-mode" role="group" aria-label="Listing type">
              {[
                ["sale", copy?.buy || "Buy"],
                ["rent", copy?.rent || "Rent"],
              ].map(([status, label]) => (
                <button
                  type="button"
                  key={status}
                  className={`btn${listingStatus === status ? " active" : ""}`}
                  aria-pressed={listingStatus === status}
                  onClick={() => setListingStatus(status)}
                >
                  {label}
                </button>
                    ))}
            </div>
            <input
              className="form-control border-0"
              placeholder={copy?.searchPlaceholder || "Search by neighborhood in Dire Dawa"}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
                <button type="button" className="search-filter">
                  <span>{copy?.type || "Type"}</span>
                  <HiArrowRight />
                </button>
                <button type="button" className="search-filter">
                  <span>{copy?.price || "Price (ETB)"}</span>
                  <HiArrowRight />
                </button>
            <button className="btn btn-brand px-4">{copy?.search || "Search"}</button>
          </form>

          <div className="popular-areas motion delay-4">
                <span>{copy?.popular || "Popular:"}</span>
                {["Sabian", "Megala", "Kezira", "Addis Herera"].map((area) => (
                  <button type="button" key={area} onClick={() => setLocation(area)}>
                    {area}
                  </button>
            ))}
          </div>

          <div className="hero-trust motion delay-4">
                {(copy?.trust || [
                  ["Verified listings", "Every home checked"],
                  ["Direct owner contact", "Call WhatsApp or Telegram"],
                  ["Free to browse", "Prices clearly in ETB"],
                ]).map(([title, detail]) => (
                  <div key={title}>
                    <strong>{title}</strong>
                    <span>{detail}</span>
                  </div>
                ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="home-section home-categories container py-5">
        <h2 className="section-title">{copy?.browseCategory || "Browse by Category"}</h2>
        <div className="row g-4">
          {categories.map((cat) => (
            <div className="col-6 col-lg-3" key={cat.type}>
              <button
                className="category-card w-100 h-100"
                onClick={() => navigate(`/properties?propertyType=${cat.type}`)}
              >
                <span className="category-icon">{cat.icon}</span>
                <h5>
                  {amharic
                    ? { "Modern Flats": "ዘመናዊ አፓርትመንት", "Luxury Villas": "የቅንጦት ቪላ", Penthouse: "ፔንትሀውስ", Commercial: "የንግድ ንብረት" }[cat.name]
                    : cat.name}
                </h5>
                <small>
                  {properties.filter((p) => p.propertyType === cat.type).length}{" "}
                  {copy?.listings || "listings"} →
                </small>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Properties */}
      <section className="home-section home-featured py-5">
        <div className="container">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h2 className="section-title mb-0">{copy?.featured || "Featured Properties"}</h2>
            <button
              className="btn btn-outline-brand"
              onClick={() => navigate("/properties")}
            >
              {copy?.viewAll || "View All"} <HiArrowRight />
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
            <p className="text-secondary mb-0">{copy?.noListings || "No property listings are available yet."}</p>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="home-section home-benefits container py-5">
        <h2 className="section-title">{copy?.why || "Why Choose Hamdail Real Estate?"}</h2>
        <div className="row g-4">
          {features.map((feature) => (
            <div className="col-12 col-md-6 col-lg-3" key={feature.title}>
              <article className="feature-card h-100 p-4">
                <div className="feature-icon">{feature.icon}</div>
                <h5 className="fw-bold">
                  {amharic
                    ? { "Verified Trust": "የተረጋገጠ እምነት", "Smart Search": "ብልህ ፍለጋ", "Best Value": "ምርጥ ዋጋ", "Virtual Tours": "ምናባዊ ጉብኝት" }[feature.title]
                    : feature.title}
                </h5>
                <p className="text-secondary mb-0">
                  {amharic
                    ? { "Listings checked for ownership, condition, and legality.": "ባለቤትነት፣ ሁኔታ እና ህጋዊነት የተረጋገጡ ንብረቶች።", "Find properties that match your preferences.": "ከምርጫዎችዎ ጋር የሚገጣጠሙ ንብረቶችን ያግኙ።", "Explore competitive prices and direct-owner listings.": "ተወዳዳሪ ዋጋዎችን እና ከባለቤት ቀጥታ ንብረቶችን ያስሱ።", "Explore properties from the comfort of your home.": "ከቤትዎ በመቀመጥ ንብረቶችን ያስሱ።" }[feature.desc]
                    : feature.desc}
                </p>
              </article>
            </div>
          ))}
        </div>
      </section>

      {/* Call to action */}
      <section className="cta text-center text-white py-5">
        <div className="container">
          <h2 className="fw-bold">{copy?.ready || "Ready to Find Your Home?"}</h2>
          <p className="mb-4">
            {copy?.readyText || "Explore properties and discover your next home."}
          </p>
          <button
            className="btn btn-light btn-lg"
            onClick={() => navigate("/properties")}
          >
            {copy?.browse || "Browse Properties"} <HiArrowRight />
          </button>
        </div>
      </section>
    </main>
  );
}

export default LandingPage;
