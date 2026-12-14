import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import type { UnifiedPlace } from "../../types/place";
import { calculateDistanceKm, formatDistance } from "../../utils/geo";
import { useAmbientTheme } from "../../context/AmbientThemeContext";
import { useGemPanel } from "../../context/GemPanelContext";

const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export interface RouteOption {
  index: number;
  label: "Fastest" | "Shortest" | "Alternate";
  distanceKm: number;
  durationMins: number;
}

function getCategoryIconClass(category: string): string {
  const c = category.toLowerCase();
  if (c.includes("café") || c.includes("cafe") || c.includes("food") || c.includes("restaurant")) {
    return "ti-cup";
  }
  if (c.includes("nature") || c.includes("park") || c.includes("quiet") || c.includes("garden")) {
    return "ti-trees";
  }
  if (c.includes("viewpoint") || c.includes("sunset") || c.includes("scenic") || c.includes("peak")) {
    return "ti-mountain";
  }
  if (c.includes("historic") || c.includes("heritage") || c.includes("monument")) {
    return "ti-camera";
  }
  if (c.includes("arts") || c.includes("culture") || c.includes("museum")) {
    return "ti-palette";
  }
  return "ti-sparkles";
}

interface InteractiveMapProps {
  center: { lat: number; lng: number };
  places: UnifiedPlace[];
  selectedPlace: UnifiedPlace | null;
  onSelectPlace: (place: UnifiedPlace) => void;
  radiusMeters?: number;
  routeFrom?: { lat: number; lng: number } | null;
  routeTo?: UnifiedPlace | null;
  selectedRouteIndex?: number;
  onRoutesLoaded?: (routes: RouteOption[]) => void;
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
  selectedRouteIndex = 0,
  onRoutesLoaded,
  compact = false,
}: InteractiveMapProps) {
  const { themeMode } = useAmbientTheme();
  const { startInAppRoute } = useGemPanel();
  const navigate = useNavigate();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const markerMapRef = useRef<Map<string | number, L.Marker>>(new Map());

  // Initialize Leaflet Map with reliable OpenStreetMap tiles (Screenshot #2 look)
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [center.lat, center.lng],
      zoom: compact ? 14 : 13,
      zoomControl: false,
    });

    L.tileLayer(OSM_TILE_URL, {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    if (!compact && window.innerWidth >= 768) {
      L.control.zoom({ position: "bottomright" }).addTo(map);
    }

    // Search area circle overlay
    const circle = L.circle([center.lat, center.lng], {
      radius: radiusMeters,
      color: "var(--ambient-accent)",
      weight: 1.5,
      opacity: 0.35,
      fillColor: "var(--ambient-accent)",
      fillOpacity: 0.03,
      dashArray: "4, 6",
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    const routeLayer = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    markersLayerRef.current = markersLayer;
    routeLayerRef.current = routeLayer;
    circleRef.current = circle;

    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(mapContainerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Render street-following OSRM routes (Fastest + Shortest alternatives) & calm "You" puck
  useEffect(() => {
    const map = mapInstanceRef.current;
    const routeLayer = routeLayerRef.current;
    if (!map || !routeLayer) return;

    routeLayer.clearLayers();
    if (!routeFrom || !routeTo) {
      onRoutesLoaded?.([]);
      return;
    }

    let cancelled = false;
    const fromLatLng: [number, number] = [routeFrom.lat, routeFrom.lng];
    const toLatLng: [number, number] = [routeTo.coordinates.lat, routeTo.coordinates.lng];
    const lineColor = themeMode === "light" ? "#111113" : "#FAFAFA";

    // Calm sky-blue "You" GPS puck (no harsh blinking)
    const youIcon = L.divIcon({
      html: `
        <div class="relative flex items-center justify-center w-6 h-6">
          <span class="absolute inset-0 rounded-full bg-sky-400/25"></span>
          <span class="relative w-3.5 h-3.5 rounded-full bg-sky-400 border-2 border-white shadow-md"></span>
        </div>
      `,
      className: "custom-you-puck",
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
    L.marker(fromLatLng, { icon: youIcon, interactive: false, zIndexOffset: 1000 }).addTo(routeLayer);

    // Immediate preview line until OSRM responds
    const fallbackLine = L.polyline([fromLatLng, toLatLng], {
      color: lineColor,
      weight: 3,
      opacity: 0.45,
      dashArray: "6, 6",
    }).addTo(routeLayer);

    map.fitBounds(L.latLngBounds([fromLatLng, toLatLng]), {
      padding: [56, 72],
      maxZoom: 16,
    });

    fetch(
      `https://router.project-osrm.org/route/v1/driving/${routeFrom.lng},${routeFrom.lat};${routeTo.coordinates.lng},${routeTo.coordinates.lat}?alternatives=true&overview=full&geometries=geojson`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const rawRoutes: Array<{
          distance: number;
          duration: number;
          geometry?: { coordinates?: [number, number][] };
        }> = data?.routes ?? [];
        if (rawRoutes.length === 0) return;

        routeLayer.removeLayer(fallbackLine);

        // Identify fastest vs shortest among returned OSRM alternatives
        let minDistIdx = 0;
        rawRoutes.forEach((r, idx) => {
          if (r.distance < rawRoutes[minDistIdx].distance) minDistIdx = idx;
        });

        const parsedOptions: RouteOption[] = rawRoutes.map((r, idx) => ({
          index: idx,
          label: idx === 0 ? "Fastest" : idx === minDistIdx ? "Shortest" : "Alternate",
          distanceKm: Math.round((r.distance / 1000) * 10) / 10,
          durationMins: Math.max(1, Math.round(r.duration / 60)),
        }));
        onRoutesLoaded?.(parsedOptions);

        const activeIdx =
          selectedRouteIndex >= 0 && selectedRouteIndex < rawRoutes.length
            ? selectedRouteIndex
            : 0;

        // Draw inactive alternative routes first (dimmed)
        rawRoutes.forEach((r, idx) => {
          if (idx === activeIdx) return;
          const coords = r.geometry?.coordinates;
          if (!coords || coords.length < 2) return;
          const latLngs = coords.map(([lng, lat]) => [lat, lng] as [number, number]);
          L.polyline(latLngs, {
            color: themeMode === "light" ? "#71717A" : "#A1A1AA",
            weight: 3,
            opacity: 0.4,
            dashArray: "5, 6",
          }).addTo(routeLayer);
        });

        // Draw active chosen route on top
        const activeCoords = rawRoutes[activeIdx]?.geometry?.coordinates;
        if (activeCoords && activeCoords.length >= 2) {
          const latLngs = activeCoords.map(([lng, lat]) => [lat, lng] as [number, number]);
          const streetLine = L.polyline(latLngs, {
            color: "#38BDF8",
            weight: 4.5,
            opacity: 0.95,
          }).addTo(routeLayer);
          map.fitBounds(streetLine.getBounds(), {
            padding: [56, 72],
            maxZoom: 16,
          });
        }
      })
      .catch(() => {
        // Keep straight-line fallback silently
      });

    return () => {
      cancelled = true;
    };
  }, [routeFrom, routeTo, selectedRouteIndex, themeMode]);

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
      const iconCls = getCategoryIconClass(place.category);
      const hasReel = Boolean(place.reelUrl || place.videoUrl);

      const pinHtml = `
        <div class="relative group cursor-pointer transition-transform duration-200 ${
          isSelected ? "scale-125 z-50" : "hover:scale-110"
        }">
          <div class="w-8 h-8 rounded-full flex items-center justify-center shadow-lg border backdrop-blur-md ${
            isSelected
              ? "bg-[var(--ambient-accent)] border-white text-[var(--ambient-on-accent)] ring-2 ring-[var(--ambient-accent)]/40"
              : "bg-[var(--ambient-surface)]/90 border-[var(--ambient-border)] text-[var(--ambient-text)]"
          }">
            <i class="ti ${iconCls} text-[14px]"></i>
          </div>
          ${
            hasReel
              ? `<span class="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[var(--ambient-accent)] text-[var(--ambient-on-accent)] flex items-center justify-center text-[7px] border border-[var(--ambient-bg)]"><i class="ti ti-player-play-filled"></i></span>`
              : ""
          }
          <div class="w-1.5 h-1.5 rounded-full bg-[var(--ambient-accent)] mx-auto mt-0.5 opacity-80"></div>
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

      const km =
        place.distanceKm ?? calculateDistanceKm(center, place.coordinates);
      const driveMins = Math.max(2, Math.round(km * 2.2));
      const distLabel = ` · ${formatDistance(km) ?? `${km} km`} · ~${driveMins} min`;

      const popupHtml = `
        <div class="liquid-glass" style="font-family: var(--sans); width: 232px; color: var(--ambient-text); padding: 9px; border-radius: 16px;">
          <div style="display: flex; gap: 9px; align-items: center;">
            <img src="${place.image}" alt="${place.title}" style="width: 54px; height: 54px; object-fit: cover; border-radius: 10px; flex-shrink: 0;" />
            <div style="min-width: 0; flex: 1;">
              <div style="font-family: var(--mono); font-size: 9px; text-transform: uppercase; color: var(--ambient-text-muted); letter-spacing: 0.4px;">${place.category}</div>
              <div style="font-family: var(--heading); font-size: 13px; font-weight: 700; margin-top: 1px; color: var(--ambient-text); line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${place.title}</div>
              <div style="font-family: var(--mono); font-size: 10px; color: var(--ambient-text-muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${place.area}${distLabel}</div>
            </div>
          </div>
          <div style="display: flex; gap: 6px; margin-top: 8px;">
            <button id="view-details-${place.id}" style="flex: 1; background: var(--ambient-accent); color: var(--ambient-on-accent); font-size: 11px; font-weight: 700; padding: 5px 8px; border-radius: 9px; border: none; cursor: pointer;">Details</button>
            <button id="route-spot-${place.id}" style="background: color-mix(in srgb, var(--ambient-text) 10%, transparent); color: var(--ambient-text); font-size: 11px; font-weight: 600; padding: 5px 10px; border-radius: 9px; border: 1px solid color-mix(in srgb, var(--ambient-text) 16%, transparent); cursor: pointer;">Route</button>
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
        const detailsBtn = document.getElementById(`view-details-${place.id}`);
        if (detailsBtn) {
          detailsBtn.onclick = () => onSelectPlace(place);
        }
        const routeBtn = document.getElementById(`route-spot-${place.id}`);
        if (routeBtn) {
          routeBtn.onclick = () => {
            startInAppRoute(place);
            navigate("/map");
          };
        }
      });

      markersLayer.addLayer(marker);
      markerMapRef.current.set(place.id, marker);
    });
  }, [places, selectedPlace, onSelectPlace, startInAppRoute, navigate]);

  // Focus marker when selectedPlace changes (suppress popup when actively routing so top pills stay clear)
  useEffect(() => {
    if (!selectedPlace) return;
    const map = mapInstanceRef.current;
    const marker = markerMapRef.current.get(selectedPlace.id);

    if (map && marker) {
      if (routeTo?.id === selectedPlace.id) {
        marker.closePopup();
        return;
      }
      map.flyTo(
        [selectedPlace.coordinates.lat, selectedPlace.coordinates.lng],
        15,
        { duration: 0.8 }
      );
      marker.openPopup();
    }
  }, [selectedPlace, routeTo]);

  const recenter = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([center.lat, center.lng], 13);
    }
  };

  return (
    <div className="relative w-full h-full">
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Recenter button (under top area pills on mobile so bottom HUD never overlaps) */}
      {!compact && (
        <button
          onClick={recenter}
          title="Recenter to active city"
          className="liquid-glass absolute top-14 right-3 z-[400] w-9 h-9 rounded-full text-[var(--ambient-text)] flex items-center justify-center cursor-pointer transition-transform active:scale-95"
        >
          <i className="ti ti-current-location text-base" />
        </button>
      )}

      {/* Tile attribution overlay + Dark/Light monochrome filter */}
      <style>{`
        .leaflet-container {
          background: var(--ambient-bg) !important;
        }
        ${
          themeMode === "dark"
            ? `.leaflet-tile-pane {
          filter: invert(93%) hue-rotate(180deg) brightness(86%) contrast(106%) grayscale(90%);
        }`
            : `.leaflet-tile-pane {
          filter: grayscale(35%) contrast(102%);
        }`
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
