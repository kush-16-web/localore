import { useEffect, useRef } from "react";
import L from "leaflet";
import type { UnifiedPlace } from "../../types/place";
import { formatDistance } from "../../utils/geo";
import { useAmbientTheme } from "../../context/AmbientThemeContext";

interface InteractiveMapProps {
  center: { lat: number; lng: number };
  places: UnifiedPlace[];
  selectedPlace: UnifiedPlace | null;
  onSelectPlace: (place: UnifiedPlace) => void;
  radiusMeters?: number;
  routeFrom?: { lat: number; lng: number } | null;
  routeTo?: UnifiedPlace | null;
  compact?: boolean;
}

export default function InteractiveMap({
  center,
  places,
  selectedPlace,
  onSelectPlace,
  radiusMeters = 6000,
  routeFrom = null,
  routeTo = null,
  compact = false,
}: InteractiveMapProps) {
  const { themeMode } = useAmbientTheme();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const markerMapRef = useRef<Map<string | number, L.Marker>>(new Map());

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [center.lat, center.lng],
      zoom: compact ? 14 : 13,
      zoomControl: false,
    });

    const tileUrl =
      themeMode === "light"
        ? "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";

    const tileLayer = L.tileLayer(tileUrl, {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>',
      subdomains: "abcd",
      maxZoom: 19,
    }).addTo(map);
    tileLayerRef.current = tileLayer;

    if (!compact) {
      L.control.zoom({ position: "bottomright" }).addTo(map);
    }

    // Search area circle overlay
    const circle = L.circle([center.lat, center.lng], {
      radius: radiusMeters,
      color: "var(--ambient-accent)",
      weight: 1.5,
      opacity: 0.4,
      fillColor: "var(--ambient-accent)",
      fillOpacity: 0.04,
      dashArray: "4, 6",
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    const routeLayer = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    markersLayerRef.current = markersLayer;
    routeLayerRef.current = routeLayer;
    circleRef.current = circle;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Sync map tiles when Dark/Light theme flips
  useEffect(() => {
    const tileLayer = tileLayerRef.current;
    if (!tileLayer) return;
    const nextUrl =
      themeMode === "light"
        ? "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
    tileLayer.setUrl(nextUrl);
  }, [themeMode]);

  // Render in-app walking route polyline when routeFrom + routeTo are active
  useEffect(() => {
    const map = mapInstanceRef.current;
    const routeLayer = routeLayerRef.current;
    if (!map || !routeLayer) return;

    routeLayer.clearLayers();
    if (!routeFrom || !routeTo) return;

    const fromLatLng: [number, number] = [routeFrom.lat, routeFrom.lng];
    const toLatLng: [number, number] = [routeTo.coordinates.lat, routeTo.coordinates.lng];
    const lineColor = themeMode === "light" ? "#111113" : "#FAFAFA";

    L.polyline([fromLatLng, toLatLng], {
      color: lineColor,
      weight: 3,
      opacity: 0.9,
      dashArray: "7, 7",
    }).addTo(routeLayer);

    L.circleMarker(fromLatLng, {
      radius: 6,
      color: lineColor,
      fillColor: lineColor,
      fillOpacity: 1,
      weight: 2,
    }).addTo(routeLayer);

    map.fitBounds(L.latLngBounds([fromLatLng, toLatLng]), {
      padding: [56, 56],
      maxZoom: 16,
    });
  }, [routeFrom, routeTo, themeMode]);

  // Update center and radius circle when center changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    map.setView([center.lat, center.lng], 13);

    if (circleRef.current) {
      circleRef.current.setLatLng([center.lat, center.lng]);
      circleRef.current.setRadius(radiusMeters);
    }
  }, [center.lat, center.lng, radiusMeters]);

  // Update Place Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();
    markerMapRef.current.clear();

    places.forEach((place) => {
      const isSelected = selectedPlace?.id === place.id;
      const isOsm = place.source === "osm";

      const pinHtml = `
        <div class="relative group cursor-pointer transition-transform duration-200 ${
          isSelected ? "scale-125 z-50" : "hover:scale-115"
        }">
          <div class="w-8 h-8 rounded-full flex items-center justify-center shadow-lg border ${
            isSelected
              ? "bg-[var(--ambient-accent)] border-white text-[var(--ambient-on-accent)] shadow-[var(--ambient-accent)]/50 ring-2 ring-[var(--ambient-accent)]"
              : isOsm
              ? "bg-[#1E140E] border-[var(--ambient-accent)] text-[var(--ambient-accent)]"
              : "bg-[#2A180E] border-[#F5C842] text-[#F5C842]"
          }">
            <i class="ti ti-map-pin-filled text-base"></i>
          </div>
          <div class="w-2 h-2 rounded-full bg-[var(--ambient-accent)] mx-auto mt-0.5 opacity-80"></div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: pinHtml,
        className: "custom-leaflet-pin",
        iconSize: [32, 38],
        iconAnchor: [16, 36],
        popupAnchor: [0, -34],
      });

      const marker = L.marker([place.coordinates.lat, place.coordinates.lng], {
        icon: customIcon,
      });

      const popupHtml = `
        <div style="font-family: 'DM Sans', sans-serif; min-width: 200px; max-width: 240px; color: #FAFAFA; background: #180F0A; padding: 10px; border-radius: 14px; border: 1px solid #222226;">
          <img src="${place.image}" alt="${place.title}" style="width: 100%; height: 90px; object-fit: cover; border-radius: 8px; margin-bottom: 8px;" />
          <div style="font-size: 10px; text-transform: uppercase; color: var(--ambient-accent); font-weight: bold; letter-spacing: 0.5px;">${place.category}</div>
          <div style="font-size: 13px; font-weight: bold; margin-top: 2px; color: #FFFFFF; font-family: 'Bricolage Grotesque', sans-serif;">${place.title}</div>
          <div style="font-size: 11px; color: #8E8E93; margin-top: 2px;">📍 ${place.area} ${
        place.distanceKm !== undefined ? `· ${formatDistance(place.distanceKm)}` : ""
      }</div>
          <div style="display: flex; gap: 6px; margin-top: 8px;">
            <button id="view-details-${place.id}" style="flex: 1; background: var(--ambient-accent); color: #09090B; font-size: 11px; font-weight: 600; padding: 5px 8px; border-radius: 6px; border: none; cursor: pointer;">Details</button>
            <a href="https://www.google.com/maps/dir/?api=1&destination=${place.coordinates.lat},${place.coordinates.lng}" target="_blank" rel="noreferrer" style="background: #2B190F; color: var(--ambient-accent); font-size: 11px; font-weight: 600; padding: 5px 8px; border-radius: 6px; text-decoration: none; border: 1px solid #222226;">Directions</a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, {
        className: "custom-leaflet-popup",
        closeButton: false,
      });

      marker.on("click", () => {
        onSelectPlace(place);
      });

      marker.on("popupopen", () => {
        const btn = document.getElementById(`view-details-${place.id}`);
        if (btn) {
          btn.onclick = () => onSelectPlace(place);
        }
      });

      markersLayer.addLayer(marker);
      markerMapRef.current.set(place.id, marker);
    });
  }, [places, selectedPlace, onSelectPlace]);

  // Focus marker when selectedPlace changes
  useEffect(() => {
    if (!selectedPlace) return;
    const map = mapInstanceRef.current;
    const marker = markerMapRef.current.get(selectedPlace.id);

    if (map && marker) {
      map.flyTo(
        [selectedPlace.coordinates.lat, selectedPlace.coordinates.lng],
        15,
        { duration: 0.8 }
      );
      marker.openPopup();
    }
  }, [selectedPlace]);

  const recenter = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([center.lat, center.lng], 13);
    }
  };

  return (
    <div className="relative w-full h-full">
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Recenter button (hidden in compact hero mode) */}
      {!compact && (
        <button
          onClick={recenter}
          title="Recenter to active city"
          className="absolute bottom-24 right-3 z-[400] w-9 h-9 rounded-xl bg-[var(--ambient-surface)]/90 hover:bg-[var(--ambient-surface-raised)] backdrop-blur-md border border-[var(--ambient-border)] text-[var(--ambient-text)] flex items-center justify-center cursor-pointer shadow-lg transition-all active:scale-95"
        >
          <i className="ti ti-current-location text-base" />
        </button>
      )}

      {/* Tile attribution overlay styling */}
      <style>{`
        .leaflet-container {
          background: var(--ambient-bg) !important;
        }
        .leaflet-popup-content-wrapper {
          background: transparent !important;
          box-shadow: none !important;
          padding: 0 !important;
        }
        .leaflet-popup-tip {
          background: var(--ambient-surface) !important;
          border: 1px solid var(--ambient-border) !important;
        }
        .leaflet-control-attribution {
          background: color-mix(in srgb, var(--ambient-bg) 75%, transparent) !important;
          color: var(--ambient-text-muted) !important;
          font-size: 9px !important;
          backdrop-filter: blur(4px);
        }
        .leaflet-control-attribution a {
          color: var(--ambient-text) !important;
          text-decoration: none !important;
        }
        .leaflet-control-zoom a {
          background-color: var(--ambient-surface) !important;
          color: var(--ambient-text) !important;
          border-color: var(--ambient-border) !important;
        }
        .leaflet-control-zoom a:hover {
          background-color: var(--ambient-surface-raised) !important;
          color: var(--ambient-accent) !important;
        }
      `}</style>
    </div>
  );
}
