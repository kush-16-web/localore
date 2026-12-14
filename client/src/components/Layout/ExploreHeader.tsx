import { PLACE_CATEGORIES, type CityLocation } from "../../types/place";

const CATEGORY_ICONS: Record<string, string> = {
  All: "ti-compass",
  "Cafés and food": "ti-coffee",
  "Nature and parks": "ti-trees",
  "Scenic viewpoints": "ti-eye",
  "Arts and culture": "ti-palette",
  "Historic places": "ti-building-monument",
  "Interesting local attractions": "ti-sparkles",
};

const CATEGORY_SHORT_NAMES: Record<string, string> = {
  All: "All",
  "Cafés and food": "Cafés",
  "Nature and parks": "Nature",
  "Scenic viewpoints": "Viewpoints",
  "Arts and culture": "Culture",
  "Historic places": "Historic",
  "Interesting local attractions": "Attractions",
};

export interface ExploreHeaderProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  currentLocation: CityLocation;
  isDetectingLocation: boolean;
  onRequestDeviceLocation: () => void;
  onOpenCityModal: () => void;
  isSurat?: boolean;
  demoMode?: boolean;
  onToggleDemoMode?: () => void;
}

const formatLocationTitle = (loc: CityLocation): string => {
  if (loc.isLiveGps) {
    if (loc.city) {
      return `${loc.city}${loc.region ? `, ${loc.region}` : loc.country ? `, ${loc.country}` : ""}`;
    }
    return loc.displayName || "My Location";
  }
  if (loc.city) {
    return `${loc.city}${loc.region ? `, ${loc.region}` : loc.country ? `, ${loc.country}` : ""}`;
  }
  if (loc.displayName) {
    const parts = loc.displayName.split(",").map((p) => p.trim());
    return parts.slice(0, 2).join(", ");
  }
  return "Select location";
};

export default function ExploreHeader({
  activeTab,
  onTabChange,
  currentLocation,
  isDetectingLocation,
  onRequestDeviceLocation,
  onOpenCityModal,
  isSurat,
  demoMode,
  onToggleDemoMode,
}: ExploreHeaderProps) {
  const locationTitle = formatLocationTitle(currentLocation);

  return (
    <div className="px-4 pt-3.5 pb-2.5 bg-[var(--ambient-bg)]/90 backdrop-blur-md border-b border-white/[0.06] shrink-0 space-y-3 font-sans">
      {/* ── Row 1: Location Info & Near Me Action ────────────────────── */}
      <div className="flex items-center justify-between gap-3">
        {/* Left: Location Pin & City */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenCityModal}
            aria-label="Open city selector"
            className="w-8 h-8 rounded-full bg-[var(--ambient-surface)] hover:bg-[#281A12] border border-[var(--ambient-border)] hover:border-[var(--ambient-accent)]/60 flex items-center justify-center shrink-0 transition-colors cursor-pointer group active:scale-95"
          >
            <i className="ti ti-map-pin text-[var(--ambient-accent)] text-base group-hover:scale-110 transition-transform" />
          </button>

          <div className="min-w-0 text-left">
            <div className="flex items-center gap-1.5">
              <strong className="text-sm font-bold text-[var(--ambient-text)] truncate tracking-wide">
                {locationTitle}
              </strong>
              {currentLocation.isLiveGps && (
                <span
                  className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0"
                  title="Live GPS location"
                />
              )}
            </div>

            <div className="flex items-center gap-2 mt-0.5">
              <button
                type="button"
                onClick={onOpenCityModal}
                className="flex items-center gap-1 text-[11px] text-[var(--ambient-text-muted)] hover:text-[var(--ambient-accent)] transition-colors cursor-pointer group"
              >
                <span>Change location</span>
                <i className="ti ti-chevron-down text-[10px] group-hover:translate-y-0.5 transition-transform" />
              </button>

              {isSurat && onToggleDemoMode && (
                <button
                  type="button"
                  onClick={onToggleDemoMode}
                  title={`Developer Demo Mode: ${demoMode ? "ON" : "OFF"}`}
                  className={`text-[10px] px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                    demoMode
                      ? "text-[var(--ambient-accent)]/90 bg-[var(--ambient-accent)]/10 border border-[var(--ambient-accent)]/25"
                      : "text-[var(--ambient-text-muted)] hover:text-[var(--ambient-text-muted)]"
                  }`}
                >
                  demo {demoMode ? "on" : "off"}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Near Me Action Pill */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onRequestDeviceLocation}
            disabled={isDetectingLocation}
            className={`
              flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold
              transition-all active:scale-95 cursor-pointer shadow-sm
              ${
                currentLocation.isLiveGps
                  ? "bg-[var(--ambient-accent)]/15 border border-[var(--ambient-accent)]/50 text-[var(--ambient-accent)] hover:bg-[var(--ambient-accent)]/25"
                  : "bg-[var(--ambient-accent)] hover:opacity-90 text-[var(--ambient-on-accent)]"
              }
              ${isDetectingLocation ? "opacity-75 cursor-wait" : ""}
            `}
          >
            <i
              className={`ti ${
                isDetectingLocation ? "ti-loader animate-spin" : "ti-crosshair"
              } text-sm`}
            />
            <span>{isDetectingLocation ? "Locating..." : "Near me"}</span>
            {currentLocation.isLiveGps && !isDetectingLocation && (
              <span
                className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse ml-0.5"
                title="Live GPS active"
              />
            )}
          </button>
        </div>
      </div>

      {/* ── Row 2: Category Filter Horizontal Scroll ────────────────── */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 -mx-4 px-4">
        {PLACE_CATEGORIES.map((cat) => {
          const isActive = activeTab === cat;
          const icon = CATEGORY_ICONS[cat] || "ti-tag";
          const shortLabel = CATEGORY_SHORT_NAMES[cat] || cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onTabChange(cat)}
              className={`
                flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium
                whitespace-nowrap transition-all duration-150 border cursor-pointer active:scale-95
                ${
                  isActive
                    ? "bg-[var(--ambient-surface-raised)] text-[var(--ambient-accent)] border-[var(--ambient-accent)]/50 ring-1 ring-[var(--ambient-accent)]/20 shadow-sm"
                    : "bg-transparent text-[var(--ambient-text-muted)] border-[var(--ambient-border)] hover:bg-[var(--ambient-surface)] hover:text-[var(--ambient-text)]"
                }
              `}
            >
              <i className={`ti ${icon} text-xs`} />
              <span>{shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
