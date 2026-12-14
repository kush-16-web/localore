import { useMemo } from "react";

interface AmbientBackdropProps {
  imageUrl?: string;
  videoUrl?: string;
  intensity?: "subtle" | "cinema";
  className?: string;
}

const DIRECT_VIDEO_RE = /\.(mp4|webm|mov|m4v)(\?.*)?$/i;

/**
 * D:\island-inspired cinema ambient backdrop.
 * Renders a scaled, heavily blurred + saturated duplicate of the active video
 * (live YouTube Ambient Mode) or photo (zero-CORS fallback) behind a crisp
 * dark scrim so real photo/video colors bloom naturally without AI gradients.
 */
export default function AmbientBackdrop({
  imageUrl,
  videoUrl,
  intensity = "cinema",
  className = "",
}: AmbientBackdropProps) {
  const hasDirectVideo = useMemo(
    () => Boolean(videoUrl && DIRECT_VIDEO_RE.test(videoUrl.trim())),
    [videoUrl]
  );

  if (!hasDirectVideo && !imageUrl) {
    return null;
  }

  const isCinema = intensity === "cinema";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      {hasDirectVideo ? (
        <video
          key={videoUrl}
          src={videoUrl}
          autoPlay
          muted
          loop
          playsInline
          className="h-full w-full object-cover will-change-transform transition-opacity duration-700"
          style={{
            transform: "scale(1.35)",
            filter: isCinema
              ? "blur(85px) saturate(210%) brightness(0.42)"
              : "blur(100px) saturate(180%) brightness(0.24)",
            opacity: isCinema ? 0.92 : 0.65,
          }}
        />
      ) : (
        <img
          key={imageUrl}
          src={imageUrl}
          alt=""
          loading="eager"
          decoding="async"
          className="h-full w-full object-cover will-change-transform transition-opacity duration-700"
          style={{
            transform: "scale(1.35)",
            filter: isCinema
              ? "blur(95px) saturate(220%) brightness(0.38)"
              : "blur(110px) saturate(190%) brightness(0.22)",
            opacity: isCinema ? 0.92 : 0.6,
          }}
        />
      )}

      {/* Scrim overlay keeping Pure Black contrast crisp and text legible */}
      <div
        className="absolute inset-0"
        style={{
          background: isCinema
            ? "radial-gradient(circle at 65% 25%, transparent 15%, rgba(9, 9, 11, 0.72) 85%), linear-gradient(180deg, rgba(9, 9, 11, 0.25) 0%, rgba(9, 9, 11, 0.90) 100%)"
            : "radial-gradient(circle at 50% 20%, rgba(9, 9, 11, 0.35) 0%, rgba(9, 9, 11, 0.88) 80%), linear-gradient(180deg, rgba(9, 9, 11, 0.45) 0%, rgba(9, 9, 11, 0.95) 100%)",
        }}
      />
    </div>
  );
}
