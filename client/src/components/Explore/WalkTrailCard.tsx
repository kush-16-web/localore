import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import type { UnifiedPlace } from "../../types/place";
import { calculateDistanceKm, formatDistance } from "../../utils/geo";

interface WalkTrailCardProps {
  places: UnifiedPlace[];
  onSelectPlace: (place: UnifiedPlace) => void;
}

/**
 * Compact 2-stop walkable trail card pairing the two closest spots in the feed.
 */
export default function WalkTrailCard({ places, onSelectPlace }: WalkTrailCardProps) {
  const trail = useMemo(() => {
    if (places.length < 2) return null;
    const stop1 = places[0];
    const stop2 = places[1];
    const legKm = calculateDistanceKm(stop1.coordinates, stop2.coordinates);
    const totalKm = (stop1.distanceKm ?? 0) + legKm;
    const walkMins = Math.max(5, Math.round(totalKm * 12));
    return {
      stop1,
      stop2,
      distLabel: formatDistance(totalKm) ?? `${totalKm.toFixed(1)} km`,
      walkMins,
    };
  }, [places]);

  if (!trail) return null;

  return (
    <button
      type="button"
      onClick={() => onSelectPlace(trail.stop1)}
      className="w-full text-left rounded-lg border p-3.5 transition-colors cursor-pointer active:scale-[0.99]"
      style={{
        backgroundColor: "var(--ambient-surface)",
        borderColor: "var(--ambient-border)",
      }}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span
          className="font-cmono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border"
          style={{
            borderColor: "var(--ambient-border)",
            color: "var(--ambient-text-muted)",
          }}
        >
          2-Stop Walk
        </span>
        <span
          className="font-cmono text-[11px]"
          style={{ color: "var(--ambient-text-muted)" }}
        >
          {trail.distLabel} · {trail.walkMins} min
        </span>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span
            className="font-display text-sm font-bold truncate"
            style={{ color: "var(--ambient-text)" }}
          >
            {trail.stop1.title}
          </span>
          <span
            className="shrink-0 font-cmono text-xs"
            style={{ color: "var(--ambient-accent)" }}
          >
            ----
          </span>
          <span
            className="font-display text-sm font-bold truncate"
            style={{ color: "var(--ambient-text)" }}
          >
            {trail.stop2.title}
          </span>
        </div>
        <ArrowRight
          size={15}
          className="shrink-0"
          style={{ color: "var(--ambient-accent)" }}
        />
      </div>
    </button>
  );
}
