import { Link, useSearchParams } from "react-router-dom";
import MasonryGrid from "../../components/MasonryGrid";
import { useGemPanel } from "../../context/GemPanelContext";
import { useAmbientTheme } from "../../context/AmbientThemeContext";
import { CURRENT_USER, areaColor } from "../../data/constants";

type ProfileTab = "gems" | "saved";

export default function Profile() {
  const { gems, openPanel, toggleUpvote, toggleBookmark } = useGemPanel();
  const { categoryAmbientEnabled, toggleCategoryAmbient } = useAmbientTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const tab: ProfileTab =
    searchParams.get("tab") === "saved" ? "saved" : "gems";

  const setTab = (next: ProfileTab) => {
    // "gems" is the default — keep the URL clean for it
    setSearchParams(next === "saved" ? { tab: "saved" } : {});
  };

  const myGems = gems.filter((g) => g.author === CURRENT_USER.name);
  const savedGems = gems.filter((g) => g.isBookmarked);

  const totalUpvotes = myGems.reduce((sum, g) => sum + g.upvotes, 0);
  const areasCovered = [...new Set(myGems.map((g) => g.area))];

  const shownGems = tab === "gems" ? myGems : savedGems;

  return (
    <div className="h-full flex flex-col overflow-hidden font-sans">
      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-[var(--ambient-border)] scrollbar-track-[var(--ambient-bg)]">
        {/* ── Identity block ─────────────────────────────────────────────── */}
        <div className="max-w-2xl mx-auto px-5 pt-7 md:pt-10">
          {/* Avatar + stats — stacked on phone like IG, side-by-side on desktop */}
          <div className="flex flex-col md:flex-row items-center md:items-center gap-5 md:gap-10">
            {/* Story-style gradient ring built from area colours */}
            <div
              className="p-[3px] rounded-full shrink-0"
              style={{
                background:
                  "conic-gradient(from 210deg, var(--ambient-accent), #F5C842, #2ABFCC, #9B8FCC, var(--ambient-accent))",
              }}
            >
              <div
                className={`
                  w-[84px] h-[84px] md:w-[104px] md:h-[104px] rounded-full p-[3px]
                  bg-[var(--ambient-bg)] grid place-items-center
                `}
              >
                <div className="w-full h-full rounded-full bg-gradient-to-br from-[#222226] to-[var(--ambient-surface-raised)] grid place-items-center text-[var(--ambient-accent)] text-2xl md:text-3xl font-bold" style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}>
                  {CURRENT_USER.initials}
                </div>
              </div>
            </div>

            {/* Boxed stat row on mobile (IG pattern), plain on desktop */}
            <div className="w-full md:w-auto grid grid-cols-3 md:flex md:gap-10 border border-[var(--ambient-border)] md:border-none rounded-2xl md:rounded-none py-3.5 md:py-0 divide-x divide-[var(--ambient-border)] md:divide-none">
              {[
                { value: myGems.length, label: "Gems" },
                { value: totalUpvotes, label: "Upvotes" },
                { value: areasCovered.length, label: "Areas" },
              ].map((stat) => (
                <div key={stat.label} className="flex flex-col items-center px-2 md:px-0 min-w-[72px]">
                  <span className="text-lg md:text-xl font-bold text-[var(--ambient-text)]" style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}>
                    {stat.value}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-[var(--ambient-text-muted)] mt-0.5">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Name / handle / bio */}
          <div className="mt-5 text-center md:text-left">
            <h1
              className="flex items-center justify-center md:justify-start gap-1.5 text-xl md:text-2xl font-bold text-[var(--ambient-text)]"
              style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
            >
              {CURRENT_USER.name}
              <i className="ti ti-diamond-filled text-[13px] text-[var(--ambient-accent)]" title="Gem curator" />
            </h1>
            <p className="text-[13px] text-[var(--ambient-text-muted)] mt-0.5">{CURRENT_USER.handle}</p>
            <p className="text-[13px] leading-relaxed text-[var(--ambient-text)] mt-2.5 max-w-md mx-auto md:mx-0">
              {CURRENT_USER.bio}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--ambient-border)] bg-[var(--ambient-surface)] text-[11px] text-[var(--ambient-text)]">
                <i className="ti ti-map-pin text-[12px] text-[var(--ambient-accent)]" />
                {CURRENT_USER.city}
              </span>
              <button
                type="button"
                onClick={toggleCategoryAmbient}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--ambient-border)] bg-[var(--ambient-surface)] text-[11px] text-[var(--ambient-text)] cursor-pointer hover:opacity-85 transition-opacity"
                title="Toggle dynamic ambient colors when switching categories"
              >
                <i
                  className={`ti ti-palette text-[12px] ${
                    categoryAmbientEnabled
                      ? "text-[var(--ambient-accent)]"
                      : "text-[var(--ambient-text-muted)]"
                  }`}
                />
                <span>Category Ambient: {categoryAmbientEnabled ? "On" : "Off"}</span>
              </button>
            </div>
          </div>

          {/* ── Gem trail — areas this explorer has contributed to ────────── */}
          {areasCovered.length > 0 && (
            <div className="mt-6 pb-5 border-b border-[var(--ambient-border)]/70">
              <p className="text-[10px] text-left font-bold tracking-[0.10em] uppercase text-[var(--ambient-text-muted)] mb-2.5">
                Gem Trail
              </p>
              <div className="flex flex-wrap gap-2">
                {areasCovered.map((area) => {
                  const count = myGems.filter((g) => g.area === area).length;
                  return (
                    <Link
                      key={area}
                      to={`/map?area=${encodeURIComponent(area)}`}
                      className="
                        inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
                        bg-[var(--ambient-surface)] border border-[var(--ambient-border)] no-underline
                        hover:border-[#8E8E93]/40 transition-colors duration-150
                      "
                      title={`See ${area} on the map`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: areaColor(area) }}
                      />
                      <span className="text-[11px] text-[var(--ambient-text)]">{area}</span>
                      <span className="text-[9px] text-[var(--ambient-text-muted)]">×{count}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── Tabs — sticky under scroll while grid flows beneath ─────────── */}
        <div className="sticky top-0 z-20 mt-4 bg-[var(--ambient-bg)]/95 backdrop-blur-xl border-y border-[var(--ambient-border)] mx-auto">
          <div className="flex">
            {(
              [
                { key: "gems", label: "Gems", icon: "ti-diamond", count: myGems.length },
                { key: "saved", label: "Saved", icon: "ti-bookmark", count: savedGems.length },
              ] as const
            ).map((t) => {
              const isActive = tab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`
                    flex-1 flex items-center justify-center gap-2 py-3 cursor-pointer
                    text-[12px] font-semibold tracking-wide uppercase transition-all duration-150
                    border-b-2 -mb-px
                    ${
                      isActive
                        ? "text-[var(--ambient-accent)] border-[var(--ambient-accent)]"
                        : "text-[var(--ambient-text-muted)] border-transparent hover:text-[var(--ambient-text-muted)]"
                    }
                  `}
                >
                  <i className={`ti ${isActive ? `${t.icon}-filled` : t.icon} text-[15px]`} />
                  {t.label}
                  <span className={`text-[10px] font-medium ${isActive ? "text-[var(--ambient-accent)]/80" : "text-[var(--ambient-text-muted)]/70"}`}>
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Tab content ─────────────────────────────────────────────────── */}
        {shownGems.length > 0 ? (
          <MasonryGrid
            gems={shownGems}
            onGemSelect={openPanel}
            onBookmarkToggle={toggleBookmark}
            onUpvoteToggle={toggleUpvote}
          />
        ) : tab === "gems" ? (
          <ProfileEmptyState
            icon="ti-diamond"
            title="No gems shared yet"
            hint="Know a hidden spot the city should know about?"
            ctaLabel="Share your first gem"
            ctaTo="/create-gem"
          />
        ) : (
          <ProfileEmptyState
            icon="ti-bookmark"
            title="Nothing saved yet"
            hint="Tap the bookmark on any gem to keep it here."
            ctaLabel="Explore gems"
            ctaTo="/"
          />
        )}
      </div>
    </div>
  );
}

function ProfileEmptyState({
  icon,
  title,
  hint,
  ctaLabel,
  ctaTo,
}: {
  icon: string;
  title: string;
  hint: string;
  ctaLabel: string;
  ctaTo: string;
}) {
  return (
    <div className="max-w-2xl mx-auto px-5 pt-10 pb-24">
      <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-[var(--ambient-border)] rounded-2xl bg-[var(--ambient-bg)] px-6">
        <i className={`ti ${icon} text-4xl text-[var(--ambient-text-muted)] mb-3`} />
        <p className="text-sm font-semibold text-[var(--ambient-text)]" style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}>
          {title}
        </p>
        <p className="text-xs text-[var(--ambient-text-muted)] mt-1.5 mb-5">{hint}</p>
        <Link
          to={ctaTo}
          className="
            inline-flex items-center gap-2 px-4 py-2 rounded-[10px] no-underline
            bg-[var(--ambient-accent)] hover:opacity-90 text-[#0E0E11] text-[12px] font-semibold
            transition-all duration-150 active:scale-95
          "
        >
          <i className="ti ti-plus text-[14px]" />
          {ctaLabel}
        </Link>
      </div>
    </div>
  );
}
