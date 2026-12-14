import { Link, useLocation } from "react-router-dom";
import { AREAS } from "../../data/constants";
import { useGemPanel } from "../../context/GemPanelContext";
import { useLocationState } from "../../context/LocationContext";

type NavItem = {
  label: string;
  icon: string;
  iconActive: string;
  href: string;
  isActive: (pathname: string, tab: string | null) => boolean;
};

const AREA_COLORS = ["var(--ambient-accent)", "#7AB648", "#F5C842", "#9B8FCC", "#2ABFCC", "#E05D5D"];

type SidebarProps = {
  accent?: string;
  accentSoft?: string;
};

export default function Sidebar({ accent, accentSoft }: SidebarProps) {
  const { pathname, search } = useLocation();
  const params = new URLSearchParams(search);
  const tab = params.get("tab");
  const activeArea = pathname === "/map" ? params.get("area") : null;

  const { places } = useGemPanel();
  const { currentLocation, openCityModal } = useLocationState();
  const isSurat = currentLocation.city.toLowerCase() === "surat";

  const displayedAreas = isSurat
    ? AREAS.map((a) => ({ label: a.label, color: a.color }))
    : Array.from(
        new Set(
          places
            .map((p) => p.area)
            .filter((a) => a && a !== "Local Spot")
        )
      )
        .slice(0, 6)
        .map((label, idx) => ({
          label,
          color: AREA_COLORS[idx % AREA_COLORS.length],
        }));

  const browseItems: NavItem[] = [
    {
      label: "Explore",
      icon: "ti-compass",
      iconActive: "ti-compass-filled",
      href: "/",
      isActive: (p) => p === "/",
    },
    {
      label: "Saved Gems",
      icon: "ti-bookmark",
      iconActive: "ti-bookmark-filled",
      href: "/profile?tab=saved",
      isActive: (p, t) => p === "/profile" && t === "saved",
    },
    {
      label: "My Gems",
      icon: "ti-diamond",
      iconActive: "ti-diamond-filled",
      href: "/profile?tab=gems",
      isActive: (p, t) => p === "/profile" && t !== "saved",
    },
    {
      label: "Messages",
      icon: "ti-message-circle",
      iconActive: "ti-message-circle-filled",
      href: "/messages",
      isActive: (p) => p === "/messages",
    }
  ];

  return (
    <aside
      className="
        w-56 shrink-0 hidden md:flex flex-col h-full
        bg-[#0D0906]/75 backdrop-blur-xl
        border-r border-[var(--ambient-border)]
        font-sans
        relative overflow-hidden
      "
    >
      {/* Dynamic ambient color glow from ColorThief */}
      {accent && (
        <div
          key={accent}
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 transition-opacity duration-700"
          style={{
            background: `radial-gradient(circle at 15% 25%, rgba(${accent}, 0.16), transparent 75%), linear-gradient(to bottom, rgba(${accentSoft ?? accent}, 0.08), transparent 60%)`,
          }}
        />
      )}
      {/* ── Browse ── */}
      <nav className="px-3 pt-5">
        <p className="text-[10px] text-left font-bold tracking-[0.10em] uppercase text-[var(--ambient-text-muted)] px-2 ">
          Browse
        </p>
        <ul className="space-y-[2px] mt-3">
          {browseItems.map((item) => {
            const isActive = item.isActive(pathname, tab);
            return (
              <li key={item.label}>
                <Link
                  to={item.href}
                  className={`
                    flex items-center gap-[10px] px-3 py-[7px] rounded-[10px]
                    text-[12px] font-medium transition-all duration-300
                    no-underline group
                    ${
                      isActive
                        ? "bg-[#af6844d0] text-[var(--ambient-text)]"
                        : "text-[var(--ambient-text-muted)] hover:bg-[var(--ambient-surface)] hover:text-[var(--ambient-text)]"
                    }
                  `}
                >
                  <i
                    className={`
                      ti ${isActive ? item.iconActive : item.icon}
                      text-[20px] shrink-0 transition-colors duration-150
                    `}
                  />

                  {item.label}
                  {/* active indicator dot */}
                  {isActive && (
                    <span className="ml-auto w-[5px] h-[5px] rounded-full bg-[#FAFAFA] shrink-0" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* ── Nearby Areas ── */}
      <nav className="px-3 pt-6">
        <div className="flex items-center justify-between px-2 mb-2">
          <p className="text-[10px] text-left font-bold tracking-[0.10em] uppercase text-[var(--ambient-text-muted)]">
            Nearby Areas
          </p>
          <button
            type="button"
            onClick={(e) => openCityModal(e.currentTarget)}
            className="text-[10px] text-[var(--ambient-accent)] hover:text-[#FFA070] transition-colors cursor-pointer flex items-center gap-1 font-medium"
            title="Change discovery location"
          >
            <i className="ti ti-map-pin text-[10px]" />
            <span>Change</span>
          </button>
        </div>
        <ul className="space-y-[2px] mt-2">
          {displayedAreas.map((area) => {
            const isActive = activeArea === area.label;
            return (
              <li key={area.label}>
                <Link
                  to={isActive ? "/map" : `/map?area=${encodeURIComponent(area.label)}`}
                  className={`
                    flex items-center gap-[10px] px-3 py-[7px] rounded-[10px]
                    text-[12px] transition-all duration-150 no-underline group
                    ${
                      isActive
                        ? "bg-[var(--ambient-surface-raised)] text-[var(--ambient-text)]"
                        : "text-[var(--ambient-text-muted)] hover:bg-[var(--ambient-surface)] hover:text-[var(--ambient-text)]"
                    }
                  `}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 transition-all duration-150 ${
                      isActive ? "scale-125" : "opacity-70 group-hover:opacity-100"
                    }`}
                    style={{ backgroundColor: area.color }}
                  />
                  {area.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* ── Bottom — Share a Gem CTA ── */}
      <div className="mt-auto px-3 pb-5">
        <Link
          to="/create-gem"
          className="
            w-full flex items-center justify-center gap-2 no-underline
            py-[9px] px-4 rounded-[10px]
            bg-[var(--ambient-accent)] hover:opacity-90
            text-[#0E0E11] text-[12px] font-semibold
            transition-all duration-150 cursor-pointer
            font-sans
            active:scale-[0.98]
          "
        >
          <i className="ti ti-plus text-[14px]" />
          Share a gem
        </Link>
        <p className="text-[9px] text-[var(--ambient-text-muted)] text-center mt-3 leading-relaxed px-1">
          Know a hidden spot? Share it with the city.
        </p>
      </div>
    </aside>
  );
}
