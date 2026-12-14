import { useMemo, useState } from "react";
import { useGemPanel } from "../../context/GemPanelContext";
import { useLocationState } from "../../context/LocationContext";
import { PLACE_CATEGORIES, type GemDraft } from "../../types/place";

type GemFormProps = {
  onSuccess: () => void;
};

const inputBase = `
  w-full bg-[var(--ambient-bg)] border rounded-xl outline-none px-3.5 py-2.5
  text-[13px] text-[var(--ambient-text)] placeholder:text-[var(--ambient-text-muted)]
  transition-colors duration-150 font-sans
`;
const inputIdle = "border-[var(--ambient-border)] focus:border-[var(--ambient-accent)]";
const labelCls =
  "block text-[10px] font-bold tracking-[0.10em] uppercase text-[var(--ambient-text-muted)] mb-1.5";

export default function GemForm({ onSuccess }: GemFormProps) {
  const { addGem, places } = useGemPanel();
  const { currentLocation } = useLocationState();

  const [image, setImage] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("");
  const [area, setArea] = useState<string>("");
  const [hours, setHours] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [website, setWebsite] = useState("");
  const [reelUrl, setReelUrl] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [showDetails, setShowDetails] = useState(false);

  // Derive area suggestions dynamically from the active city's places (no hardcoded city areas)
  const suggestedAreas = useMemo(() => {
    const unique = new Set<string>();
    places.forEach((p) => {
      const a = p.area?.trim();
      if (a && a !== "Local Spot") unique.add(a);
    });
    return Array.from(unique).slice(0, 12);
  }, [places]);

  const parsedTags = useMemo(
    () =>
      Array.from(
        new Set(
          tagsInput
            .split(",")
            .map((t) => t.trim().replace(/^#+/, ""))
            .filter(Boolean)
        )
      ).slice(0, 5),
    [tagsInput]
  );

  const canSubmit =
    title.trim() !== "" &&
    category !== "" &&
    area.trim() !== "" &&
    image.trim() !== "" &&
    description.trim() !== "";

  // Only render the preview <img> once the URL plausibly points at an image
  const showPreview = /^https?:\/\//i.test(image.trim());

  const previewSrc = useMemo(() => image.trim(), [image]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    addGem({
      title: title.trim(),
      category,
      area: area.trim(),
      city: currentLocation.city,
      coordinates: currentLocation.coordinates,
      image: image.trim(),
      description: description.trim(),
      hours: hours.trim() || "Open 24/7",
      address: address.trim() || undefined,
      website: website.trim() || undefined,
      reelUrl: reelUrl.trim() || undefined,
      videoUrl: /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(reelUrl.trim())
        ? reelUrl.trim()
        : undefined,
      tags: parsedTags.length > 0 ? parsedTags : undefined,
    } satisfies GemDraft);

    onSuccess();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Active city + storage notice */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-dashed border-[var(--ambient-border)] bg-[var(--ambient-bg)]/60">
        <div className="flex items-center gap-2 min-w-0">
          <i className="ti ti-map-pin text-[14px] text-[var(--ambient-accent)] shrink-0" />
          <p className="text-[11px] leading-snug text-[var(--ambient-text-muted)] truncate">
            Pinning in <span className="text-[var(--ambient-text)] font-medium">{currentLocation.city}</span>{" "}
            <span className="opacity-70">
              ({currentLocation.coordinates.lat.toFixed(3)}, {currentLocation.coordinates.lng.toFixed(3)})
            </span>
          </p>
        </div>
        <span className="shrink-0 text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full border border-[var(--ambient-border)] text-[var(--ambient-text-muted)]">
          Saved locally
        </span>
      </div>

      {/* Image URL + live preview */}
      <div>
        <label htmlFor="gem-image" className={labelCls}>
          Photo URL
        </label>
        <div className="flex gap-3">
          <div
            className={`
              w-20 h-20 shrink-0 rounded-xl overflow-hidden grid place-items-center
              bg-[var(--ambient-bg)] border ${inputIdle}
            `}
          >
            {showPreview ? (
              <img
                src={previewSrc}
                alt="Preview"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              <i className="ti ti-photo text-xl text-[var(--ambient-text-muted)]" />
            )}
          </div>
          <input
            id="gem-image"
            type="url"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder="https://… paste any photo link"
            className={`${inputBase} ${inputIdle}`}
          />
        </div>
      </div>

      {/* Title */}
      <div>
        <label htmlFor="gem-title" className={labelCls}>
          Title
        </label>
        <input
          id="gem-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={60}
          placeholder="e.g. Hidden rooftop café, quiet overlook…"
          className={`${inputBase} ${inputIdle}`}
        />
      </div>

      {/* Category chips */}
      <div>
        <span className={labelCls}>Category</span>
        <div className="flex flex-wrap gap-[7px]">
          {PLACE_CATEGORIES.filter((c) => c !== "All").map((cat) => {
            const isActive = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(isActive ? "" : cat)}
                className={`
                  px-[13px] py-[6px] rounded-full text-[11px] font-medium cursor-pointer
                  transition-all duration-150 active:scale-95 border
                  ${
                    isActive
                      ? "bg-[var(--ambient-surface-raised)] text-[var(--ambient-accent)] border-[var(--ambient-accent)]/40"
                      : "text-[var(--ambient-text-muted)] border-[var(--ambient-border)] hover:bg-[var(--ambient-surface)]"
                  }
                `}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Area + hours */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="gem-area" className={labelCls}>
            Area / Neighborhood
          </label>
          <input
            id="gem-area"
            type="text"
            list="known-areas"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder={`e.g. Neighborhood in ${currentLocation.city}`}
            className={`${inputBase} ${inputIdle}`}
          />
          {suggestedAreas.length > 0 && (
            <datalist id="known-areas">
              {suggestedAreas.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
          )}
        </div>
        <div>
          <label htmlFor="gem-hours" className={labelCls}>
            Best time <span className="normal-case font-medium text-[var(--ambient-text-muted)]">(optional)</span>
          </label>
          <input
            id="gem-hours"
            type="text"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            placeholder="e.g. 6 PM - 11 PM"
            className={`${inputBase} ${inputIdle}`}
          />
        </div>
      </div>

      {/* Reel / Video Link (optional) */}
      <div>
        <label htmlFor="gem-reel" className={labelCls}>
          Reel / Video URL <span className="normal-case font-medium text-[var(--ambient-text-muted)]">(optional — IG, TikTok, MP4)</span>
        </label>
        <input
          id="gem-reel"
          type="url"
          value={reelUrl}
          onChange={(e) => setReelUrl(e.target.value)}
          placeholder="https://instagram.com/reel/… or direct .mp4"
          className={`${inputBase} ${inputIdle}`}
        />
      </div>

      {/* Description */}
      <div>
        <label htmlFor="gem-description" className={labelCls}>
          What makes it a gem?
        </label>
        <textarea
          id="gem-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          maxLength={280}
          placeholder="The story only a local would know — what to order, when to go, how to find it…"
          className={`${inputBase} ${inputIdle} resize-none leading-relaxed`}
        />
        <p className={`text-right text-[10px] mt-1 ${description.length >= 280 ? "text-[var(--ambient-accent)]" : "text-[var(--ambient-text-muted)]"}`}>
          {description.length}/280
        </p>
      </div>

      {/* Optional UnifiedPlace metadata */}
      <div className="border-t border-[var(--ambient-border)]/60 pt-2">
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          className="flex items-center justify-between w-full text-left py-1.5 text-[11px] font-medium text-[var(--ambient-text-muted)] hover:text-[var(--ambient-text)] transition-colors cursor-pointer"
        >
          <span>More details (address, tags, website)</span>
          <i className={`ti ${showDetails ? "ti-chevron-up" : "ti-chevron-down"} text-sm`} />
        </button>

        {showDetails && (
          <div className="flex flex-col gap-3 mt-2">
            <div>
              <label htmlFor="gem-address" className={labelCls}>
                Address <span className="normal-case font-medium text-[var(--ambient-text-muted)]">(optional)</span>
              </label>
              <input
                id="gem-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street name or landmark"
                className={`${inputBase} ${inputIdle}`}
              />
            </div>

            <div>
              <label htmlFor="gem-tags" className={labelCls}>
                Tags <span className="normal-case font-medium text-[var(--ambient-text-muted)]">(comma-separated, up to 5)</span>
              </label>
              <input
                id="gem-tags"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="sunset, coffee, quiet, budget"
                className={`${inputBase} ${inputIdle}`}
              />
              {parsedTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {parsedTags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--ambient-surface-raised)] text-[var(--ambient-accent)] border border-[var(--ambient-accent)]/30"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="gem-website" className={labelCls}>
                Website / Instagram <span className="normal-case font-medium text-[var(--ambient-text-muted)]">(optional)</span>
              </label>
              <input
                id="gem-website"
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://…"
                className={`${inputBase} ${inputIdle}`}
              />
            </div>
          </div>
        )}
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={!canSubmit}
        className={`
          w-full flex items-center justify-center gap-2 py-3 rounded-xl
          text-[13px] font-semibold border-none cursor-pointer
          transition-all duration-150 active:scale-[0.98]
          ${
            canSubmit
              ? "bg-[var(--ambient-accent)] hover:opacity-90 text-[#0E0E11]"
              : "bg-[var(--ambient-surface-raised)] text-[var(--ambient-text-muted)] cursor-not-allowed"
          }
        `}
      >
        <i className="ti ti-diamond-filled text-[15px]" />
        Share this gem
      </button>
    </form>
  );
}
