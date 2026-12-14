import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, X, ZoomIn, ZoomOut } from "lucide-react";

interface PhotoLightboxProps {
  images: string[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
  title: string;
  onSelectImage?: (imgUrl: string) => void;
}

export default function PhotoLightbox({
  images,
  initialIndex = 0,
  isOpen,
  onClose,
  title,
  onSelectImage,
}: PhotoLightboxProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Tracking references for gesture detection (pointer & touch)
  const dragStartRef = useRef<{
    x: number;
    y: number;
    time: number;
    axis: "none" | "x" | "y";
    pointerId: number;
  } | null>(null);

  const lastTapRef = useRef<{ time: number; x: number; y: number }>({
    time: 0,
    x: 0,
    y: 0,
  });

  // Reset index when opened with a new initialIndex
  useEffect(() => {
    if (isOpen) {
      const validIndex =
        initialIndex >= 0 && initialIndex < images.length ? initialIndex : 0;
      setCurrentIndex(validIndex);
      setScale(1);
      setPan({ x: 0, y: 0 });
      setDragX(0);
      setDragY(0);
      setIsDragging(false);
    }
  }, [isOpen, initialIndex, images.length]);

  // Lock body scroll when lightbox is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const goToIndex = useCallback(
    (index: number) => {
      if (index >= 0 && index < images.length) {
        setCurrentIndex(index);
        setScale(1);
        setPan({ x: 0, y: 0 });
        onSelectImage?.(images[index]);
      }
    },
    [images, onSelectImage]
  );

  const handleNext = useCallback(() => {
    if (images.length === 0) return;
    if (currentIndex < images.length - 1) {
      goToIndex(currentIndex + 1);
    } else {
      goToIndex(0);
    }
  }, [currentIndex, images.length, goToIndex]);

  const handlePrev = useCallback(() => {
    if (images.length === 0) return;
    if (currentIndex > 0) {
      goToIndex(currentIndex - 1);
    } else {
      goToIndex(images.length - 1);
    }
  }, [currentIndex, images.length, goToIndex]);

