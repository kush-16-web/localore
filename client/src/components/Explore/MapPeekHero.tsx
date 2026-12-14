import { Link } from "react-router-dom";
import type { CityLocation, UnifiedPlace } from "../../types/place";
import InteractiveMap from "../Map/InteractiveMap";

interface MapPeekHeroProps {
  currentLocation: CityLocation;
  places: UnifiedPlace[];
  selectedPlace?: UnifiedPlace | null;
  onOpenCityModal: () => void;
  onSelectPlace: (place: UnifiedPlace) => void;
  onRequestGps: () => void;
  isDetectingLocation: boolean;
}

/**
 * Real live Leaflet map background for Mobile Explore,
 * with compact monochrome city, GPS, and Full Map controls.
 */
export default function MapPeekHero({
  currentLocation,
  places,
  selectedPlace = null,
  onOpenCityModal,
  onSelectPlace,
  onRequestGps,
  isDetectingLocation,
}: MapPeekHeroProps) {
  return (
    <section
      aria-label="Live nearby spots map"
      className="relative w-full h-full overflow-hidden select-none"
      style={{ backgroundColor: "var(--ambient-bg)" }}
    >
        {/* Real Interactive Leaflet Map */}
        <InteractiveMap
          center={currentLocation.coordinates}
          places={places}
          selectedPlace={selectedPlace}
          onSelectPlace={onSelectPlace}
          compact
        />

        {/* Top Floating Controls: City Switcher, GPS & Full Map */}
        <div className="pointer-events-none absolute top-3 inset-x-3 z-[450] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenCityModal}
            className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-cmono font-bold uppercase tracking-wider backdrop-blur-md cursor-pointer active:scale-95 transition-transform shadow-sm"
            style={{
              backgroundColor: "color-mix(in srgb, var(--ambient-surface) 90%, transparent)",
              borderColor: "var(--ambient-border)",
              color: "var(--ambient-text)",
            }}
          >
            {currentLocation.isLiveGps && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            )}
            <span className="truncate max-w-[145px]">{currentLocation.city}</span>
            <i className="ti ti-chevron-down text-[11px] opacity-70" />
          </button>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={onRequestGps}
                disabled={isDetectingLocation}
                aria-label="Explore near me"
                title="Use current GPS location"
                className="w-8 h-8 rounded-full border grid place-items-center backdrop-blur-md cursor-pointer active:scale-95 transition-all disabled:opacity-60 shadow-sm"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--ambient-surface) 90%, transparent)",
                  borderColor: "var(--ambient-border)",
                  color: currentLocation.isLiveGps
                    ? "#34d399"
                    : "var(--ambient-text)",
                }}
              >
                <i
                  className={`ti ${isDetectingLocation
                      ? "ti-loader-2 animate-spin"
                      : "ti-current-location"
                    } text-sm`}
                />
              </button>

              <Link
                to="/map"
                className="flex items-center gap-1 px-3 py-1.5 rounded-full border text-[11px] font-cmono font-bold backdrop-blur-md no-underline active:scale-95 transition-transform shadow-sm"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--ambient-surface) 90%, transparent)",
                  borderColor: "var(--ambient-border)",
                  color: "var(--ambient-text)",
                }}
              >
                <i className="ti ti-arrows-maximize text-[11px]" />
                <span>Full map</span>
              </Link>
            </div>
          </div>
        </section>
        );
}
