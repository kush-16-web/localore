import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import MasonryGrid from "../../components/MasonryGrid";
import ExploreHeader from "../../components/Layout/ExploreHeader";
import MapPeekHero from "../../components/Explore/MapPeekHero";
import WalkTrailCard from "../../components/Explore/WalkTrailCard";
import { useGemPanel } from "../../context/GemPanelContext";
import { useLocationState } from "../../context/LocationContext";
import { PLACE_CATEGORIES, type UnifiedPlace } from "../../types/place";
import { formatDistance } from "../../utils/geo";

const MOBILE_PILL_LABELS: Record<string, string> = {
  All: "All",
  "Cafés and food": "Cafés",
  "Nature and parks": "Nature",
  "Scenic viewpoints": "Sunset",
  "Arts and culture": "Culture",
  "Historic places": "Historic",
  "Interesting local attractions": "Attractions",
};

// Category aliases for demo compatibility
function matchesCategory(placeCat: string, activeCat: string): boolean {
  if (activeCat === "All") return true;
  const p = placeCat.toLowerCase();
  const a = activeCat.toLowerCase();
  if (p === a) return true;

  if (a.includes("food") || a.includes("café")) {
    return p.includes("food") || p.includes("café") || p.includes("restaurant");
  }
  if (a.includes("nature") || a.includes("park")) {
    return p.includes("nature") || p.includes("park") || p.includes("quiet");
  }
  if (a.includes("viewpoint")) {
    return p.includes("viewpoint") || p.includes("sunset") || p.includes("scenic");
  }
  if (a.includes("historic")) {
    return p.includes("heritage") || p.includes("historic") || p.includes("monument");
  }
  if (a.includes("arts") || a.includes("culture")) {
    return p.includes("arts") || p.includes("culture") || p.includes("museum");
  }
  if (a.includes("attractions")) {
    return p.includes("attraction") || p.includes("adventures");
  }

  return false;
}

