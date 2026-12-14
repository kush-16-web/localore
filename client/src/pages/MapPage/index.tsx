import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import InteractiveMap from "../../components/Map/InteractiveMap";
import { useGemPanel } from "../../context/GemPanelContext";
import { useLocationState } from "../../context/LocationContext";
import { AREAS } from "../../data/constants";
import { calculateDistanceKm, formatDistance } from "../../utils/geo";

export default function MapPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeArea = searchParams.get("area");

  const { places, selectedGem, openPanel, activeRouteTarget, clearInAppRoute } = useGemPanel();
  const { currentLocation, openCityModal } = useLocationState();

  const isSurat = currentLocation.city.toLowerCase() === "surat";

  // Derive distinct areas from current places or fall back to default AREAS for Surat
  const availableAreas = useMemo(() => {
    if (isSurat) {
      return AREAS.map((a) => a.label);
    }
    const distinct = new Set<string>();
    places.forEach((p) => {
      if (p.area && p.area !== "Local Spot") {
        distinct.add(p.area);
      }
    });
    return Array.from(distinct).slice(0, 8);
  }, [places, isSurat]);

  const setActiveArea = (area: string | null) =>
    setSearchParams(area ? { area } : {}, { replace: true });

  const filteredPlaces = useMemo(() => {
    if (!activeArea) return places;
    return places.filter(
      (p) => p.area.toLowerCase() === activeArea.toLowerCase()
    );
  }, [places, activeArea]);

  // Center on selected gem if one is selected, else city center
  const mapCenter = useMemo(() => {
    if (selectedGem?.coordinates) {
      return selectedGem.coordinates;
    }
    if (filteredPlaces.length > 0 && activeArea) {
      return filteredPlaces[0].coordinates;
    }
    return currentLocation.coordinates;
  }, [selectedGem, filteredPlaces, activeArea, currentLocation.coordinates]);

  return (
    <div className="h-full relative overflow-hidden font-sans">
      {/* Real Interactive Leaflet Map */}
      <InteractiveMap
        center={mapCenter}
        places={filteredPlaces}
        selectedPlace={selectedGem ?? activeRouteTarget}
        onSelectPlace={openPanel}
        radiusMeters={7500}
        routeFrom={activeRouteTarget ? currentLocation.coordinates : null}
        routeTo={activeRouteTarget}
      />

      {/* Floating area chips */}
      {availableAreas.length > 0 && (
        <div className="absolute top-3 inset-x-3 z-10 flex items-center gap-[6px] overflow-x-auto scrollbar-none py-1">
          <button
            onClick={() => setActiveArea(null)}
            className={`
              shrink-0 px-[13px] py-[6px] rounded-full text-[11px] font-medium cursor-pointer
              backdrop-blur-md border transition-all duration-150 active:scale-95
              ${
                activeArea === null
                  ? "bg-[var(--ambient-accent)] text-[#0E0E11] border-[var(--ambient-accent)] shadow-md"
                  : "bg-[var(--ambient-bg)]/80 text-[var(--ambient-text)] border-white/10 hover:bg-[var(--ambient-surface)]"
              }
            `}
          >
            All spots ({places.length})
          </button>
          {availableAreas.map((area) => {
            const isActive = activeArea === area;
            return (
              <button
                key={area}
                onClick={() => setActiveArea(isActive ? null : area)}
                className={`
                  shrink-0 flex items-center gap-1.5 px-[13px] py-[6px] rounded-full
                  text-[11px] font-medium cursor-pointer backdrop-blur-md border
                  transition-all duration-150 active:scale-95
                  ${
                    isActive
                      ? "bg-[var(--ambient-accent)] text-[#0E0E11] border-[var(--ambient-accent)] shadow-md"
                      : "bg-[var(--ambient-bg)]/80 text-[var(--ambient-text)] border-white/10 hover:bg-[var(--ambient-surface)]"
                  }
                `}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--ambient-accent)] shrink-0" />
                {area}
              </button>
            );
          })}
        </div>
      )}

      {/* Active In-App Route HUD or Floating Hint Card */}
      {activeRouteTarget ? (
        <div
          className="absolute inset-x-3 md:left-3 md:right-auto md:w-[320px] bottom-[calc(env(safe-area-inset-bottom)+84px)] md:bottom-4 z-10 backdrop-blur-xl border rounded-2xl p-3.5 shadow-2xl space-y-2.5"
          style={{
            backgroundColor: "color-mix(in srgb, var(--ambient-surface) 92%, transparent)",
            borderColor: "var(--ambient-border)",
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-cmono text-[10px] uppercase tracking-wider text-[var(--ambient-text-muted)]">
                IN-APP WALKING ROUTE
              </p>
              <p className="font-display text-sm font-bold text-[var(--ambient-text)] truncate">
                {activeRouteTarget.title}
              </p>
              {(() => {
                const km = calculateDistanceKm(
                  currentLocation.coordinates,
                  activeRouteTarget.coordinates
                );
                const mins = Math.max(2, Math.round(km * 12));
                return (
                  <p className="font-cmono text-[11px] text-[var(--ambient-text-muted)] mt-0.5">
                    {formatDistance(km) ?? `${km} km`} · ~{mins} min walk
                  </p>
                );
              })()}
            </div>
            <button
              type="button"
              onClick={clearInAppRoute}
              className="shrink-0 px-2.5 py-1 rounded-lg border border-[var(--ambient-border)] text-[11px] font-cmono text-[var(--ambient-text)] hover:opacity-80 cursor-pointer"
            >
              End
            </button>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-[var(--ambient-border)]">
            <button
              type="button"
              onClick={() => openPanel(activeRouteTarget)}
              className="text-[11px] font-medium text-[var(--ambient-text)] hover:underline cursor-pointer"
            >
              View spot details
            </button>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${activeRouteTarget.coordinates.lat},${activeRouteTarget.coordinates.lng}`}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] font-cmono text-[var(--ambient-text-muted)] hover:text-[var(--ambient-text)] no-underline"
            >
              Google Maps ↗
            </a>
          </div>
        </div>
      ) : (
        <div
          className="absolute left-3 bottom-[calc(env(safe-area-inset-bottom)+84px)] md:bottom-4 z-10 max-w-[260px] backdrop-blur-md border rounded-2xl px-3.5 py-3 shadow-xl"
          style={{
            backgroundColor: "color-mix(in srgb, var(--ambient-surface) 88%, transparent)",
            borderColor: "var(--ambient-border)",
          }}
        >
          <p className="text-[11px] leading-snug text-[var(--ambient-text)]">
            <i className="ti ti-map-pin-filled text-[var(--ambient-accent)] mr-1" />
            {activeArea ? (
              <>
                Showing spots in <span className="font-semibold text-[var(--ambient-text)]">{activeArea}</span>.
              </>
            ) : (
              <>
                Exploring <span className="font-semibold text-[var(--ambient-text)]">{currentLocation.city}</span> ({places.length} places mapped).
              </>
            )}
          </p>
          <p className="text-[10px] text-[var(--ambient-text-muted)] mt-1">
            Tap any pin to view place details and route.
          </p>
          <div className="mt-2.5 pt-2 border-t border-[var(--ambient-border)] flex items-center justify-between">
            <button
              type="button"
              onClick={openCityModal}
              className="text-[10px] text-[var(--ambient-accent)] hover:opacity-80 transition-opacity cursor-pointer flex items-center gap-1 font-semibold"
              title="Change city"
            >
              <i className="ti ti-world text-[11px]" />
              Change City
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