  // Double-tap to zoom in lightbox (does NOT like the gem)
  const handleDoubleTap = (clientX: number, clientY: number) => {
    if (scale > 1) {
      setScale(1);
      setPan({ x: 0, y: 0 });
    } else {
      const newScale = 2.2;
      const rectW = window.innerWidth;
      const rectH = window.innerHeight;
      const offsetX = (rectW / 2 - clientX) * 0.8;
      const offsetY = (rectH / 2 - clientY) * 0.8;
      setScale(newScale);
      setPan({ x: offsetX, y: offsetY });
    }
  };

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, handleNext, handlePrev]);

  if (!isOpen || typeof document === "undefined" || images.length === 0)
    return null;

  // Pointer event handlers for real-time horizontal carousel sliding and downward pull dismiss
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.pointerType === "mouse" && e.button !== 0) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unsupported
    }
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: Date.now(),
      axis: "none",
      pointerId: e.pointerId,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (scale > 1) {
      setPan((prev) => ({
        x: prev.x + dx * 0.8,
        y: prev.y + dy * 0.8,
      }));
      start.x = e.clientX;
      start.y = e.clientY;
      return;
    }

    // Lock gesture axis once finger moves past a tiny threshold
    if (start.axis === "none" && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      start.axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
    }

    if (start.axis === "x") {
      // Soft resistance at the first and last image edges
      const atStartEdge = currentIndex === 0 && dx > 0;
      const atEndEdge = currentIndex === images.length - 1 && dx < 0;
      setDragX(atStartEdge || atEndEdge ? dx * 0.35 : dx);
      setDragY(0);
    } else if (start.axis === "y" && dy > 0) {
      setDragY(dy);
      setDragX(0);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const dist = Math.hypot(dx, dy);
    const elapsed = Math.max(1, Date.now() - start.time);
    const velocityX = Math.abs(dx) / elapsed; // px/ms
    const now = Date.now();

    setIsDragging(false);

    // Downward swipe to dismiss (only when not zoomed in)
    if (scale === 1 && start.axis === "y" && dy > 95) {
      setDragX(0);
      setDragY(0);
      dragStartRef.current = null;
      onClose();
      return;
    }

    // Horizontal swipe between photos with distance OR flick velocity threshold
    const slideThreshold = Math.min(window.innerWidth * 0.18, 90);
    if (
      scale === 1 &&
      start.axis === "x" &&
      images.length > 1 &&
      (Math.abs(dx) > slideThreshold || (Math.abs(dx) > 28 && velocityX > 0.35))
    ) {
      if (dx < 0 && currentIndex < images.length - 1) {
        goToIndex(currentIndex + 1);
      } else if (dx > 0 && currentIndex > 0) {
        goToIndex(currentIndex - 1);
      }
    }

    setDragX(0);
    setDragY(0);

    // Double tap to zoom
    if (dist < 12) {
      const timeSince = now - lastTapRef.current.time;
      const tapDist = Math.hypot(
        e.clientX - lastTapRef.current.x,
        e.clientY - lastTapRef.current.y
      );
      if (timeSince < 300 && tapDist < 35) {
        lastTapRef.current = { time: 0, x: 0, y: 0 };
        handleDoubleTap(e.clientX, e.clientY);
      } else {
        lastTapRef.current = {
          time: now,
          x: e.clientX,
          y: e.clientY,
        };
      }
    }

    dragStartRef.current = null;
  };

  const handleClose = (
    e?: React.MouseEvent | React.TouchEvent | React.PointerEvent
  ) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Original photo view of ${title}`}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[99999] bg-black flex flex-col select-none overflow-hidden touch-none"
      style={{
        transform: dragY > 0 ? `translateY(${dragY}px)` : "none",
        opacity: dragY > 0 ? Math.max(0.3, 1 - dragY / 300) : 1,
        transition:
          dragY === 0 ? "transform 250ms ease, opacity 250ms ease" : "none",
      }}
    >
      {/* ── Top Navigation Bar ──────────────────────────────────────────────── */}
      <header className="relative z-40 px-4 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] pb-3 flex items-center justify-between bg-gradient-to-b from-black/90 to-transparent">
        <button
          type="button"
          onClick={handleClose}
          onPointerDown={(e) => e.stopPropagation()}
          aria-label="Close original photo view"
          className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-90 transition-all cursor-pointer"
        >
          <ChevronLeft size={22} className="stroke-[2.5]" />
        </button>

        {/* Title */}
        <div className="flex flex-col items-center min-w-0 px-2">
          <span className="text-xs font-medium text-white/90 truncate max-w-[175px]">
            {title}
          </span>
        </div>

        {/* Instagram-style 1/N Counter Pill + Zoom / Close */}
        <div className="flex items-center gap-1.5">
          {images.length > 1 && (
            <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm ring-1 ring-white/15 text-[11px] font-semibold text-white tracking-wide">
              {currentIndex + 1}/{images.length}
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleDoubleTap(window.innerWidth / 2, window.innerHeight / 2);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label={scale > 1 ? "Zoom out" : "Zoom in"}
            className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-90 transition-all cursor-pointer"
          >
            {scale > 1 ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
          </button>
          <button
            type="button"
            onClick={handleClose}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label="Close"
            className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-90 transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
      </header>

      {/* ── Main Photo Carousel Track (smooth horizontal drag + spring settle) ── */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="flex-1 w-full h-full relative overflow-hidden touch-none"
      >
        <div
          className="flex h-full w-full will-change-transform"
          style={{
            transform: `translate3d(calc(${-currentIndex * 100}% + ${dragX}px), 0, 0)`,
            transition: isDragging
              ? "none"
              : "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {images.map((imgUrl, idx) => {
            const isActiveSlide = idx === currentIndex;
            return (
              <div
                key={`${imgUrl}-${idx}`}
                className="w-full h-full shrink-0 flex items-center justify-center p-2"
              >
                <img
                  src={imgUrl}
                  alt={`${title} - Photo ${idx + 1}`}
                  draggable={false}
                  className="max-h-full max-w-full object-contain pointer-events-none will-change-transform"
                  style={
                    isActiveSlide
                      ? {
                          transform: `scale(${scale}) translate(${pan.x / scale}px, ${pan.y / scale}px)`,
                          transition:
                            scale === 1 && !isDragging
                              ? "transform 250ms cubic-bezier(0.22, 1, 0.36, 1)"
                              : "none",
                        }
                      : undefined
                  }
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Bottom Filmstrip Thumbnail Strip (No Numbers) ───────────────────── */}
      <footer className="relative z-40 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] pt-2 px-4 flex flex-col items-center gap-2 bg-gradient-to-t from-black/90 to-transparent">
        {/* Filmstrip Thumbnails Row (Tap to switch image) */}
        <div className="flex items-center justify-center gap-2.5 w-full max-w-sm mx-auto overflow-x-auto py-1 px-2 scrollbar-none">
          {images.map((thumbUrl, idx) => {
            const isActive = idx === currentIndex;
            return (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goToIndex(idx);
                }}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label={`View photo ${idx + 1}`}
                className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all cursor-pointer group active:scale-95 ${
                  isActive
                    ? "border-[var(--ambient-accent)] ring-2 ring-[var(--ambient-accent)]/60 scale-105 shadow-xl opacity-100"
                    : "border-white/20 opacity-55 hover:opacity-90"
                }`}
              >
                <img
                  src={thumbUrl}
                  alt={`Thumb ${idx + 1}`}
                  className="h-full w-full object-cover pointer-events-none group-hover:scale-105 transition-transform"
                />
              </button>
            );
          })}
        </div>

        <span className="text-[11px] text-white/40 tracking-wider">
          Swipe to view · Double-tap to zoom
        </span>
      </footer>
    </div>,
    document.body
  );
}

