import { useState, useEffect, useRef } from "react";
import { useLocationState } from "../../context/LocationContext";
import {
  searchCities,
  POPULAR_CITIES,
} from "../../services/locationService";
import type { CityLocation } from "../../types/place";

import type { CityModalAnchor } from "../../context/LocationContext";

interface CitySelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRect?: CityModalAnchor | null;
}

export default function CitySelectorModal({
  isOpen,
  onClose,
  anchorRect = null,
}: CitySelectorModalProps) {
  const {
    currentLocation,
    isDetectingLocation,
    locationError,
    requestDeviceLocation,
    selectCity,
    clearLocationError,
  } = useLocationState();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CityLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [entered, setEntered] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const raf = requestAnimationFrame(() => setEntered(true));
      setTimeout(() => inputRef.current?.focus(), 110);
      clearLocationError();
      return () => cancelAnimationFrame(raf);
    } else {
      setEntered(false);
    }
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
        const results = await searchCities(trimmed);
        setSearchResults(results);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  if (!isOpen) return null;

  const handlePickCity = (loc: CityLocation) => {
    selectCity(loc);
    onClose();
  };

  const handleGpsClick = async () => {
    await requestDeviceLocation();
    onClose();
  };

  const vh = typeof window !== "undefined" ? window.innerHeight : 844;
  const vw = typeof window !== "undefined" ? window.innerWidth : 390;
  const opensUpward = Boolean(anchorRect && anchorRect.top > vh * 0.5);

  // Position sheet directly at the tapped pill (upward on /map bottom pill, downward on Home top pill)
  const cardPositionStyle: React.CSSProperties = anchorRect
    ? opensUpward
      ? {
          position: "fixed",
          bottom: `${Math.max(16, vh - anchorRect.top + 8)}px`,
          left: "50%",
          transform: entered
            ? "translateX(-50%) scale(1)"
            : "translateX(-50%) scale(0.72)",
          transformOrigin: "bottom center",
        }
      : {
          position: "fixed",
          top: `${Math.max(16, anchorRect.bottom + 8)}px`,
          left: `${Math.min(Math.max(12, anchorRect.left), Math.max(12, vw - 448 - 12))}px`,
          transform: entered ? "scale(1)" : "scale(0.72)",
          transformOrigin: "top left",
        }
    : {
        position: "relative",
        marginTop: "4.5rem",
        transform: entered ? "scale(1)" : "scale(0.85)",
        transformOrigin: "top center",
      };

  return (
    <div
      className={`fixed inset-0 z-[999] flex items-start justify-center px-3.5 transition-all duration-250 ${
        entered ? "bg-black/45 backdrop-blur-sm opacity-100" : "bg-black/0 opacity-0"
      }`}
      onClick={onClose}
    >
      <div
        style={cardPositionStyle}
        className={`liquid-glass w-[calc(100vw-28px)] max-w-md rounded-3xl overflow-hidden font-sans transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          entered ? "opacity-100" : "opacity-0"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Search + Close Row */}
        <div className="flex items-center gap-2 px-4 pt-3.5 pb-3 border-b border-[var(--ambient-border)]">
          <i className="ti ti-search text-sm text-[var(--ambient-text-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any city (Tokyo, London, Surat)…"
            className="flex-1 bg-transparent outline-none text-[13px] text-[var(--ambient-text)] placeholder:text-[var(--ambient-text-muted)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="text-xs text-[var(--ambient-text-muted)] hover:text-[var(--ambient-text)] cursor-pointer"
              aria-label="Clear"
            >
              <i className="ti ti-x" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-7 h-7 rounded-full border border-[var(--ambient-border)] text-[var(--ambient-text-muted)] hover:text-[var(--ambient-text)] grid place-items-center cursor-pointer shrink-0"
          >
            <i className="ti ti-x text-xs" />
          </button>
        </div>

        {/* Body */}
        <div className="p-3.5 space-y-3 max-h-[68dvh] overflow-y-auto scrollbar-none">
          {/* Show error only if GPS actually failed */}
          {locationError && (
            <div className="flex items-start gap-2.5 p-2.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-[var(--ambient-text)]">
              <i className="ti ti-alert-triangle text-sm text-red-400 shrink-0 mt-0.5" />
              <span className="flex-1 leading-snug">{locationError}</span>
              <button
                type="button"
                onClick={clearLocationError}
                className="text-[var(--ambient-text-muted)] hover:text-[var(--ambient-text)] cursor-pointer"
              >
                <i className="ti ti-x text-xs" />
              </button>
            </div>
          )}

          {/* Use current GPS row */}
          <button
            type="button"
            onClick={handleGpsClick}
            disabled={isDetectingLocation}
            className="w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-2xl border border-[var(--ambient-border)] hover:opacity-90 transition-all cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: "color-mix(in srgb, var(--ambient-surface) 70%, transparent)",
            }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-[var(--ambient-accent)] text-[var(--ambient-on-accent)] grid place-items-center shrink-0">
                <i
                  className={`ti ${
                    isDetectingLocation ? "ti-loader-2 animate-spin" : "ti-current-location"
                  } text-sm`}
                />
              </span>
              <div className="text-left min-w-0">
                <p className="text-[12px] font-display font-bold text-[var(--ambient-text)]">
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

          {/* Search Results */}
          {searchQuery.trim().length >= 2 ? (
            <div className="space-y-1.5">
              <p className="font-cmono text-[10px] uppercase tracking-wider text-[var(--ambient-text-muted)] px-1">
                {isSearching ? "Searching…" : "Matches"}
              </p>
              {searchResults.length === 0 && !isSearching ? (
                <p className="text-xs text-[var(--ambient-text-muted)] px-1 py-2">
                  No cities found for “{searchQuery}”.
                </p>
              ) : (
                <div className="space-y-1">
                  {searchResults.map((city, idx) => (
                    <button
                      key={`${city.city}-${idx}`}
                      type="button"
                      onClick={() => handlePickCity(city)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-transparent hover:border-[var(--ambient-border)] text-left cursor-pointer transition-colors"
                    >
                      <span className="text-[13px] font-medium text-[var(--ambient-text)] truncate">
                        {city.city}
                        {city.region ? `, ${city.region}` : ""}
                      </span>
                      <span className="font-cmono text-[10px] text-[var(--ambient-text-muted)] shrink-0 ml-2">
                        {city.country}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Popular Cities 2-Column Grid */
            <div className="space-y-1.5">
              <p className="font-cmono text-[10px] uppercase tracking-wider text-[var(--ambient-text-muted)] px-1">
                Popular Cities
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {POPULAR_CITIES.map((city) => {
                  const isActive =
                    currentLocation.city.toLowerCase() === city.city.toLowerCase();
                  return (
                    <button
                      key={city.city}
                      type="button"
                      onClick={() => handlePickCity(city)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl border text-left cursor-pointer active:scale-[0.98] transition-all"
                      style={
                        isActive
                          ? {
                              backgroundColor: "var(--ambient-accent)",
                              borderColor: "var(--ambient-accent)",
                              color: "var(--ambient-on-accent)",
                            }
                          : {
                              backgroundColor:
                                "color-mix(in srgb, var(--ambient-surface) 60%, transparent)",
                              borderColor: "var(--ambient-border)",
                              color: "var(--ambient-text)",
                            }
                      }
                    >
                      <span className="text-[12px] font-display font-bold truncate">
                        {city.city}
                      </span>
                      <span className="font-cmono text-[9px] opacity-70 shrink-0 ml-1.5">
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
  );
}
