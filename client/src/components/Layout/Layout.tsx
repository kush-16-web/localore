import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import RightPanel from './RightPanel';
import BottomNav from './BottomNav';
import AmbientBackdrop from '../Atmosphere/AmbientBackdrop';
import { useGemPanel } from '../../context/GemPanelContext';
import { useAmbientTheme } from '../../context/AmbientThemeContext';

const MOBILE_TAB_ORDER = ['/', '/map', '/messages', '/profile'] as const;
const SWIPE_HINT_KEY = 'localore_seen_swipe_hint';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { selectedGem, closePanel, toggleUpvote, likeGem, toggleBookmark } = useGemPanel();
  const { palette, categoryCoverImage } = useAmbientTheme();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const accent = palette.primaryRgb.join(',');
  const accentSoft = palette.secondaryRgb.join(',');

  // One-time subtle swipe hint on mobile first visit
  const [showSwipeHint, setShowSwipeHint] = useState<boolean>(() => {
    try {
      return !localStorage.getItem(SWIPE_HINT_KEY);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!showSwipeHint) return;
    const timer = setTimeout(() => {
      setShowSwipeHint(false);
      try {
        localStorage.setItem(SWIPE_HINT_KEY, '1');
      } catch {
        // ignore
      }
    }, 4500);
    return () => clearTimeout(timer);
  }, [showSwipeHint]);

  const dismissSwipeHint = () => {
    if (!showSwipeHint) return;
    setShowSwipeHint(false);
    try {
      localStorage.setItem(SWIPE_HINT_KEY, '1');
    } catch {
      // ignore
    }
  };

  // Instagram-style horizontal swipe between mobile tabs (map-safe edge zone on /map)
  const touchStartRef = useRef<{ x: number; y: number; ignored: boolean } | null>(null);

  const handleMainTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (window.innerWidth >= 768 || selectedGem) {
      touchStartRef.current = null;
      return;
    }

    const touch = e.touches[0];
    const target = e.target as HTMLElement | null;

    // Ignore swipes inside horizontal carousels, inputs, or Leaflet map center
    const inHorizontalScroll = Boolean(target?.closest('.overflow-x-auto'));
    const isInput = Boolean(target?.closest('input, textarea, select'));
    const isMapRoute = pathname === '/map';
    const nearScreenEdge = touch.clientX < 28 || touch.clientX > window.innerWidth - 28;

    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      ignored: inHorizontalScroll || isInput || (isMapRoute && !nearScreenEdge),
    };
  };

  const handleMainTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || start.ignored || window.innerWidth >= 768 || selectedGem) return;

    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    // Require clear horizontal swipe
    if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.6) return;

    const currentIdx = MOBILE_TAB_ORDER.indexOf(
      pathname as (typeof MOBILE_TAB_ORDER)[number]
    );
    if (currentIdx === -1) return;

    const nextIdx = dx < 0 ? currentIdx + 1 : currentIdx - 1;
    if (nextIdx >= 0 && nextIdx < MOBILE_TAB_ORDER.length) {
      dismissSwipeHint();
      navigate(MOBILE_TAB_ORDER[nextIdx]);
    }
  };

  return (
    <div
      className="relative flex flex-col h-dvh overflow-hidden transition-colors duration-500"
      style={{ backgroundColor: 'var(--ambient-bg)' }}
    >
      {/* D:\island / YT Music blurred photo/video ambient backdrop (for open gem OR active category) */}
      {(selectedGem || categoryCoverImage) && (
        <AmbientBackdrop
          imageUrl={selectedGem?.image ?? categoryCoverImage ?? undefined}
          videoUrl={selectedGem?.videoUrl}
          intensity="subtle"
          className="fixed -z-10"
        />
      )}

      <Header accent={accent} accentSoft={accentSoft} />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar accent={accent} accentSoft={accentSoft} />
        <main
          onTouchStart={handleMainTouchStart}
          onTouchEnd={handleMainTouchEnd}
          className="relative flex-1 overflow-hidden flex flex-col transition-colors duration-500"
          style={{
            backgroundColor:
              selectedGem || categoryCoverImage
                ? 'color-mix(in srgb, var(--ambient-bg) 78%, transparent)'
                : 'var(--ambient-bg)',
          }}
        >
          <div className="relative z-10 flex-1 flex flex-col overflow-hidden">
            {children}
          </div>

          {/* One-time subtle first-visit swipe hint on mobile */}
          {showSwipeHint && !selectedGem && (
            <div
              onClick={dismissSwipeHint}
              className="md:hidden pointer-events-auto fixed left-1/2 -translate-x-1/2 bottom-[84px] z-40 px-3.5 py-1.5 rounded-full border backdrop-blur-xl font-cmono text-[11px] flex items-center gap-2 shadow-lg animate-pulse"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--ambient-surface) 88%, transparent)',
                borderColor: 'var(--ambient-border)',
                color: 'var(--ambient-text)',
              }}
            >
              <span>← Swipe to switch tabs →</span>
            </div>
          )}
        </main>
        {/* RightPanel — frame-level sibling of main, just like Sidebar */}
        <RightPanel
          gem={selectedGem}
          onClose={closePanel}
          isOpen={Boolean(selectedGem)}
          onUpvoteToggle={toggleUpvote}
          onLikeGem={likeGem}
          onBookmarkToggle={toggleBookmark}
        />
      </div>
      {/* BottomNav — fixed positioned, mobile only */}
      <BottomNav />
    </div>
  );
}
