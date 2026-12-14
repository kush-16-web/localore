import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Drawer } from "vaul";
import GemForm from "../GemForm/GemForm";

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
  const [shareOpen, setShareOpen] = useState(false);

  const activeSlot = ROUTE_TO_SLOT[pathname] ?? -1;

  return (
    <>
      {/* ── Floating iOS-style Rounded Pill Navbar with Gliding Active Indicator ── */}
      <div className="fixed inset-x-0 bottom-0 z-50 md:hidden pointer-events-none px-3.5 pb-[max(0.65rem,env(safe-area-inset-bottom))]">
        <nav
          aria-label="Mobile navigation"
          className="
            pointer-events-auto relative mx-auto max-w-md
            grid grid-cols-5 items-center
            h-[60px] px-1.5 rounded-full
            backdrop-blur-2xl border shadow-[0_12px_40px_rgba(0,0,0,0.55)]
            transition-colors duration-300
          "
          style={{
            backgroundColor: "color-mix(in srgb, var(--ambient-surface) 78%, transparent)",
            borderColor: "color-mix(in srgb, var(--ambient-border) 90%, rgba(255,255,255,0.12))",
          }}
        >
          {/* Gliding active pill that slides smoothly across the 5 slots */}
          {activeSlot >= 0 && (
            <div
              aria-hidden="true"
              className="
                pointer-events-none absolute top-1.5 bottom-1.5 left-1.5
                w-[calc((100%-12px)/5)] rounded-full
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