export default function Explore() {
  const {
    places,
    searchQuery,
    activeCategory,
    setActiveCategory,
    openPanel,
    toggleUpvote,
    toggleBookmark,
    isLoadingPlaces,
    placesError,
    refreshPlaces,
    demoMode,
    setDemoMode,
  } = useGemPanel();

  const {
    currentLocation,
    requestDeviceLocation,
    isDetectingLocation,
    openCityModal,
  } = useLocationState();

  const isSurat = currentLocation.city.toLowerCase() === "surat";
  const query = searchQuery.trim().toLowerCase();

  // Filter and score places
  const filteredPlaces = useMemo(() => {
    return places
      .filter((place) => matchesCategory(place.category, activeCategory))
      .map((place, index) => {
        if (!query) return { place, score: 0, index };

        const title = place.title.toLowerCase();
        const tags = (place.tags ?? []).join(" ").toLowerCase();
        const category = place.category.toLowerCase();
        const area = place.area.toLowerCase();
        const description = place.description.toLowerCase();
        const other = `${place.hours} ${place.author}`.toLowerCase();
        const fields = [title, tags, category, area, description, other];
        const queryTerms = query.split(/\s+/).filter(Boolean);
        let score = 0;

        if (title === query) score += 1000;
        else if (title.startsWith(query)) score += 800;
        else if (title.includes(query)) score += 650;
        if (tags.includes(query)) score += 500;
        if (category.includes(query)) score += 400;
        if (area.includes(query)) score += 350;
        if (description.includes(query)) score += 250;
        if (other.includes(query)) score += 100;

        if (queryTerms.length > 1) {
          queryTerms.forEach((term) => {
            if (title.includes(term)) score += 120;
            else if (tags.includes(term)) score += 90;
            else if (category.includes(term) || area.includes(term)) score += 70;
            else if (description.includes(term)) score += 40;
            else if (fields.some((field) => field.includes(term))) score += 15;
          });
        }

        return { place, score, index };
      })
      .filter(({ score }) => !query || score > 0)
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map(({ place }) => place);
  }, [places, activeCategory, query]);

  const spotlightPlaces = useMemo(() => filteredPlaces.slice(0, 6), [filteredPlaces]);

  // Mobile Draggable Explore Sheet state — pure GPU translate3d (zero layout reflow/jump)
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [sheetDragY, setSheetDragY] = useState(0);
  const [isSheetDragging, setIsSheetDragging] = useState(false);
  const [mobileHeight, setMobileHeight] = useState(640);
  const mobileWrapRef = useRef<HTMLDivElement>(null);
  const sheetScrollRef = useRef<HTMLDivElement>(null);
  const sheetDragStartRef = useRef<{ y: number; startExpanded: boolean } | null>(null);

  useEffect(() => {
    const el = mobileWrapRef.current;
    if (!el) return;
    const update = () => setMobileHeight(el.clientHeight || 640);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const peekOffsetPx = Math.round(mobileHeight * 0.41);
  const baseOffsetPx = sheetExpanded ? 0 : peekOffsetPx;
  const clampedOffsetPx = Math.max(0, Math.min(peekOffsetPx + 36, baseOffsetPx + sheetDragY));

  const handleSheetTouchStart = (e: React.TouchEvent<HTMLDivElement>, fromHandle = false) => {
    const scrollTop = sheetScrollRef.current?.scrollTop ?? 0;
    if (!fromHandle && sheetExpanded && scrollTop > 2) {
      sheetDragStartRef.current = null;
      return;
    }
    sheetDragStartRef.current = {
      y: e.touches[0].clientY,
      startExpanded: sheetExpanded,
    };
    setIsSheetDragging(true);
  };

  const handleSheetTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = sheetDragStartRef.current;
    if (!start) return;
    const dy = e.touches[0].clientY - start.y;
    setSheetDragY(dy);
  };

  const handleSheetTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = sheetDragStartRef.current;
    sheetDragStartRef.current = null;
    setIsSheetDragging(false);
    if (!start) return;

    const dy = e.changedTouches[0].clientY - start.y;
    if (!start.startExpanded && dy < -50) {
      setSheetExpanded(true);
    } else if (start.startExpanded && dy > 65) {
      setSheetExpanded(false);
    }
    setSheetDragY(0);
  };

  // Gliding active capsule measurement for mobile category strip
  const pillStripRef = useRef<HTMLDivElement>(null);
  const pillBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pillSlider, setPillSlider] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });

  useLayoutEffect(() => {
    const btn = pillBtnRefs.current[activeCategory];
    if (!btn) return;
    setPillSlider({ left: btn.offsetLeft, width: btn.offsetWidth });
  }, [activeCategory, places.length]);

  const mobileCategoryPills = (
      <div className="px-4 pt-1 pb-2.5 overflow-x-auto scrollbar-none shrink-0">
        <div
          ref={pillStripRef}
          className="relative inline-flex items-center gap-1.5 p-0.5"
        >
          {pillSlider.width > 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0.5 bottom-0.5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: `translateX(${pillSlider.left - 2}px)`,
                width: `${pillSlider.width}px`,
                backgroundColor: "var(--ambient-accent)",
              }}
            />
          )}
          {PLACE_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat;
            const label = MOBILE_PILL_LABELS[cat] ?? cat;
            return (
              <button
                key={cat}
                ref={(el) => {
                  pillBtnRefs.current[cat] = el;
                }}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className="relative z-10 shrink-0 px-3 py-1 rounded-full text-[11px] font-cmono font-bold border cursor-pointer active:scale-95 transition-colors duration-200"
                style={
                  isActive
                    ? {
                      backgroundColor: "transparent",
                      borderColor: "transparent",
                      color: "var(--ambient-on-accent)",
                    }
                    : {
                      backgroundColor: "color-mix(in srgb, var(--ambient-surface-raised) 70%, transparent)",
                      borderColor: "var(--ambient-border)",
                      color: "var(--ambient-text-muted)",
                    }
                }
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      );

      const feedBody = (
      <>
        {/* Error banner if network/provider failed */}
        {placesError && (
          <div className="m-4 p-4 rounded-2xl bg-amber-950/30 border border-amber-800/40 text-amber-200/90 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <i className="ti ti-info-circle text-base text-amber-400" />
              <span>{placesError} Showing available cached or local spots.</span>
            </div>
            <button
              onClick={() => refreshPlaces()}
              className="px-2.5 py-1 rounded-lg bg-amber-900/60 hover:bg-amber-800/60 text-amber-100 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading skeleton state */}
        {isLoadingPlaces && places.length === 0 ? (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-pulse">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div
                key={n}
                className="rounded-2xl border p-3 space-y-3"
                style={{
                  backgroundColor: "var(--ambient-surface)",
                  borderColor: "var(--ambient-border)",
                }}
              >
                <div
                  className="w-full h-44 rounded-xl"
                  style={{ backgroundColor: "var(--ambient-surface-raised)" }}
                />
                <div
                  className="h-4 rounded-md w-3/4"
                  style={{ backgroundColor: "var(--ambient-surface-raised)" }}
                />
                <div
                  className="h-3 rounded-md w-1/2"
                  style={{ backgroundColor: "var(--ambient-surface-raised)" }}
                />
              </div>
            ))}
          </div>
        ) : (
          <MasonryGrid
            gems={filteredPlaces as unknown as UnifiedPlace[]}
            emptyMessage={
              query
                ? `No places found for “${searchQuery.trim()}” in ${currentLocation.city}.`
                : `No places found for “${activeCategory}” in ${currentLocation.city}.`
            }
            emptyHint="Try switching to another category, expanding your search, or pick a different city."
            onGemSelect={openPanel}
            onBookmarkToggle={toggleBookmark}
            onUpvoteToggle={toggleUpvote}
          />
        )}
      </>
      );

      return (
      <div className="h-full flex flex-col overflow-hidden font-sans">
        {/* ── MOBILE: Real Live Map Background + Draggable Explore Sheet ── */}
        <div ref={mobileWrapRef} className="md:hidden relative flex-1 overflow-hidden">
          {/* Top Live Map (46% visible when sheet is in peek) */}
          <div className="absolute inset-x-0 top-0 h-[48%] z-0">
            <MapPeekHero
              currentLocation={currentLocation}
              places={filteredPlaces}
              onOpenCityModal={openCityModal}
              onSelectPlace={openPanel}
              onRequestGps={requestDeviceLocation}
              isDetectingLocation={isDetectingLocation}
            />
          </div>

          {/* Draggable Explore Sheet (GPU translate3d only — zero layout jump) */}
          <div
            onTouchStart={(e) => handleSheetTouchStart(e, false)}
            onTouchMove={handleSheetTouchMove}
            onTouchEnd={handleSheetTouchEnd}
            className="
            absolute inset-0 z-20 flex flex-col
            rounded-t-[24px] border-t shadow-[0_-14px_40px_rgba(0,0,0,0.45)]
            overflow-hidden will-change-transform
          "
            style={{
              transform: `translate3d(0, ${clampedOffsetPx}px, 0)`,
              transition: isSheetDragging
                ? "none"
                : "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
              backgroundColor: "var(--ambient-bg)",
              borderColor: "var(--ambient-border)",
            }}
          >
            {/* Sheet Drag Handle + Expand/Collapse Tap Bar */}
            <div
              onTouchStart={(e) => {
                e.stopPropagation();
                handleSheetTouchStart(e, true);
              }}
              onClick={() => setSheetExpanded((v) => !v)}
              className="shrink-0 pt-2.5 pb-1.5 flex flex-col items-center gap-1 cursor-grab active:cursor-grabbing"
            >
              <div
                className="w-10 h-1 rounded-full opacity-40"
                style={{ backgroundColor: "var(--ambient-text-muted)" }}
              />
            </div>

            {mobileCategoryPills}

            {/* Scrollable once expanded; locked in peek so swiping up lifts the sheet */}
            <div
              ref={sheetScrollRef}
              className={`flex-1 pb-24 ${sheetExpanded ? "overflow-y-auto scrollbar-none" : "overflow-y-hidden"
                }`}
            >
              {spotlightPlaces.length > 0 && (
                <section className="px-4 pt-1 pb-2">
                  <div className="flex items-baseline justify-between mb-2">
                    <h2
                      className="text-[20px] leading-none font-display font-bold tracking-tight"
                      style={{ color: "var(--ambient-text)" }}
                    >
                      Near you right now
                    </h2>
                    <span
                      className="text-[11px] font-cmono"
                      style={{ color: "var(--ambient-text-muted)" }}
                    >
                      {filteredPlaces.length} spots
                    </span>
                  </div>

                  < div className="flex gap-3 overflow-x-auto snap-x snap-mandatory scrollbar-none pb-1">
                    {spotlightPlaces.map((place) => (
                      <button
                        key={place.id}
                        type="button"
                        onClick={() => openPanel(place)}
                        className="snap-start shrink-0 w-[220px] text-left rounded-2xl liquid-glass overflow-hidden cursor-pointer active:scale-[0.98] transition-transform"
                      >
                        <div className="h-[118px] w-full overflow-hidden">
                          <img
                            src={place.image}
                            alt={place.title}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-2.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3
                              className="text-[15px] leading-snug font-display font-bold truncate"
                              style={{ color: "var(--ambient-text)" }}
                            >
                              {place.title}
                            </h3>
                            {place.distanceKm !== undefined && (
                              <span
                                className="shrink-0 text-[10px] font-cmono"
                                style={{ color: "var(--ambient-text-muted)" }}
                              >
                                {formatDistance(place.distanceKm)}
                              </span>
                            )}
                          </div>
                          <p
                            className="text-[11px] truncate mt-0.5"
                            style={{ color: "var(--ambient-text-muted)" }}
                          >
                            {place.description || `${place.category} · ${place.area}`}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {filteredPlaces.length >= 2 && (
                <div className="px-4 pt-1 pb-2">
                  <WalkTrailCard places={filteredPlaces} onSelectPlace={openPanel} />
                </div>
              )}

              {isSurat && (
                <div className="px-4 pt-1 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setDemoMode(!demoMode)}
                    className="text-[10px] font-cmono underline-offset-2 hover:underline cursor-pointer opacity-70"
                    style={{ color: "var(--ambient-text-muted)" }}
                  >
                    {demoMode ? "demo on" : "demo off"}
                  </button>
                </div>
              )}

              {feedBody}
            </div>
          </div>
        </div>

        {/* ── DESKTOP: Classic Explore Header + Masonry Grid ── */}
        <div className="hidden md:block flex-1 overflow-y-auto scrollbar-thin pb-6">
          <ExploreHeader
            activeTab={activeCategory}
            onTabChange={setActiveCategory}
            currentLocation={currentLocation}
            isDetectingLocation={isDetectingLocation}
            onRequestDeviceLocation={requestDeviceLocation}
            onOpenCityModal={openCityModal}
            isSurat={isSurat}
            demoMode={demoMode}
            onToggleDemoMode={() => setDemoMode(!demoMode)}
          />
          {feedBody}
        </div>
      </div>
      );
}
