"use client";

import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import logo from "../../assets/logo.png"
import { useGemPanel } from "../../context/GemPanelContext";
import { useAmbientTheme } from "../../context/AmbientThemeContext";

type HeaderProps = {
  accent?: string;
  accentSoft?: string;
};

export default function Header({ accent, accentSoft }: HeaderProps) {
  const [searchFocused, setSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("localore-recent-searches") ?? "[]");
    } catch {
      return [];
    }
  });
  const { pathname } = useLocation();
  const { gems, searchQuery, setSearchQuery } = useGemPanel();
  const { themeMode, toggleThemeMode } = useAmbientTheme();

  // IG pattern — the profile page drops the search bar
  const showSearch = pathname !== "/profile";

  // placeholder animation
  const placeholders = [
    { icon: "ti ti-ghost", text: "hidden spots" },
    { icon: "ti ti-building", text: "areas" },
    { icon: "ti ti-meat", text: "food stalls" },
    { icon: "ti ti-coffee", text: "cafes" },
    { icon: "ti ti-compass", text: "adventures" },
  ];
  const [currentIdx, setCurrentIdx] = useState(0);
  const [phase, setPhase] = useState<'in' | 'out'>('in');

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchShellRef = useRef<HTMLDivElement>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const suggestions = normalizedQuery
    ? gems
      .filter((gem) => {
        const searchable = [
          gem.title,
          ...(gem.tags ?? []),
          gem.category,
          gem.area,
          gem.description,
        ]
          .join(" ")
          .toLowerCase();
        return searchable.includes(normalizedQuery);
      })
      .slice(0, 5)
    : [];

  const saveRecentSearch = (value: string) => {
    const cleaned = value.trim();
    if (!cleaned) return;
    setRecentSearches((previous) => {
      const next = [cleaned, ...previous.filter((item) => item.toLowerCase() !== cleaned.toLowerCase())].slice(0, 8);
      localStorage.setItem("localore-recent-searches", JSON.stringify(next));
      return next;
    });
  };

  const selectSearch = (value: string) => {
    setSearchQuery(value);
    saveRecentSearch(value);
    setSearchFocused(false);
  };

  const clearRecentSearch = (value: string) => {
    setRecentSearches((previous) => {
      const next = previous.filter((item) => item !== value);
      localStorage.setItem("localore-recent-searches", JSON.stringify(next));
      return next;
    });
  };


  const handleContainerClick = () => {
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };
  // animate placeholder — slide out down, swap word, slide in from top
  useEffect(() => {
    const interval = setInterval(() => {
      setPhase('out');                          // trigger exit slide
      setTimeout(() => {
        setCurrentIdx((prev) => (prev + 1) % placeholders.length);
        setPhase('in');                         // remount span → enter slide
      }, 320);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (!searchShellRef.current?.contains(event.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);



  return (
    <header
      className="
        relative z-[100] h-16 shrink-0 flex items-center justify-between gap-3 px-5
        backdrop-blur-xl border-b transition-colors duration-300
        font-sans
        overflow-hidden
      "
      style={{
        backgroundColor: "color-mix(in srgb, var(--ambient-bg) 82%, transparent)",
        borderColor: "var(--ambient-border)",
      }}
    >
      {/* Dynamic ambient color glow from ColorThief */}
      {accent && (
        <div
          key={accent}
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 transition-opacity duration-700"
          style={{
            background: `radial-gradient(ellipse 70% 140% at 50% -20%, rgba(${accent}, 0.22), rgba(${accentSoft ?? accent}, 0.08) 60%, transparent 85%)`,
          }}
        />
      )}
      <div className="flex items-center gap-4 shrink-0">
        <Link to="/" className="flex items-center gap-3 no-underline">
          <img src={logo} alt="Logo" className="w-10 h-10" />
          <span
            className="text-[20px] hidden md:block font-semibold text-[var(--ambient-text)] tracking-wide"
            style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
          >
            Localore
          </span>
        </Link>
      </div>
      {/* ── Search bar — hidden on profile ── */}
      {showSearch && (
        <div
          ref={searchShellRef}
          onClick={handleContainerClick}
          className={`
          relative z-[110] flex items-center gap-1 flex-1 min-w-0 md:w-[35%] md:flex-initial
          px-3 sm:px-4 py-[7px] rounded-full
          bg-[var(--ambient-surface)]
          border transition-all duration-150
          ${searchFocused ? "border-[var(--ambient-accent)]" : "border-[var(--ambient-border)]"}
          `}
        >
          <i className="ti ti-search text-[14px] text-[var(--ambient-text-muted)] shrink-0" />

          {/* Added min-w-0 and overflow-hidden to prevent parent stretching */}
          <div className="flex items-center mx-1 min-w-0 overflow-hidden">
            {!searchFocused && !searchQuery.trim() && (
              <span
                key={currentIdx}
                className="md:text-[14px] text-[12px] text-[#E8A87C] font-sans shrink-0"
              >
                Search&nbsp;
              </span>
            )}

            {/* Animated Custom Floating Placeholder */}
            {!searchFocused && !searchQuery.trim() && (
              /* Added min-w-0 to allow placeholder text containment */
              <div className="overflow-hidden h-[18px] flex items-center pointer-events-none min-w-0">
                <span
                  key={currentIdx}
                  style={{
                    animation: phase === 'in'
                      ? 'placeholderSlideIn 0.32s cubic-bezier(0.22,1,0.36,1) forwards'
                      : 'placeholderSlideOut 0.28s ease-in forwards',
                  }}
                  /* Added ellipsis configurations to avoid text overflow breaks */
                  className="text-[#E8A87C] md:text-[14px] text-[12px] font-sans whitespace-nowrap block overflow-hidden "
                >
                  {placeholders[currentIdx].text}
                </span>
                <i
                  style={{
                    animation: phase === 'in'
                      ? 'placeholderSlideIn 0.32s cubic-bezier(0.22,1,0.36,1) forwards'
                      : 'placeholderSlideOut 0.28s ease-in forwards',
                  }}
                  className={`${placeholders[currentIdx].icon} md:text-[16px] text-[14px] text-[var(--ambient-text-muted)] p-1 shrink-0`}
                />
              </div>
            )}
          </div>

          <style>{`
          @keyframes placeholderSlideIn {
            from { transform: translateY(-110%); opacity: 0; }
            to   { transform: translateY(0);     opacity: 1; }
          }
          @keyframes placeholderSlideOut {
            from { transform: translateY(0);    opacity: 1; }
            to   { transform: translateY(110%); opacity: 0; }
          }
        `}</style>

          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") saveRecentSearch(searchQuery);
            }}
            onFocus={() => setSearchFocused(true)}
            placeholder=""
            /* Added min-w-0 to overwrite default browser block input sizing */
            className="
          flex-1 bg-transparent border-none outline-none min-w-0
          text-[13px] text-[var(--ambient-text)]
          font-sans
        "
          />

          {/* kbd hint */}
          <span className="text-[10px] text-[var(--ambient-text-muted)] shrink-0 hidden lg:block">⌘K</span>

          {searchFocused && (normalizedQuery ? suggestions.length > 0 : recentSearches.length > 0) && (
            <div
              role="listbox"
              className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-[#333333] bg-[#111111] py-2 text-left shadow-[0_16px_40px_rgba(0,0,0,0.45)]"
              onClick={(event) => event.stopPropagation()}
            >
              <p className="px-4 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ambient-text-muted)]">
                {normalizedQuery ? "Suggestions" : "Recent searches"}
              </p>
              {(normalizedQuery ? suggestions : recentSearches).map((item) => {
                const value = typeof item === "string" ? item : item.title;
                return (
                  <div key={value} className="group flex items-center hover:bg-[var(--ambient-surface-raised)]">
                    <button
                      type="button"
                      role="option"
                      aria-selected={false}
                      className="flex min-w-0 flex-1 items-center gap-3 bg-transparent px-4 py-2.5 text-left text-[13px] text-[var(--ambient-text)] cursor-pointer"
                      onClick={() => selectSearch(value)}
                    >
                      <i className={`ti ${normalizedQuery ? "ti-search" : "ti-history"} shrink-0 text-[15px] text-[var(--ambient-text-muted)]`} />
                      <span className="truncate">{value}</span>
                    </button>
                    {!normalizedQuery && (
                      <button
                        type="button"
                        aria-label={`Clear recent search ${value}`}
                        className="mr-3 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-transparent text-[var(--ambient-text-muted)] opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 hover:bg-[var(--ambient-surface-raised)] hover:text-white cursor-pointer"
                        onClick={() => clearRecentSearch(value)}
                      >
                        <i className="ti ti-x text-[14px]" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Right actions ── */}
      <div className="flex items-center gap-2 shrink-0">
        {/* 1-Tap Theme Toggle (Pure Crisp Black <-> Warm Off-White) */}
        <button
          type="button"
          onClick={toggleThemeMode}
          aria-label={themeMode === "dark" ? "Switch to Warm Off-White mode" : "Switch to Pure Black mode"}
          title={themeMode === "dark" ? "Warm Off-White" : "Pure Black"}
          className="
            w-9 h-9 rounded-[10px] flex items-center justify-center
            border transition-all duration-150 cursor-pointer active:scale-90
          "
          style={{
            backgroundColor: "var(--ambient-surface)",
            borderColor: "var(--ambient-border)",
            color: "var(--ambient-text)",
          }}
        >
          <i className={`ti ${themeMode === "dark" ? "ti-sun" : "ti-moon"} text-[17px]`} />
        </button>

        {/* Notification bell */}
        <button
          className="
            relative w-9 h-9 rounded-[10px] flex items-center justify-center
            bg-transparent border border-transparent
            transition-all duration-150 cursor-pointer
          "
          style={{ color: "var(--ambient-text-muted)" }}
        >
          <i className="ti ti-bell text-[17px]" />
          {/* unread dot */}
          <span className="absolute top-[7px] right-[7px] w-[6px] h-[6px] rounded-full bg-[var(--ambient-accent)]" />
        </button>

        {/* User avatar / login */}
        <Link
          to="/profile"
          className="hidden md:flex
            items-center gap-2 px-3 py-[6px] rounded-[10px] no-underline
            bg-[var(--ambient-surface)] hover:bg-[var(--ambient-surface-raised)]
            border border-[var(--ambient-border)]
            transition-all duration-150 cursor-pointer
          "
        >
          {/* avatar circle */}
          <span
            className="
              w-6 h-6 rounded-full flex items-center justify-center
              bg-[#2E1A08] text-[var(--ambient-accent)]
              text-[10px] font-semibold shrink-0
            "
            style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
          >
            RJ
          </span>
          <span className="text-[12px] text-[var(--ambient-text)] hidden lg:block">Raj J.</span>
          <i className="ti ti-chevron-down text-[12px] text-[var(--ambient-text-muted)] hidden lg:block" />
        </Link>

      </div>
    </header>
  );
}