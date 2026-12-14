import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";
import type { UnifiedPlace, GemDraft } from "../types/place";
export type { GemDraft };
import { useLocationState } from "./LocationContext";
import {
  fetchNearbyPlaces,
  getSuratDemoGems,
} from "../services/placesService";
import { CURRENT_USER } from "../data/constants";

// ── Types ────────────────────────────────────────────────────────────────────
interface GemPanelContextValue {
  places: UnifiedPlace[];
  gems: UnifiedPlace[]; // Alias for backward compatibility
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  activeCategory: string;
  setActiveCategory: (category: string) => void;
  selectedGem: UnifiedPlace | null;
  openPanel: (gem: UnifiedPlace) => void;
  closePanel: () => void;
  activeRouteTarget: UnifiedPlace | null;
  startInAppRoute: (place: UnifiedPlace) => void;
  clearInAppRoute: () => void;
  toggleUpvote: (id: string | number) => void;
  likeGem: (id: string | number) => void;
  toggleBookmark: (id: string | number) => void;
  addGem: (draft: GemDraft) => UnifiedPlace;
  isLoadingPlaces: boolean;
  placesError: string | null;
  refreshPlaces: () => Promise<void>;
  demoMode: boolean;
  setDemoMode: (enabled: boolean) => void;
}

const GemPanelContext = createContext<GemPanelContextValue | null>(null);

