import { useEffect, useRef, useState } from "react";
import { useLocationState } from "../../context/LocationContext";
import { POPULAR_CITIES, searchCities } from "../../services/locationService";
import type { CityLocation } from "../../types/place";

interface CityPillMorphProps {
  /** Visual label inside the closed pill */
  label: string;
  /** Optional count suffix shown in the closed pill (e.g. "· 11") */
  countLabel?: string;
  /** Direction the pill expands from */
  expandDirection?: "down" | "up";
  /** Alignment when expanding */
  align?: "left" | "center";
  /** Optional class override for closed pill width */
  closedWidthClass?: string;
}

/**
 * Dynamic-Island-style single-container morphing city selector.
 * Never unmounts or opens a separate modal — the pill itself expands smoothly
 * into the city search + GPS + popular cities card and crossfades inner layers.
 */
export default function CityPillMorph({
  label,
  countLabel,
  expandDirection = "down",
  align = "left",
  closedWidthClass = "w-[146px]",
}: CityPillMorphProps) {
  const {
    currentLocation,
    isDetectingLocation,
    locationError,
    requestDeviceLocation,
    selectCity,
    clearLocationError,
  } = useLocationState();

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CityLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    clearLocationError();
    const t = setTimeout(() => inputRef.current?.focus(), 160);
    return () => clearTimeout(t);
  }, [isOpen, clearLocationError]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await searchCities(trimmed);
        setSearchResults(res);
      } finally {
        setIsSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handlePickCity = (loc: CityLocation) => {
    selectCity(loc);
    setIsOpen(false);
    setSearchQuery("");
  };

  const handleGpsClick = async () => {
    await requestDeviceLocation();
    setIsOpen(false);
  };

  const positionClass =
    expandDirection === "up"
      ? align === "center"
        ? "bottom-0 left-1/2 -translate-x-1/2 origin-bottom"
        : "bottom-0 left-0 origin-bottom-left"
      : align === "center"
      ? "top-0 left-1/2 -translate-x-1/2 origin-top"
      : "top-0 left-0 origin-top-left";

  return (
    <div className="relative z-[460] h-[36px] shrink-0">
      {/* Invisible tap-outside catcher (no dark modal backdrop flash) */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[455]"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Single morphing liquid-glass capsule */}
      <div
        className={`liquid-glass absolute ${positionClass} z-[460] overflow-hidden transition-[width,height,border-radius] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpen
            ? expandDirection === "up"
              ? "w-[min(calc(100vw-24px),360px)] h-[320px] rounded-[24px]"
              : "w-[min(calc(100vw-24px),360px)] h-[242px] rounded-[24px]"
            : `${closedWidthClass} h-[36px] rounded-full cursor-pointer`
        }`}
        onClick={!isOpen ? () => setIsOpen(true) : undefined}
      >
        {/* Closed Pill Layer */}
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className={`absolute inset-0 w-full h-full px-3 flex items-center justify-center gap-1.5 text-[11px] font-cmono font-bold text-[var(--ambient-text)] cursor-pointer transition-opacity duration-150 ${
            isOpen ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        >
          {currentLocation.isLiveGps && (
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          )}
          <i className="ti ti-map-pin text-xs shrink-0 opacity-80" />
          <span className="truncate">{label}</span>
          {countLabel && (
            <span className="opacity-60 font-normal shrink-0">{countLabel}</span>
          )}
          <i
            className={`ti ${
              expandDirection === "up" ? "ti-chevron-up" : "ti-chevron-down"
            } text-[10px] opacity-70 shrink-0`}
          />
        </button>

        {/* Expanded City Picker Layer (always mounted, crossfades smoothly) */}
        <div
          className={`absolute inset-0 flex flex-col transition-opacity duration-200 ${
            isOpen ? "opacity-100 delay-75" : "opacity-0 pointer-events-none"
          }`}
        >
          {/* Search Header */}
          <div className="shrink-0 flex items-center gap-2 px-3.5 pt-3 pb-2.5 border-b border-[var(--ambient-border)]">
            <i className="ti ti-search text-xs text-[var(--ambient-text-muted)] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search city (Tokyo, Paris, Surat)…"
              className="flex-1 min-w-0 bg-transparent outline-none text-[12px] text-[var(--ambient-text)] placeholder:text-[var(--ambient-text-muted)]"
            />
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close city picker"
              className="w-6 h-6 rounded-full border border-[var(--ambient-border)] text-[var(--ambient-text-muted)] hover:text-[var(--ambient-text)] grid place-items-center cursor-pointer shrink-0"
            >
              <i className="ti ti-x text-[11px]" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 scrollbar-none">
            {locationError && (
              <div className="p-2 rounded-xl border border-red-500/30 bg-red-500/10 text-[11px] text-[var(--ambient-text)]">
                {locationError}
              </div>
            )}

            <button
              type="button"
              onClick={handleGpsClick}
              disabled={isDetectingLocation}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border border-[var(--ambient-border)] cursor-pointer hover:opacity-90 disabled:opacity-50"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--ambient-surface) 65%, transparent)",
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-full bg-[var(--ambient-accent)] text-[var(--ambient-on-accent)] grid place-items-center shrink-0">
                  <i
                    className={`ti ${
                      isDetectingLocation
                        ? "ti-loader-2 animate-spin"
                        : "ti-current-location"
                    } text-xs`}
                  />
                </span>
                <div className="text-left min-w-0">
                  <p className="text-[11px] font-display font-bold text-[var(--ambient-text)]">
                    Use current GPS
                  </p>
                  <p className="text-[10px] font-cmono text-[var(--ambient-text-muted)] truncate">
                    {currentLocation.isLiveGps
                      ? `Active: ${currentLocation.city}`
                      : "Detect spots around you"}
                  </p>
                </div>
              </div>
              <i className="ti ti-chevron-right text-xs text-[var(--ambient-text-muted)]" />
            </button>

            {searchQuery.trim().length >= 2 ? (
              <div className="space-y-1">
                <p className="font-cmono text-[9px] uppercase tracking-wider text-[var(--ambient-text-muted)] px-1">
                  {isSearching ? "Searching…" : "Matches"}
                </p>
                {searchResults.length === 0 && !isSearching ? (
                  <p className="text-[11px] text-[var(--ambient-text-muted)] px-1">
                    No cities found.
                  </p>
                ) : (
                  searchResults.map((city, idx) => (
                    <button
                      key={`${city.city}-${idx}`}
                      type="button"
                      onClick={() => handlePickCity(city)}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/5 text-left cursor-pointer"
                    >
                      <span className="text-[12px] font-medium text-[var(--ambient-text)] truncate">
                        {city.city}
                        {city.region ? `, ${city.region}` : ""}
                      </span>
                      <span className="font-cmono text-[10px] text-[var(--ambient-text-muted)] shrink-0 ml-2">
                        {city.country}
                      </span>
                    </button>
                  ))
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <p className="font-cmono text-[9px] uppercase tracking-wider text-[var(--ambient-text-muted)] px-1">
                  Popular Cities
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {POPULAR_CITIES.map((city) => {
                    const active =
                      currentLocation.city.toLowerCase() === city.city.toLowerCase();
                    return (
                      <button
                        key={city.city}
                        type="button"
                        onClick={() => handlePickCity(city)}
                        className="flex items-center justify-between px-2.5 py-2 rounded-xl border text-left cursor-pointer active:scale-[0.98] transition-all"
                        style={
                          active
                            ? {
                                backgroundColor: "var(--ambient-accent)",
                                borderColor: "var(--ambient-accent)",
                                color: "var(--ambient-on-accent)",
                              }
                            : {
                                backgroundColor:
                                  "color-mix(in srgb, var(--ambient-surface) 55%, transparent)",
                                borderColor: "var(--ambient-border)",
                                color: "var(--ambient-text)",
                              }
                        }
                      >
                        <span className="text-[11px] font-display font-bold truncate">
                          {city.city}
                        </span>
                        <span className="font-cmono text-[9px] opacity-70 shrink-0 ml-1">
                          {city.country}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
