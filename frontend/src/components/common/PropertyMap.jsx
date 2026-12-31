import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { HiOutlineMapPin, HiOutlineArrowTopRightOnSquare } from "react-icons/hi2";

export const DIRE_DAWA_CENTER = { lat: 9.6009, lng: 41.8501 };

export const DIRE_DAWA_AREAS = [
  { name: "Shilile", lat: 9.6152, lng: 41.8588 },
  { name: "Kezira", lat: 9.6032, lng: 41.8548 },
  { name: "Sabian", lat: 9.6078, lng: 41.8364 },
  { name: "Gendekore", lat: 9.5912, lng: 41.8421 },
  { name: "Megala", lat: 9.5928, lng: 41.8624 },
  { name: "Lagahar", lat: 9.5988, lng: 41.8462 },
  { name: "Goro", lat: 9.5855, lng: 41.8342 },
  { name: "Dechatu", lat: 9.5955, lng: 41.8695 },
  { name: "Ashewa", lat: 9.5919, lng: 41.8661 },
  { name: "Conel", lat: 9.5992, lng: 41.8591 },
  { name: "Melka Jebdu", lat: 9.6175, lng: 41.7872 },
];

export function resolveAreaCoordinates(areaText, cityText) {
  const haystack = `${areaText || ""} ${cityText || ""}`.toLowerCase();
  const match = DIRE_DAWA_AREAS.find((entry) =>
    haystack.includes(entry.name.toLowerCase()),
  );
  return match ? { lat: match.lat, lng: match.lng, matchedName: match.name } : { ...DIRE_DAWA_CENTER, matchedName: "Dire Dawa" };
}

function createPinIcon() {
  return L.divIcon({
    className: "hamdail-map-pin",
    html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#145342;border:3px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.35);transform:rotate(-45deg);"></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });
}

export default function PropertyMap({
  latitude,
  longitude,
  area = "",
  city = "Dire Dawa",
  label = "",
  interactive = false,
  onSelect,
  height = 300,
}) {
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [geoMsg, setGeoMsg] = useState("");

  const hasCoords =
    latitude !== "" &&
    latitude !== null &&
    latitude !== undefined &&
    longitude !== "" &&
    longitude !== null &&
    longitude !== undefined &&
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude));

  const fallback = resolveAreaCoordinates(area, city);
  const lat = hasCoords ? Number(latitude) : fallback.lat;
  const lng = hasCoords ? Number(longitude) : fallback.lng;

  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return undefined;

    const map = L.map(mapElRef.current, {
      center: [lat, lng],
      zoom: hasCoords ? 15 : 13,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([lat, lng], {
      icon: createPinIcon(),
      draggable: interactive,
    }).addTo(map);

    if (label) marker.bindPopup(label);

    if (interactive && onSelect) {
      map.on("click", (event) => {
        const nextLat = Number(event.latlng.lat.toFixed(6));
        const nextLng = Number(event.latlng.lng.toFixed(6));
        marker.setLatLng([nextLat, nextLng]);
        onSelect(nextLat, nextLng);
      });

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onSelect(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });
    }

    mapRef.current = map;
    markerRef.current = marker;

    // Ensure tiles render accurately inside animated/tabbed wizard steps
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 150);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    marker.setLatLng([lat, lng]);
    map.setView([lat, lng], hasCoords ? 15 : 14, { animate: true });
    if (label) marker.bindPopup(label);
  }, [lat, lng, hasCoords, label]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoMsg("Geolocation is not supported in this browser.");
      return;
    }
    setGeoMsg("Locating...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        setGeoMsg("Location pinned.");
        if (onSelect) onSelect(nextLat, nextLng);
      },
      () => {
        setGeoMsg("Could not get your location. Click on the map to pin it manually.");
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;

  return (
    <div className="d-flex flex-column gap-2">
      {interactive && (
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex flex-wrap gap-1">
            {DIRE_DAWA_AREAS.map((entry) => (
              <button
                key={entry.name}
                type="button"
                className="btn btn-sm btn-outline-secondary rounded-pill py-0 px-2"
                onClick={() => {
                  setGeoMsg(`Centered on ${entry.name}`);
                  if (onSelect) onSelect(entry.lat, entry.lng, entry.name);
                }}
              >
                {entry.name}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline-success rounded-pill d-inline-flex align-items-center gap-1"
            onClick={handleUseMyLocation}
          >
            <HiOutlineMapPin size={14} aria-hidden="true" />
            Use my location
          </button>
        </div>
      )}

      {geoMsg && <div className="small text-success fw-medium">{geoMsg}</div>}

      <div
        ref={mapElRef}
        className="w-100 rounded-4 border overflow-hidden shadow-sm"
        style={{ height, minHeight: 220, zIndex: 1 }}
        aria-label={interactive ? "Pick property location on map" : "Property location map"}
      />

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 small text-body-secondary">
        <span>
          {interactive
            ? "Click anywhere on the map or drag the pin to set the exact location."
            : hasCoords
              ? `Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}`
              : `Approximate area: ${fallback.matchedName}, Dire Dawa`}
        </span>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-decoration-none fw-semibold d-inline-flex align-items-center gap-1"
        >
          Open in Google Maps
          <HiOutlineArrowTopRightOnSquare size={14} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