export function GemPanelProvider({ children }: { children: ReactNode }) {
  const { currentLocation } = useLocationState();

  // Category filter
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeRouteTarget, setActiveRouteTarget] = useState<UnifiedPlace | null>(null);
  const [selectedId, setSelectedId] = useState<string | number | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const gemParam = params.get("gem");
      if (gemParam) {
        const num = Number(gemParam);
        return isNaN(num) ? gemParam : num;
      }
    } catch {
      // ignore
    }
    return null;
  });

  // User submitted community gems persisted in localStorage
  const [communityGems, setCommunityGems] = useState<UnifiedPlace[]>(() => {
    try {
      const stored = localStorage.getItem("localore_community_gems");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Upvoted and bookmarked place IDs persisted in localStorage
  const [upvotedIds, setUpvotedIds] = useState<Set<string | number>>(() => {
    try {
      const stored = localStorage.getItem("localore_upvoted_ids");
      return stored ? new Set(JSON.parse(stored)) : new Set([2, 6]);
    } catch {
      return new Set([2, 6]);
    }
  });

  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string | number>>(() => {
    try {
      const stored = localStorage.getItem("localore_bookmarked_ids");
      return stored ? new Set(JSON.parse(stored)) : new Set([2, 5]);
    } catch {
      return new Set([2, 5]);
    }
  });

  // Fetched external places
  const [externalPlaces, setExternalPlaces] = useState<UnifiedPlace[]>([]);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);

  // Demo mode: on by default when browsing Surat, otherwise off
  const isSurat = currentLocation.city.toLowerCase() === "surat";
  const [demoMode, setDemoMode] = useState<boolean>(true);

  // Load external places whenever location or category changes
  const loadPlaces = useCallback(async () => {
    setIsLoadingPlaces(true);
    setPlacesError(null);

    try {
      const results = await fetchNearbyPlaces(
        currentLocation.coordinates,
        activeCategory,
        7500
      );
      setExternalPlaces(results);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load places nearby.";
      setPlacesError(msg);
      setExternalPlaces([]);
    } finally {
      setIsLoadingPlaces(false);
    }
  }, [currentLocation.coordinates, activeCategory]);

  useEffect(() => {
    loadPlaces();
  }, [loadPlaces]);

  // Combine places:
  // If in Surat and demoMode is active, include Surat Demo Gems.
  // Include user submitted community gems for the current area.
  // Include real worldwide places from OpenStreetMap.
  const allPlaces = useMemo(() => {
    const list: UnifiedPlace[] = [];

    // Surat Demo Gems (only when in Surat and demoMode enabled)
    if (isSurat && demoMode) {
      const demoGems = getSuratDemoGems();
      list.push(...demoGems);
    }

    // Community submitted gems
    list.push(...communityGems);

    // OpenStreetMap places
    list.push(...externalPlaces);

    // Merge upvotes and bookmark states
    return list.map((place) => {
      const isUpvoted = upvotedIds.has(place.id);
      const isBookmarked = bookmarkedIds.has(place.id);
      return {
        ...place,
        isUpvoted,
        isBookmarked,
        upvotes: place.upvotes + (isUpvoted && place.source === "osm" ? 1 : 0),
      };
    });
  }, [isSurat, demoMode, communityGems, externalPlaces, upvotedIds, bookmarkedIds]);

  const selectedGem = allPlaces.find((p) => p.id === selectedId) ?? null;

  const openPanel = (gem: UnifiedPlace) => {
    setSelectedId(gem.id);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("gem", String(gem.id));
      window.history.replaceState({}, "", url.toString());
    } catch {
      // ignore
    }
  };
  const closePanel = () => {
    setSelectedId(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete("gem");
      window.history.replaceState({}, "", url.toString());
    } catch {
      // ignore
    }
  };

  const startInAppRoute = (place: UnifiedPlace) => {
    setActiveRouteTarget(place);
    closePanel();
  };

  const clearInAppRoute = () => {
    setActiveRouteTarget(null);
  };

  const toggleUpvote = (id: string | number) => {
    setUpvotedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      try {
        localStorage.setItem(
          "localore_upvoted_ids",
          JSON.stringify(Array.from(next))
        );
      } catch {
        // ignore
      }
      return next;
    });
  };

  const likeGem = (id: string | number) => {
    setUpvotedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      try {
        localStorage.setItem(
          "localore_upvoted_ids",
          JSON.stringify(Array.from(next))
        );
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleBookmark = (id: string | number) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      try {
        localStorage.setItem(
          "localore_bookmarked_ids",
          JSON.stringify(Array.from(next))
        );
      } catch {
        // ignore
      }
      return next;
    });
  };

  const ASPECT_RATIOS = [
    "aspect-[3/4]",
    "aspect-[4/5]",
    "aspect-square",
    "aspect-[4/3]",
    "aspect-[16/9]",
  ];

  const addGem = (draft: GemDraft): UnifiedPlace => {
    const baseTags = [
      "CommunityGem",
      draft.category.replace(/\s+/g, ""),
      ...(draft.tags ?? []),
    ];
    const normalizedTags = Array.from(
      new Set(
        baseTags
          .map((t) => t.trim().replace(/^#+/, ""))
          .filter(Boolean)
          .map((t) => `#${t}`)
      )
    );

    const newGem: UnifiedPlace = {
      id: `community-${Date.now()}`,
      title: draft.title.trim(),
      category: draft.category,
      area: draft.area.trim(),
      city: draft.city?.trim() || currentLocation.city,
      coordinates: draft.coordinates ?? currentLocation.coordinates,
      source: "community",
      image: draft.image.trim(),
      description: draft.description.trim(),
      hours: draft.hours.trim() || "Open 24/7",
      address: draft.address?.trim() || undefined,
      website: draft.website?.trim() || undefined,
      reelUrl: draft.reelUrl?.trim() || undefined,
      videoUrl: draft.videoUrl?.trim() || undefined,
      tags: normalizedTags,
      upvotes: 1,
      author: CURRENT_USER.name,
      authorInitials: CURRENT_USER.initials,
      isBookmarked: false,
      isUpvoted: true,
      aspectRatio:
        ASPECT_RATIOS[Math.floor(Math.random() * ASPECT_RATIOS.length)],
    };

    setCommunityGems((prev) => {
      const next = [newGem, ...prev];
      try {
        localStorage.setItem("localore_community_gems", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    return newGem;
  };

  return (
    <GemPanelContext.Provider
      value={{
        places: allPlaces,
        gems: allPlaces,
        searchQuery,
        setSearchQuery,
        activeCategory,
        setActiveCategory,
        selectedGem,
        openPanel,
        closePanel,
        activeRouteTarget,
        startInAppRoute,
        clearInAppRoute,
        toggleUpvote,
        likeGem,
        toggleBookmark,
        addGem,
        isLoadingPlaces,
        placesError,
        refreshPlaces: loadPlaces,
        demoMode,
        setDemoMode,
      }}
    >
      {children}
    </GemPanelContext.Provider>
  );
}

export function useGemPanel(): GemPanelContextValue {
  const ctx = useContext(GemPanelContext);
  if (!ctx) {
    throw new Error("useGemPanel must be used inside <GemPanelProvider>");
  }
  return ctx;
}
