import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Drawer } from "vaul";
import { useGemPanel } from "../../context/GemPanelContext";
import {
  Bookmark,
  Navigation,
  Heart,
  MoreHorizontal,
  MapPin,
  Clock,
  ChevronLeft,
  ChevronDown,
  Check,
  Maximize2,
} from "lucide-react";
import { formatDistance } from "../../utils/geo";
import { getContrastTextForRgbString } from "../../utils/colorEngine";
import { RoadIcon } from "../common/RoadIcon";
import PhotoLightbox from "../common/PhotoLightbox";
import AmbientBackdrop from "../Atmosphere/AmbientBackdrop";
import type { GemCardData } from "../MasonryGrid";

export type MobileGemSheetProps = {
  gem: GemCardData | null;
  isOpen: boolean;
  onClose: () => void;
  onUpvoteToggle?: (id: string | number) => void;
  onLikeGem?: (id: string | number) => void;
  onBookmarkToggle?: (id: string | number) => void;
  accent: string;
  accentSoft: string;
};

// Curated high quality alternate photos tailored by category
const CATEGORY_ALTERNATES: Record<string, string[]> = {
  "Scenic viewpoints": [
    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80",
  ],
  Viewpoint: [
    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80",
  ],
  "Cafés and food": [
    "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1559925393-8be0ec4767c8?auto=format&fit=crop&w=800&q=80",
  ],
  Cafés: [
    "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1559925393-8be0ec4767c8?auto=format&fit=crop&w=800&q=80",
  ],
  "Street food": [
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80",
  ],
  "Nature and parks": [
    "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80",
  ],
  Nature: [
    "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80",
  ],
  "Arts and culture": [
    "https://images.unsplash.com/photo-1566127444979-b3d2b654e3d7?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1544967082-d9d25d867d66?auto=format&fit=crop&w=800&q=80",
  ],
  Heritage: [
    "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80",
  ],
  "Historic places": [
    "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=800&q=80",
  ],
  Shopping: [
    "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=800&q=80",
  ],
};

const DEFAULT_ALTERNATES = [
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80",
];

interface HeartAnimState {
  id: number;
  x: number;
  y: number;
  destX: number;
  destY: number;
  step: "pop" | "travel";
}

