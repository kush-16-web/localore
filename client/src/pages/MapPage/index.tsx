import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import InteractiveMap, { type RouteOption } from "../../components/Map/InteractiveMap";
import CityPillMorph from "../../components/CitySelector/CityPillMorph";
import { useGemPanel } from "../../context/GemPanelContext";
import { useLocationState } from "../../context/LocationContext";
import { AREAS } from "../../data/constants";
import { calculateDistanceKm, formatDistance } from "../../utils/geo";

export default function MapPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeArea = searchParams.get("area");

  const { places, selectedGem, openPanel, activeRouteTarget, clearInAppRoute } = useGemPanel();
  const { currentLocation } = useLocationState();
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [hudCollapsed, setHudCollapsed] = useState(false);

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
        selectedRouteIndex={selectedRouteIndex}
        onRoutesLoaded={setRoutes}
      />

      {/* Floating Liquid Glass area chips */}
      {availableAreas.length > 0 && (
        <div className="absolute top-3 inset-x-3 z-10 flex items-center gap-[6px] overflow-x-auto scrollbar-none py-1">
          <button
            onClick={() => setActiveArea(null)}
            className={`
              shrink-0 px-[13px] py-[6px] rounded-full text-[11px] font-medium cursor-pointer
              transition-all duration-150 active:scale-95
              ${activeArea === null
                ? "bg-[var(--ambient-accent)] text-[var(--ambient-on-accent)] border border-[var(--ambient-accent)] shadow-md font-semibold"
                : "liquid-glass text-[var(--ambient-text)]"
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
                  text-[11px] font-medium cursor-pointer
                  transition-all duration-150 active:scale-95
                  ${isActive
                    ? "bg-[var(--ambient-accent)] text-[var(--ambient-on-accent)] border border-[var(--ambient-accent)] shadow-md font-semibold"
                    : "liquid-glass text-[var(--ambient-text)]"
                  }
                `}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70 shrink-0" />
                {area}
              </button>
            );
          })}
        </div>
      )}

                {/* Bottom Center Controls: Idle Morphing City Pill OR Single-Container Morphing Route Card */}
                {!activeRouteTarget ? (
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-[calc(env(safe-area-inset-bottom)+98px)] md:bottom-4 z-20">
                    <CityPillMorph
                      label={activeArea || currentLocation.city}
                      countLabel={`· ${filteredPlaces.length}`}
                      expandDirection="up"
                      align="center"
                      closedWidthClass="w-[172px]"
                    />
                  </div>
                ) : (
                  <div
                    className={`liquid-glass absolute left-1/2 -translate-x-1/2 z-10 overflow-hidden transition-[width,height,border-radius] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] bottom-[calc(env(safe-area-inset-bottom)+56px)] md:bottom-4 ${hudCollapsed
                        ? "w-[228px] h-[44px] rounded-full"
                        : routes.length > 1
                          ? "w-[min(calc(100vw-24px),360px)] h-[194px] rounded-[28px]"
                          : "w-[min(calc(100vw-24px),360px)] h-[160px] rounded-[28px]"
                      }`}
                  >
                    {/* Collapsed 1-Row Pill (always mounted, crossfades) */}
                    <button
                      type="button"
                      onClick={() => setHudCollapsed(false)}
                      className={`absolute inset-0 w-full h-full px-3.5 flex items-center justify-between gap-2 text-[11px] font-cmono font-bold text-[var(--ambient-text)] cursor-pointer transition-opacity duration-150 ${hudCollapsed ? "opacity-100" : "opacity-0 pointer-events-none"
                        }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={activeRouteTarget.image}
                          alt=""
                          className="w-5 h-5 rounded-full object-cover shrink-0"
                        />
                        <span className="truncate">{activeRouteTarget.title}</span>
                      </div>
                      <i className="ti ti-chevron-up text-xs opacity-70 shrink-0" />
                    </button>

                    {/* Expanded Route Card (always mounted, crossfades) */}
                    <div
                      className={`absolute inset-0 p-3.5 flex flex-col justify-between transition-opacity duration-200 ${hudCollapsed ? "opacity-0 pointer-events-none" : "opacity-100 delay-75"
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openPanel(activeRouteTarget)}
                          className="shrink-0 w-14 h-14 rounded-2xl overflow-hidden border border-white/15 cursor-pointer active:scale-95 transition-transform"
                          title="Open spot details"
                        >
                          <img
                            src={activeRouteTarget.image}
                            alt={activeRouteTarget.title}
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <div
                          onClick={() => openPanel(activeRouteTarget)}
                          className="min-w-0 flex-1 cursor-pointer"
                        >
                          <p className="font-cmono text-[10px] uppercase tracking-wider text-[var(--ambient-text-muted)]">
                            Tap photo for details
                          </p>
                          <p className="font-display text-sm font-bold text-[var(--ambient-text)] truncate">
                            {activeRouteTarget.title}
                          </p>
                          {(() => {
                            const activeOpt = routes[selectedRouteIndex] ?? routes[0];
                            const km =
                              activeOpt?.distanceKm ??
                              calculateDistanceKm(
                                currentLocation.coordinates,
                                activeRouteTarget.coordinates
                              );
                            const driveMins =
                              activeOpt?.durationMins ?? Math.max(2, Math.round(km * 2.2));
                            const walkMins = Math.max(3, Math.round(km * 12));
                            return (
                              <p className="font-cmono text-[11px] text-[var(--ambient-text-muted)] mt-0.5 truncate">
                                {formatDistance(km) ?? `${km} km`} · ~{driveMins}m drive · {walkMins}m walk
                              </p>
                            );
                          })()}
                        </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setHudCollapsed(true)}
                              aria-label="Minimize route card"
                              className="w-7 h-7 rounded-full border border-[var(--ambient-border)] grid place-items-center text-[var(--ambient-text-muted)] hover:text-[var(--ambient-text)] cursor-pointer"
                            >
                              <i className="ti ti-chevron-down text-xs" />
                            </button>
                            <button
                              type="button"
                              onClick={clearInAppRoute}
                              className="px-2.5 py-0.5 rounded-full border border-[var(--ambient-border)] text-[10px] font-cmono font-bold text-[var(--ambient-text)] hover:opacity-80 cursor-pointer"
                            >
                              End
                            </button>
                          </div>
                        </div>

                          {routes.length > 1 && (
                            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                              {routes.slice(0, 3).map((r) => {
                                const active = r.index === selectedRouteIndex;
                                return (
                                  <button
                                    key={r.index}
                                    type="button"
                                    onClick={() => setSelectedRouteIndex(r.index)}
                                    className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-cmono font-bold border cursor-pointer transition-all ${active
                                        ? "bg-[var(--ambient-accent)] text-[var(--ambient-on-accent)] border-[var(--ambient-accent)]"
                                        : "border-[var(--ambient-border)] text-[var(--ambient-text-muted)]"
                                      }`}
                                  >
                                    {r.label} · {r.distanceKm}km ({r.durationMins}m)
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-2 border-t border-[var(--ambient-border)]">
                            <button
                              type="button"
                              onClick={() => openPanel(activeRouteTarget)}
                              className="text-[11px] font-medium text-[var(--ambient-text)] hover:underline cursor-pointer"
                            >
                              Open spot details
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
                    </div>
      )}
                  </div>
                );
}
