import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import type { AmbientPalette, AmbientThemeState, ThemeLevel, ThemeMode } from "../types/theme";
import { DEFAULT_AMBIENT_PALETTE, LIGHT_AMBIENT_PALETTE } from "../types/theme";
import { getContrastTextForRgbString } from "../utils/colorEngine";
import { useGemPanel } from "./GemPanelContext";
import { useLocationState } from "./LocationContext";
import {
  extractImagePalette,
  derivePaletteFromRgb,
  generateCollectiveCategoryPalette,
} from "../services/ambientThemeService";

interface AmbientThemeContextValue extends AmbientThemeState {
  themeMode: ThemeMode;
  toggleThemeMode: () => void;
  categoryAmbientEnabled: boolean;
  toggleCategoryAmbient: () => void;
  categoryCoverImage: string | null;
  triggerSurpriseMe: () => void;
  setCategoryTheme: (category: string) => void;
  resetToDefault: () => void;
}

const AmbientThemeContext = createContext<AmbientThemeContextValue | null>(null);

export function AmbientThemeProvider({ children }: { children: ReactNode }) {
  const { places, activeCategory, selectedGem, openPanel } = useGemPanel();
  const { currentLocation } = useLocationState();

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem("localore_theme_mode");
      return saved === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });
  const [categoryAmbientEnabled, setCategoryAmbientEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem("localore_category_ambient") !== "0";
    } catch {
      return true;
    }
  });
  const [level, setLevel] = useState<ThemeLevel>(1);
  const [palette, setPalette] = useState<AmbientPalette>(DEFAULT_AMBIENT_PALETTE);
  const [categoryCoverImage, setCategoryCoverImage] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [surpriseMeActive, setSurpriseMeActive] = useState(false);

  // Track async request IDs to prevent stale overwrites
  const currentRequestIdRef = useRef<number>(0);

  // Sync data-theme attribute for Pure Black vs Warm Stone Paper
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", themeMode);
    try {
      localStorage.setItem("localore_theme_mode", themeMode);
    } catch {
      // ignore
    }
  }, [themeMode]);

  const toggleThemeMode = useCallback(() => {
    setThemeMode((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const toggleCategoryAmbient = useCallback(() => {
    setCategoryAmbientEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("localore_category_ambient", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // ── CSS Custom Properties Synchronization ──────────────────────────────────
  useEffect(() => {
    const root = document.documentElement;
    const onAccent = getContrastTextForRgbString(palette.primaryRgb.join(","));
    root.style.setProperty("--ambient-bg", palette.ambientBg);
    root.style.setProperty("--ambient-surface", palette.ambientSurface);
    root.style.setProperty("--ambient-surface-raised", palette.ambientSurfaceRaised);
    root.style.setProperty("--ambient-accent", palette.ambientAccent);
    root.style.setProperty("--ambient-on-accent", onAccent);
    root.style.setProperty("--ambient-accent-muted", palette.ambientAccentMuted);
    root.style.setProperty("--ambient-border", palette.ambientBorder);
    root.style.setProperty("--ambient-glow", palette.ambientGlow);
    root.style.setProperty("--ambient-text", palette.ambientText);
    root.style.setProperty("--ambient-text-muted", palette.ambientTextMuted);
    root.style.setProperty("--ambient-svg-color", palette.ambientSvgColor);
  }, [palette]);

  // ── Theme Determination Engine (Selected Gem > Category > Default) ─────────
  useEffect(() => {
    const requestId = ++currentRequestIdRef.current;
    
    // Defer transition state to avoid cascading render lint warning
    const rafId = requestAnimationFrame(() => {
      setIsTransitioning(true);
    });

    const transitionTimer = setTimeout(() => {
      setIsTransitioning(false);
    }, 550);

    async function computeTheme() {
      const baseline = themeMode === "light" ? LIGHT_AMBIENT_PALETTE : DEFAULT_AMBIENT_PALETTE;

      // Level 3 — Individual Gem Theme (Highest Priority)
      if (selectedGem) {
        setLevel(3);
        const extracted = await extractImagePalette(selectedGem.image);
        if (requestId !== currentRequestIdRef.current) return;

        if (extracted.length > 0) {
          const gemPalette = derivePaletteFromRgb(extracted[0], extracted[1] ?? extracted[0]);
          setPalette(gemPalette);
        } else {
          // If image extraction fails (e.g. CORS), gracefully derive from category or baseline
          if (activeCategory && activeCategory !== "All") {
            const catPal = await generateCollectiveCategoryPalette(
              currentLocation.city,
              activeCategory,
              places
            );
            if (requestId !== currentRequestIdRef.current) return;
            setPalette(catPal);
          } else {
            setPalette(baseline);
          }
        }
        return;
      }

      // Level 2 — Whole-App Category Ambient Theme (when enabled)
      if (categoryAmbientEnabled && activeCategory && activeCategory !== "All") {
        setLevel(2);
        const target = activeCategory.toLowerCase();
        const leadPlace = places.find((p) => {
          const pc = p.category.toLowerCase();
          if (pc === target) return true;
          if (target.includes("food") || target.includes("café")) {
            return pc.includes("food") || pc.includes("café") || pc.includes("restaurant");
          }
          if (target.includes("nature") || target.includes("park")) {
            return pc.includes("nature") || pc.includes("park") || pc.includes("quiet");
          }
          if (target.includes("viewpoint")) {
            return pc.includes("viewpoint") || pc.includes("sunset") || pc.includes("scenic");
          }
          if (target.includes("historic")) {
            return pc.includes("heritage") || pc.includes("historic");
          }
          if (target.includes("culture") || target.includes("arts")) {
            return pc.includes("arts") || pc.includes("culture") || pc.includes("museum");
          }
          return false;
        });
        setCategoryCoverImage(leadPlace?.image ?? null);

        const catRgb: [number, number, number] = target.includes("nature")
          ? [52, 211, 153] // emerald green
          : target.includes("viewpoint") || target.includes("sunset")
          ? [245, 158, 11] // sunset gold
          : target.includes("café") || target.includes("food")
          ? [234, 179, 8] // warm amber
          : target.includes("culture") || target.includes("arts")
          ? [167, 139, 250] // soft violet
          : target.includes("historic")
          ? [251, 191, 36] // heritage gold
          : baseline.primaryRgb;

        if (themeMode === "light") {
          setPalette({
            ...baseline,
            primaryRgb: catRgb,
            secondaryRgb: catRgb,
            ambientAccent: `rgb(${catRgb[0]}, ${catRgb[1]}, ${catRgb[2]})`,
            ambientAccentMuted: `rgba(${catRgb[0]}, ${catRgb[1]}, ${catRgb[2]}, 0.14)`,
          });
        } else {
          setPalette(derivePaletteFromRgb(catRgb));
        }
        return;
      }

      // Level 1 — Default Localore Monochrome Baseline
      setLevel(1);
      setCategoryCoverImage(null);
      setPalette(baseline);
    }

    computeTheme();

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(transitionTimer);
    };
  }, [selectedGem, activeCategory, currentLocation.city, places, themeMode, categoryAmbientEnabled]);

  // ── Surprise Me Integration ────────────────────────────────────────────────
  const triggerSurpriseMe = useCallback(() => {
    if (places.length === 0) return;
    setSurpriseMeActive(true);

    // Pick a random gem from available places
    const randomIdx = Math.floor(Math.random() * places.length);
    const chosenGem = places[randomIdx];

    // Brief exploration motif transition before revealing
    setTimeout(() => {
      setSurpriseMeActive(false);
      openPanel(chosenGem);
    }, 450);
  }, [places, openPanel]);

  const setCategoryTheme = useCallback((_cat: string) => {
    void _cat;
    // Handled reactively via activeCategory
  }, []);

  const resetToDefault = useCallback(() => {
    setLevel(1);
    setPalette(DEFAULT_AMBIENT_PALETTE);
  }, []);

  return (
    <AmbientThemeContext.Provider
      value={{
        themeMode,
        toggleThemeMode,
        categoryAmbientEnabled,
        toggleCategoryAmbient,
        categoryCoverImage,
        level,
        activeCategory: surpriseMeActive ? "Surprise Me" : activeCategory,
        selectedGemId: selectedGem?.id ?? null,
        palette,
        isTransitioning,
        surpriseMeActive,
        triggerSurpriseMe,
        setCategoryTheme,
        resetToDefault,
      }}
    >
      {children}
    </AmbientThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAmbientTheme(): AmbientThemeContextValue {
  const ctx = useContext(AmbientThemeContext);
  if (!ctx) {
    throw new Error("useAmbientTheme must be used within an AmbientThemeProvider");
  }
  return ctx;
}
