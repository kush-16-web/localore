import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Drawer } from "vaul";
import GemForm from "../GemForm/GemForm";
import { useGemPanel } from "../../context/GemPanelContext";

type NavItem = {
  label: string;
  href: string;
  iconDefault: string;
  iconActive: string;
};

const LEFT_ITEMS: NavItem[] = [
  {
    label: "Explore",
    href: "/",
    iconDefault: "ti-compass",
    iconActive: "ti-compass-filled",
  },
  {
    label: "Map",
    href: "/map",
    iconDefault: "ti-map-pin",
    iconActive: "ti-map-pin-filled",
  },
];

const RIGHT_ITEMS: NavItem[] = [
  {
    label: "Messages",
    href: "/messages",
    iconDefault: "ti-message-circle",
    iconActive: "ti-message-circle-filled",
  },
  {
    label: "Profile",
    href: "/profile",
    iconDefault: "ti-user",
    iconActive: "ti-user-filled",
  },
];

// Slot positions across the 5-slot pill: [0: Explore, 1: Map, 2: (+), 3: Messages, 4: Profile]
const ROUTE_TO_SLOT: Record<string, number> = {
  "/": 0,
  "/map": 1,
  "/messages": 3,
  "/profile": 4,
};

export default function BottomNav() {
  const { pathname } = useLocation();
  const { activeRouteTarget } = useGemPanel();
  const [shareOpen, setShareOpen] = useState(false);
  const [mapMenuOpen, setMapMenuOpen] = useState(true);

  const isMapRoute = pathname === "/map";
  const isNavCollapsed = isMapRoute && !mapMenuOpen;

  // Automatically collapse bottom bar once when entering active route on /map
  useEffect(() => {
    if (isMapRoute && activeRouteTarget) {
      setMapMenuOpen(false);
    } else if (!isMapRoute) {
      setMapMenuOpen(true);
    }
  }, [isMapRoute, activeRouteTarget]);

  const activeSlot = ROUTE_TO_SLOT[pathname] ?? -1;

  return (
    <>
      {/* ── Single Dynamic-Island Morphing Pill Navbar ── */}
      <div className="fixed inset-x-0 bottom-0 z-50 md:hidden pointer-events-none px-3.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] flex flex-col items-center">
        {isMapRoute && !isNavCollapsed && (
          <button
            type="button"
            onClick={() => setMapMenuOpen(false)}
            aria-label="Collapse navigation menu"
            className="pointer-events-auto liquid-glass mb-1.5 px-3 py-0.5 rounded-full text-[10px] font-cmono text-[var(--ambient-text-muted)] cursor-pointer active:scale-95 transition-all"
          >
            <i className="ti ti-chevron-down text-xs" />
          </button>
        )}

        <nav
          aria-label="Mobile navigation"
          onClick={isNavCollapsed ? () => setMapMenuOpen(true) : undefined}
          className={`
            pointer-events-auto relative overflow-hidden
            rounded-full liquid-glass
            transition-[width,height,padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]
            ${
              isNavCollapsed
                ? "w-[116px] h-[38px] px-3 cursor-pointer active:scale-95"
                : "w-full max-w-md h-[60px] px-1.5"
            }
          `}
        >
          {/* Collapsed Shutter Label */}
          <div
            className={`absolute inset-0 flex items-center justify-center gap-1.5 text-[11px] font-cmono font-bold text-[var(--ambient-text)] transition-all duration-200 ${
              isNavCollapsed
                ? "opacity-100 scale-100"
                : "opacity-0 scale-90 pointer-events-none"
            }`}
          >
            <i className="ti ti-chevron-up text-sm" />
            <span>Menu</span>
          </div>

          {/* Expanded 5-Slot Navigation Grid */}
          <div
            className={`relative h-full w-full grid grid-cols-5 items-center transition-all duration-200 ${
              isNavCollapsed
                ? "opacity-0 scale-90 pointer-events-none"
                : "opacity-100 scale-100"
            }`}
          >
            {/* Gliding active pill that slides smoothly across the 5 slots */}
            {activeSlot >= 0 && (
              <div
                aria-hidden="true"
                className="
                  pointer-events-none absolute top-1.5 bottom-1.5 left-0
                  w-[calc(100%/5)] rounded-full
                  transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]
                "
                style={{
                  transform: `translateX(${activeSlot * 100}%)`,
                  backgroundColor: "color-mix(in srgb, var(--ambient-accent) 18%, transparent)",
                  border: "1px solid color-mix(in srgb, var(--ambient-accent) 42%, transparent)",
                }}
              />
            )}

            {LEFT_ITEMS.map((item) => (
              <NavLink key={item.href} item={item} active={pathname === item.href} />
            ))}

            {/* Center (+) Share-a-Gem Action */}
            <div className="relative z-10 flex items-center justify-center">
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                aria-label="Share a gem"
                className="
                  w-11 h-11 rounded-full cursor-pointer
                  flex items-center justify-center
                  transition-transform duration-150 active:scale-90
                  border shadow-md
                "
                style={{
                  backgroundColor: "var(--ambient-accent)",
                  borderColor: "var(--ambient-border)",
                  color: "var(--ambient-on-accent)",
                }}
              >
                <i className="ti ti-plus text-xl" />
              </button>
            </div>

            {RIGHT_ITEMS.map((item) => (
              <NavLink key={item.href} item={item} active={pathname === item.href} />
            ))}
          </div>
        </nav>
      </div>

      {/* ── Share-a-gem bottom sheet ─────────────────────────────────────── */}
      <Drawer.Root open={shareOpen} onOpenChange={setShareOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 bg-black/65 z-[998]" />
          <Drawer.Content
            className="
              fixed inset-x-0 bottom-0 z-[999]
              h-[92dvh] outline-none rounded-t-3xl border-t border-white/10
              shadow-[0_-16px_50px_rgba(0,0,0,0.6)]
              flex flex-col overflow-hidden bg-[var(--ambient-bg)]
              font-sans
            "
          >
            {/* Drag handle */}
            <div className="relative z-10 shrink-0 flex justify-center pt-2.5 pb-1 cursor-grab active:cursor-grabbing">
              <div className="h-1.5 w-11 rounded-full bg-white/30" />
            </div>

            {/* Sheet header */}
            <div className="relative z-10 shrink-0 flex items-center justify-between px-5 pt-1 pb-3 border-b border-[var(--ambient-border)]/70">
              <Drawer.Title
                className="flex items-center gap-2 text-[16px] font-bold text-[var(--ambient-text)] font-display"
              >
                <i className="ti ti-diamond-filled text-[15px] text-[var(--ambient-accent)]" />
                Drop a Spot
              </Drawer.Title>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="Close"
                className="grid h-8 w-8 place-items-center cursor-pointer rounded-full
                  bg-black/40 text-[var(--ambient-text-muted)] ring-1 ring-white/10
                  active:scale-90 hover:text-[var(--ambient-text)] transition-all"
              >
                <i className="ti ti-x text-base" />
              </button>
            </div>

            {/* Scrollable form body */}
            <div className="relative z-10 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] scrollbar-none">
              <GemForm onSuccess={() => setShareOpen(false)} />
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      to={item.href}
      className="relative z-10 flex flex-col items-center justify-center gap-0.5 py-1.5 no-underline"
    >
      <i
        className={`ti text-[20px] transition-colors duration-200 ${active ? item.iconActive : item.iconDefault
          }`}
        style={{
          color: active ? "var(--ambient-accent)" : "var(--ambient-text-muted)",
        }}
      />
      <span
        className="text-[10px] font-medium transition-colors duration-200"
        style={{
          color: active ? "var(--ambient-text)" : "var(--ambient-text-muted)",
        }}
      >
        {item.label}
      </span>
    </Link>
  );
}