export default function MobileGemSheet({
  gem,
  isOpen,
  onClose,
  onUpvoteToggle,
  onLikeGem,
  onBookmarkToggle,
  accent,
  accentSoft,
}: MobileGemSheetProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { startInAppRoute } = useGemPanel();
  const isMapRoute = pathname === "/map";
  const initialSnapPoint = isMapRoute ? 0.55 : 1;

  const [prevGemId, setPrevGemId] = useState<string | number | null>(null);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const [activeSnapPoint, setActiveSnapPoint] = useState<number | string | null>(
    initialSnapPoint
  );
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [heartAnim, setHeartAnim] = useState<HeartAnimState | null>(null);
  const [isLikeBouncing, setIsLikeBouncing] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [hasScrolled, setHasScrolled] = useState(false);

  // Lightbox state for true original uncropped photo view
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxInitialIndex, setLightboxInitialIndex] = useState(0);
  // Prevent click-through and accidental sheet dismissal when closing lightbox
  const [isPointerBlocked, setIsPointerBlocked] = useState(false);
  const pointerBlockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleCloseLightbox = () => {
    setIsLightboxOpen(false);
    setIsPointerBlocked(true);
    if (pointerBlockTimerRef.current) clearTimeout(pointerBlockTimerRef.current);
    pointerBlockTimerRef.current = setTimeout(() => {
      setIsPointerBlocked(false);
    }, 400);
  };

  // References for double tap like on hero
  const pointerDownRef = useRef<{ x: number; y: number; time: number } | null>(
    null
  );
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({
    time: 0,
    x: 0,
    y: 0,
  });

  // Timers for double-tap heart animation
  const animTimer1Ref = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animTimer2Ref = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animTimer3Ref = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Element references
  const likeBtnRef = useRef<HTMLButtonElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Synchronize state when gem changes
  if (gem && gem.id !== prevGemId) {
    setPrevGemId(gem.id);
    setSelectedImage(null);
    setIsDescriptionExpanded(false);
    setIsLightboxOpen(false);
    setIsPointerBlocked(false);
    setScrollY(0);
    setHasScrolled(false);
    setActiveSnapPoint(initialSnapPoint);
  }

  // Synchronize state when sheet opens or reopens
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setActiveSnapPoint(initialSnapPoint);
      setScrollY(0);
      setHasScrolled(false);
    }
  }

  const activeImage = selectedImage ?? gem?.image ?? "";

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (animTimer1Ref.current) clearTimeout(animTimer1Ref.current);
      if (animTimer2Ref.current) clearTimeout(animTimer2Ref.current);
      if (animTimer3Ref.current) clearTimeout(animTimer3Ref.current);
      if (pointerBlockTimerRef.current) clearTimeout(pointerBlockTimerRef.current);
    };
  }, []);

  if (!gem) return null;

  const directionsUrl = gem.coordinates
    ? `https://www.google.com/maps/dir/?api=1&destination=${gem.coordinates.lat},${gem.coordinates.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${gem.title} ${gem.area}`
    )}`;

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareData = {
      title: gem.title,
      text: `Check out ${gem.title} in ${gem.area} on Localore!`,
      url: window.location.href,
    };
    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
      } catch {
        // user cancelled
      }
    } else {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // clipboard unavailable
      }
    }
  };

  const onAccentText = getContrastTextForRgbString(accent);
  const reelTarget = gem.reelUrl || gem.videoUrl;

  const distanceText =
    gem.distanceKm !== undefined ? formatDistance(gem.distanceKm) : null;

  // Build thumbnails: primary image + curated category photos in original order
  const alternates =
    CATEGORY_ALTERNATES[gem.category] ?? DEFAULT_ALTERNATES;
  const thumbnails = [gem.image, alternates[0], alternates[1]];

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const currentScroll = e.currentTarget.scrollTop;
    setScrollY(currentScroll);
    if (currentScroll > 5 && !hasScrolled) {
      setHasScrolled(true);
    }
  };

  // ── Trigger Double-Tap Like & Smooth Heart Animation ──────────────────────
  const triggerDoubleTapLike = (clientX: number, clientY: number) => {
    if (!gem.isUpvoted) {
      if (onLikeGem) {
        onLikeGem(gem.id);
      } else if (onUpvoteToggle) {
        onUpvoteToggle(gem.id);
      }
    }

    let destX = clientX;
    let destY = clientY + 160;
    if (likeBtnRef.current) {
      const rect = likeBtnRef.current.getBoundingClientRect();
      destX = rect.left + rect.width / 2;
      destY = rect.top + rect.height / 2;
    }

    const isReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (isReduced) {
      setIsLikeBouncing(true);
      setTimeout(() => setIsLikeBouncing(false), 200);
      return;
    }

    if (animTimer1Ref.current) clearTimeout(animTimer1Ref.current);
    if (animTimer2Ref.current) clearTimeout(animTimer2Ref.current);
    if (animTimer3Ref.current) clearTimeout(animTimer3Ref.current);

    const animId = Date.now();
    setHeartAnim({
      id: animId,
      x: clientX,
      y: clientY,
      destX,
      destY,
      step: "pop",
    });

    animTimer1Ref.current = setTimeout(() => {
      setHeartAnim((prev) =>
        prev?.id === animId ? { ...prev, step: "travel" } : prev
      );
    }, 300);

    animTimer2Ref.current = setTimeout(() => {
      setHeartAnim(null);
      setIsLikeBouncing(true);
    }, 700);

    animTimer3Ref.current = setTimeout(() => {
      setIsLikeBouncing(false);
    }, 940);
  };

  // ── Hero Pointer Gesture (Double Tap to Like) ─────────────────────────────
  const handleHeroPointerDown = (e: React.PointerEvent) => {
    if (!e.isPrimary) return;
    pointerDownRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: Date.now(),
    };
  };

  const handleHeroPointerUp = (e: React.PointerEvent) => {
    if (!pointerDownRef.current) return;
    const dx = e.clientX - pointerDownRef.current.x;
    const dy = e.clientY - pointerDownRef.current.y;
    const dist = Math.hypot(dx, dy);
    const duration = Date.now() - pointerDownRef.current.time;
    pointerDownRef.current = null;

    if (dist > 12 || duration > 450) {
      return;
    }

    const now = Date.now();
    const timeSinceLastTap = now - lastTapRef.current.time;
    const tapDist = Math.hypot(
      e.clientX - lastTapRef.current.x,
      e.clientY - lastTapRef.current.y
    );

    if (timeSinceLastTap < 300 && tapDist < 50) {
      lastTapRef.current = { time: 0, x: 0, y: 0 };
      triggerDoubleTapLike(e.clientX, e.clientY);
    } else {
      lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };
    }
  };

  const DESCRIPTION_LIMIT = 150;
  const needsTruncation = gem.description.length > DESCRIPTION_LIMIT;
  const displayedDescription =
    isDescriptionExpanded || !needsTruncation
      ? gem.description
      : `${gem.description.slice(0, DESCRIPTION_LIMIT).trim()}...`;

  const handleOpenChange = (open: boolean) => {
    if (isLightboxOpen || isPointerBlocked) return;
    if (!open) {
      setActiveSnapPoint(initialSnapPoint);
      onClose();
    }
  };

  const drawerPortal = (
    <Drawer.Portal>
      {/* Backdrop with smooth blur and fade */}
      <Drawer.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-[998] md:hidden transition-opacity" />

      {/* 
            Mobile bottom sheet:
            - Opens near-full on Explore/Profile feed, half-peek on Map
            - Dynamic ambient background derived from selected gem
            - Preserves snap point cleanly when opening/closing the photo lightbox
          */}
      <Drawer.Content
        className="fixed inset-x-0 bottom-0 z-[999] md:hidden
              h-[92dvh] outline-none rounded-t-[24px] border-t border-[var(--ambient-border)]
              shadow-[0_-20px_60px_rgba(0,0,0,0.9)]
              flex flex-col overflow-hidden
              select-none transition-colors duration-500"
        style={{
          left: 0,
          right: 0,
          width: "100%",
          maxWidth: "100vw",
          backgroundColor: "var(--ambient-bg)",
          pointerEvents:
            isLightboxOpen || isPointerBlocked ? "none" : "auto",
        }}
        inert={isLightboxOpen ? true : undefined}
      >
        {/* D:\island-style blurred photo/video ambient backdrop */}
        <AmbientBackdrop
          imageUrl={activeImage || gem.image}
          videoUrl={gem.videoUrl}
          intensity="cinema"
          className="z-0"
        />
        <style>{`
              @keyframes mobileHeartPopSmooth {
                0% { transform: translate(-50%, -50%) scale(0.6); opacity: 0; }
                50% { transform: translate(-50%, -50%) scale(1.15); opacity: 1; }
                75% { transform: translate(-50%, -50%) scale(0.96); opacity: 1; }
                100% { transform: translate(-50%, -50%) scale(1.0); opacity: 1; }
              }
              @keyframes mobileCounterBounce {
                0% { transform: scale(1); }
                35% { transform: scale(1.35); color: var(--ambient-accent); }
                70% { transform: scale(0.94); }
                100% { transform: scale(1); }
              }
              @keyframes mobileScrollBounce {
                0%, 100% { transform: translateY(0); opacity: 0.5; }
                50% { transform: translateY(4px); opacity: 0.9; }
              }
              .anim-heart-pop-smooth {
                animation: mobileHeartPopSmooth 300ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
              }
              .anim-counter-bounce {
                animation: mobileCounterBounce 240ms ease-out forwards;
              }
              .anim-scroll-hint {
                animation: mobileScrollBounce 2s ease-in-out infinite;
              }
              @media (prefers-reduced-motion: reduce) {
                .anim-heart-pop-smooth, .anim-counter-bounce, .anim-scroll-hint {
                  animation: none !important;
                  transition: none !important;
                }
              }
            `}</style>

        <Drawer.Title className="sr-only">{gem.title}</Drawer.Title>
        <Drawer.Description className="sr-only">
          {gem.description}
        </Drawer.Description>

        {/* ── Top Drag Handle for Pull-Down Dismiss ──────────────────────── */}
        <div className="absolute top-2.5 inset-x-0 z-40 flex justify-center py-2 cursor-grab active:cursor-grabbing pointer-events-auto">
          <Drawer.Handle className="h-1.5 w-12 rounded-full bg-white/40 shadow-sm hover:bg-white/60 transition-colors" />
        </div>

        {/* ── Floating Header Navigation Icons directly over the Photograph ── */}
        <header className="absolute top-6 inset-x-0 z-40 px-4 flex items-center justify-between pointer-events-none w-full max-w-md mx-auto">
          {/* Back / Close Circle Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-black/55 backdrop-blur-md ring-1 ring-white/20 text-[var(--ambient-text)] hover:text-white active:scale-90 transition-all cursor-pointer shadow-lg"
          >
            <ChevronLeft size={22} className="stroke-[2.5]" />
          </button>

          {/* Right Action Icons: Expand (Lightbox), Bookmark, Share */}
          <div className="pointer-events-auto flex items-center gap-2">
            {/* Expand / True Original Lightbox Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const idx = thumbnails.indexOf(activeImage);
                setLightboxInitialIndex(idx >= 0 ? idx : 0);
                setIsLightboxOpen(true);
              }}
              aria-label="View original full photo"
              title="View original uncropped photo"
              className="grid h-10 w-10 place-items-center rounded-full bg-black/55 backdrop-blur-md ring-1 ring-white/20 text-[var(--ambient-text)] hover:text-white active:scale-90 transition-all cursor-pointer shadow-lg"
            >
              <Maximize2 size={17} />
            </button>

            {/* Bookmark Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onBookmarkToggle?.(gem.id);
              }}
              aria-label={gem.isBookmarked ? "Remove from saved" : "Save gem"}
              className={`grid h-10 w-10 place-items-center rounded-full backdrop-blur-md ring-1 ring-white/20 transition-all cursor-pointer active:scale-90 shadow-lg ${gem.isBookmarked
                ? "bg-[var(--ambient-accent)] text-[var(--ambient-on-accent)] ring-[var(--ambient-accent)]"
                : "bg-black/55 text-[var(--ambient-text)] hover:text-[var(--ambient-accent)]"
                }`}
            >
              <Bookmark
                size={18}
                className={gem.isBookmarked ? "fill-[var(--ambient-on-accent)]" : ""}
              />
            </button>

            {/* Share Button */}
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share gem"
              className="grid h-10 w-10 place-items-center rounded-full bg-black/55 backdrop-blur-md ring-1 ring-white/20 text-[var(--ambient-text)] hover:text-white active:scale-90 transition-all cursor-pointer shadow-lg"
            >
              <MoreHorizontal size={20} />
            </button>
          </div>
        </header>

        {/* Copy Toast Notification */}
        {copied && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[var(--ambient-accent)] text-[var(--ambient-on-accent)] text-xs font-bold shadow-2xl flex items-center gap-1.5 animate-in fade-in duration-200">
            <Check size={14} className="stroke-[3]" />
            <span>Link copied to clipboard!</span>
          </div>
        )}

        {/* ── Traveling Double-Tap Heart Animation Layer (Clean, No Box Shadow) ─ */}
        {heartAnim && (
          <div
            key={heartAnim.id}
            className="pointer-events-none fixed z-50 will-change-transform"
            style={{
              left: heartAnim.step === "travel" ? heartAnim.destX : heartAnim.x,
              top: heartAnim.step === "travel" ? heartAnim.destY : heartAnim.y,
              transition:
                heartAnim.step === "travel"
                  ? "left 400ms cubic-bezier(0.16, 1, 0.3, 1), top 400ms cubic-bezier(0.16, 1, 0.3, 1), transform 400ms cubic-bezier(0.16, 1, 0.3, 1), opacity 400ms ease-out"
                  : "none",
              transform:
                heartAnim.step === "travel"
                  ? "translate(-50%, -50%) scale(0.4)"
                  : "translate(-50%, -50%) scale(1)",
              opacity: heartAnim.step === "travel" ? 0.9 : 1,
            }}
          >
            <div
              className={
                heartAnim.step === "pop" ? "anim-heart-pop-smooth" : ""
              }
              style={{
                filter: "drop-shadow(0 4px 14px rgba(0, 0, 0, 0.45))",
              }}
            >
              <Heart
                size={heartAnim.step === "travel" ? 28 : 56}
                stroke="none"
                style={{
                  fill: `rgb(${accent})`,
                }}
              />
            </div>
          </div>
        )}

        {/* ── Single Continuous Vertical Scroll Surface ───────────────────── */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto overscroll-y-contain scrollbar-none"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {/* 
                1. Hero Region (Reaches the absolute top under the curved border!):
                - Starts at top: 0, NO brown header space!
                - Photo has scoped parallax translation on scroll.
              */}
          <section
            onPointerDown={handleHeroPointerDown}
            onPointerUp={handleHeroPointerUp}
            className="relative w-full h-[70dvh] min-h-[460px] max-h-[600px] overflow-hidden flex flex-col justify-end cursor-pointer touch-pan-y"
            aria-label="Gem Hero Photo (Double tap to like)"
          >
            {/* Hero Photograph with Scoped Parallax */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <img
                src={activeImage}
                alt={gem.title}
                className="h-[120%] w-full object-cover select-none will-change-transform"
                style={{
                  transform: `translateY(${Math.max(0, -scrollY * 0.3)}px)`,
                }}
              />
              {/* Top gradient for button contrast */}
              <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/80 via-black/35 to-transparent pointer-events-none" />
              {/* Smooth bottom gradient fading into ambient content surface */}
              <div
                className="absolute inset-0 pointer-events-none transition-all duration-500"
                style={{
                  background: `linear-gradient(to top, rgba(${accent}, 0.24) 0%, color-mix(in srgb, var(--ambient-bg) 78%, transparent) 22%, color-mix(in srgb, var(--ambient-bg) 45%, transparent) 46%, transparent 78%)`,
                }}
              />
              {/* Ambient color tint over hero */}
              <div
                className="absolute inset-0 pointer-events-none opacity-30 mix-blend-screen transition-all duration-500"
                style={{
                  background: `radial-gradient(circle at 50% 42%, rgba(${accent}, 0.9), rgba(${accentSoft}, 0.35) 55%, transparent 82%)`,
                }}
              />
            </div>

            {/* Hero Overlay Content (Strictly Left-Aligned) */}
            <div className="relative z-20 px-5 sm:px-6 pb-6 flex flex-col items-start text-left max-w-md mx-auto w-full">
              {/* Gem Title */}
              <h1
                style={{
                  color: "#FFFFFF",
                  fontFamily: "'Bricolage Grotesque', sans-serif",
                }}
                className="text-2xl sm:text-3xl font-bold !text-white leading-tight tracking-tight drop-shadow-[0_2px_16px_rgba(0,0,0,0.95)] text-left w-full"
              >
                {gem.title}
              </h1>

              {/* Tags Row (Category & Area Badges, Left-aligned) */}
              <div className="flex flex-wrap items-center justify-start gap-2 mt-2.5 w-full">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-xs font-medium text-white/95 shadow-md">
                  <MapPin size={12} className="text-[var(--ambient-accent)]" />
                  {gem.category}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-xs font-medium text-white/95 shadow-md">
                  <MapPin size={12} className="text-[var(--ambient-accent)]" />
                  {gem.area}
                </span>
              </div>

              {/* Stats Row (Heart/Likes, RoadIcon Distance, Hours, Left-aligned) */}
              <div className="flex items-center justify-start gap-5 text-xs sm:text-sm text-[var(--ambient-text)] mt-3 pt-0.5 w-full">
                {/* Like Button */}
                <button
                  ref={likeBtnRef}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpvoteToggle?.(gem.id);
                  }}
                  aria-label={gem.isUpvoted ? "Unlike gem" : "Like gem"}
                  className="flex items-center gap-1.5 font-semibold text-[var(--ambient-text)] hover:text-[var(--ambient-accent)] cursor-pointer active:scale-95 transition-transform"
                >
                  <Heart
                    size={17}
                    className={`transition-all duration-200 ${isLikeBouncing ? "anim-counter-bounce" : ""
                      } ${gem.isUpvoted
                        ? "fill-[var(--ambient-accent)] text-[var(--ambient-accent)]"
                        : "fill-white/20 text-white"
                      }`}
                  />
                  <span
                    className={`transition-all duration-200 ${isLikeBouncing ? "anim-counter-bounce" : ""
                      }`}
                  >
                    {gem.upvotes}
                  </span>
                </button>

                {/* Distance with RoadIcon */}
                <div className="flex items-center gap-1.5 font-medium text-white/85">
                  <RoadIcon className="w-4 h-4 text-[var(--ambient-accent)] shrink-0" />
                  <span>
                    {distanceText ??
                      (gem.distanceKm !== undefined
                        ? formatDistance(gem.distanceKm)
                        : "Nearby")}
                  </span>
                </div>

                {/* Hours */}
                <div className="flex items-center gap-1.5 font-semibold text-[var(--ambient-accent)]">
                  <Clock size={15} className="text-[var(--ambient-accent)]" />
                  <span>{gem.hours || "Open 24/7"}</span>
                </div>
              </div>

              {/* Scroll Down Indicator (only on Map half-peek state) */}
              {isMapRoute && !hasScrolled && scrollY < 5 && activeSnapPoint !== 1 && (
                <button
                  type="button"
                  onClick={() => setActiveSnapPoint(1)}
                  className="flex items-center justify-center gap-1.5 pt-4 text-[11px] font-medium tracking-wide text-white/50 anim-scroll-hint cursor-pointer hover:text-white/80 transition-colors w-full"
                >
                  <span>Scroll for details</span>
                  <ChevronDown size={14} className="stroke-[2.5]" />
                </button>
              )}
            </div>
          </section>

          {/* 
                2. Continuous Detail Content Surface:
                - Transparent so D:\island blurred ambient backdrop shines through cleanly.
              */}
          <div
            className="relative z-10 px-5 sm:px-6 pt-5 pb-32 max-w-md mx-auto w-full space-y-7"
          >
            {/* Section: About (Inline Read more/less) */}
            <section className="space-y-2 text-left">
              <h2 className="text-xs uppercase font-bold tracking-widest text-[var(--ambient-accent)]">
                About
              </h2>
              <p className="text-sm leading-relaxed text-[#D8C2B0] font-normal">
                {displayedDescription}
                {needsTruncation && (
                  <button
                    type="button"
                    onClick={() => setIsDescriptionExpanded((prev) => !prev)}
                    className="inline-block ml-1.5 text-xs font-semibold text-[var(--ambient-accent)] hover:underline cursor-pointer"
                  >
                    {isDescriptionExpanded ? "Read less" : "Read more"}
                  </button>
                )}
              </p>
            </section>

            {/* Section: Photos Gallery (Horizontally Scrollable Carousel) */}
            <section className="space-y-3 text-left">
              <div className="flex items-center justify-between">
                <h2 className="text-xs uppercase font-bold tracking-widest text-[var(--ambient-accent)]">
                  Photos
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    const idx = thumbnails.indexOf(activeImage);
                    setLightboxInitialIndex(idx >= 0 ? idx : 0);
                    setIsLightboxOpen(true);
                  }}
                  className="text-[11px] text-[var(--ambient-accent)] hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                >
                  <span>View Original</span>
                  <Maximize2 size={11} />
                </button>
              </div>

              {/* Horizontal Scrollable Thumbnails Carousel */}
              <div className="flex gap-3 overflow-x-auto scrollbar-none snap-x pb-2 pt-1 -mx-5 px-5 sm:-mx-6 sm:px-6">
                {thumbnails.map((thumbUrl, idx) => {
                  const isActive = activeImage === thumbUrl;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImage(thumbUrl)}
                      aria-label={`View photo ${idx + 1}`}
                      className={`relative shrink-0 w-36 aspect-[16/11] overflow-hidden rounded-2xl border transition-all cursor-pointer group active:scale-95 snap-start shadow-md ${isActive
                        ? "border-[var(--ambient-accent)] ring-2 ring-[var(--ambient-accent)]/60"
                        : "border-white/15 opacity-75 hover:opacity-100"
                        }`}
                    >
                      <img
                        src={thumbUrl}
                        alt={`Thumbnail ${idx + 1}`}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                  );
                })}
              </div>
            </section>

                {/* Section: Location & Map (Box-free hairline layout) */}
                <section className="space-y-3 text-left border-t border-white/10 pt-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MapPin size={14} className="text-[var(--ambient-accent)] shrink-0" />
                      <span className="text-xs font-medium text-[var(--ambient-text)] truncate">
                        {gem.address || gem.area}
                      </span>
                    </div>
                    {gem.coordinates && (
                      <span className="text-[10px] text-white/50 font-cmono shrink-0">
                        {gem.coordinates.lat.toFixed(3)}, {gem.coordinates.lng.toFixed(3)}
                      </span>
                    )}
                  </div>

                  <div className="h-36 w-full rounded-2xl overflow-hidden opacity-90">
                    <iframe
                      title={`Mini map of ${gem.title}`}
                      src={`https://maps.google.com/maps?q=${encodeURIComponent(
                        gem.coordinates
                          ? `${gem.coordinates.lat},${gem.coordinates.lng}`
                          : `${gem.title}, ${gem.area}`
                      )}&z=15&output=embed`}
                      className="h-full w-full border-0 pointer-events-none"
                      loading="lazy"
                    />
                  </div>

                  <div className="flex justify-end">
                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-cmono text-white/60 hover:text-white no-underline"
                    >
                      Open in Google Maps ↗
                    </a>
                  </div>
                </section>

                {/* Section: Visiting Tips (Only if real data exists) */}
                {(gem as unknown as { tips?: string }).tips && (
                    <section className="space-y-2 text-left border-t border-white/10 pt-5">
                      <h2 className="text-xs uppercase font-bold tracking-widest text-[var(--ambient-accent)]">
                        Visiting Tips
                      </h2>
                        <p className="text-sm leading-relaxed text-white/80">
                          {(gem as unknown as { tips: string }).tips}
                        </p>
                    </section>
            )}

                          {/* Section: Submitter Attribution (Clean hairline, no box) */}
                          <section className="border-t border-white/10 pt-5 text-left">
                            <div className="flex items-center gap-3">
                              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--ambient-accent)] text-xs font-bold text-[var(--ambient-on-accent)]">
                                {gem.authorInitials}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[var(--ambient-text)] truncate">
                                  {gem.author}
                                </p>
                                  <p className="text-[11px] text-white/55">
                                    Local Explorer · Shared this spot
                                  </p>
                              </div>
                            </div>
                          </section>
                        </div>
                      </div>

                      {/* ── 3. Sticky Bottom Action: Route on In-App Map (+ Reel if attached) ── */}
                      <footer
                        className="shrink-0 p-4 backdrop-blur-md pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] border-t border-white/10 z-40"
                        style={{
                          background:
                            "linear-gradient(to top, var(--ambient-bg) 35%, color-mix(in srgb, var(--ambient-bg) 82%, transparent) 100%)",
                        }}
                      >
                        <div className="max-w-md mx-auto w-full flex items-center gap-2.5">
                          {reelTarget && (
                            <a
                              href={reelTarget}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0 py-3.5 px-4 rounded-2xl border border-white/20 bg-white/10 hover:bg-white/15 text-[var(--ambient-text)] font-cmono font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all no-underline cursor-pointer"
                            >
                              <i className="ti ti-player-play-filled text-sm" />
                              <span>Reel</span>
                            </a>
                          )}
            <button
                            type="button"
                            onClick={() => {
                              startInAppRoute(gem);
                              navigate("/map");
                            }}
                            style={{ color: onAccentText }}
                            className="flex-1 py-3.5 px-4 rounded-2xl bg-[var(--ambient-accent)] hover:opacity-90 font-display font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-all border-none shadow-none cursor-pointer"
                          >
                            <Navigation size={18} style={{ fill: onAccentText }} />
                          <span>Route on Map</span>
                        </button>
                      </div>
                    </footer>
                  </Drawer.Content>

      {/* ── Fullscreen Uncropped Photo Lightbox ────────────────────────── */}
                <PhotoLightbox
                  images={thumbnails}
                  initialIndex={lightboxInitialIndex}
                  isOpen={isLightboxOpen}
                  onClose={handleCloseLightbox}
                  title={gem.title}
                  onSelectImage={(img) => setSelectedImage(img)}
                />
              </Drawer.Portal>
              );

              // Map uses a 2-stage peek sheet [0.55, 1]; Explore/Profile uses a clean single-stage drawer (one drag closes smoothly)
              if (isMapRoute) {
    return (
              <Drawer.Root
                open={isOpen}
                onOpenChange={handleOpenChange}
                snapPoints={[0.55, 1]}
                activeSnapPoint={activeSnapPoint}
                setActiveSnapPoint={(snap) => {
                  if (isLightboxOpen || isPointerBlocked) return;
                  setActiveSnapPoint(snap);
                }}
                fadeFromIndex={0}
                snapToSequentialPoint={false}
                shouldScaleBackground={false}
                noBodyStyles={true}
                disablePreventScroll={true}
                dismissible={true}
                closeThreshold={0.28}
              >
                {drawerPortal}
              </Drawer.Root>
              );
  }

              return (
              <Drawer.Root
                open={isOpen}
                onOpenChange={handleOpenChange}
                shouldScaleBackground={false}
                noBodyStyles={true}
                disablePreventScroll={true}
                dismissible={true}
                closeThreshold={0.28}
              >
                {drawerPortal}
              </Drawer.Root>
              );
}
