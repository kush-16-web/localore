import type { GemCardData } from "../MasonryGrid"

type Props = {
    gem: GemCardData
    onUpvoteToggle?: (id: string | number) => void
    onBookmarkToggle?: (id: string | number) => void
}

export default function GemCard({ gem, onUpvoteToggle, onBookmarkToggle }: Props) {



      return (
        <div className="flex flex-col">

  {/* Hero */}
  <div className="relative h-64 flex flex-col justify-center items-center ">
    <img
      src={gem.image}
      alt={gem.title}
      className="w-full h-full object-cover sticky top-0 z-0"
    />

    {/* Gradient */}
    <div className="absolute inset-0 bg-gradient-to-t from-[var(--ambient-bg)] via-[var(--ambient-bg)]/30 to-transparent" />

    {/* Top badges */}
    <div className="absolute top-4 left-4 flex gap-2">
      <span className="px-3 py-1 rounded-full bg-black/40 backdrop-blur-md text-xs text-white">
        {gem.category}
      </span>
    </div>

    <div className="absolute top-4 right-4">
      <span className="px-3 py-1 rounded-full bg-[var(--ambient-accent)] text-[var(--ambient-on-accent)] text-xs font-semibold flex items-center gap-1">
        <i className="ti ti-map-pin" />
        {gem.area}
      </span>
    </div>

    {/* Bottom Title */}
    <div className="absolute">
      <p className="text-white text-3xl font-['Syne']">
        {gem.title}
      </p>
    </div>
  </div>


  {/* Content */}
  <div className="p-5 flex flex-col gap-5">

    {/* Stats */}
    <div className="flex items-center justify-between">

      <button
        onClick={() => onUpvoteToggle?.(gem.id)}
        className={`flex items-center cursor-pointer gap-2 px-4 py-2 rounded-xl border transition-all duration-150 ${
          gem.isUpvoted
            ? "bg-[var(--ambient-accent)]/15 border-[var(--ambient-accent)]/30"
            : "bg-[#1B120D] border-[var(--ambient-border)]"
        }`}
      >
        <i className={`ti ${gem.isUpvoted ? "ti-heart-filled text-[var(--ambient-accent)]" : "ti-heart text-[var(--ambient-accent)]"}`} />
        <span className="text-[var(--ambient-text)]">{gem.upvotes}</span>
      </button>

      <button
        onClick={() => onBookmarkToggle?.(gem.id)}
        aria-label="Save gem"
        className={`w-11 h-11 rounded-xl cursor-pointer border flex items-center justify-center transition-all duration-150 ${
          gem.isBookmarked
            ? "bg-[var(--ambient-surface-raised)] border-[var(--ambient-accent)]/30"
            : "bg-[#1B120D] border-[var(--ambient-border)]"
        }`}
      >
        <i className={`ti ${gem.isBookmarked ? "ti-bookmark-filled text-[var(--ambient-accent)]" : "ti-bookmark text-[var(--ambient-text)]"}`} />
      </button>

    </div>


    {/* About */}
    <div className="rounded-lg bg-[#1A120D]/60 border border-[var(--ambient-border)] p-4">

      <h3 className="text-sm text-left font-semibold text-[var(--ambient-text)] mb-3">
        About this Gem
      </h3>

      <p className="text-sm text-left text-[#B88A66] leading-7">
        {gem.description}
      </p>

    </div>

    {/* gem images */}
    
    <div className="flex items-center gap-2">
        <img src={gem.image} alt="" className="w-32 h-32 rounded-xl" />
    </div>

    {/* Info Grid */}

    <div className="grid grid-cols-2 gap-3">

      <div className="rounded-xl flex flex-col justify-center items-center  border border-[var(--ambient-border)] bg-[#1A120D]/60 p-2">

        <div className="text-[var(--ambient-text-muted)] text-xs mb-1">
          Best Time
        </div>

        <div className="text-[var(--ambient-text)] text-xs font-medium flex items-center gap-2">
          <i className="ti ti-clock" />
          {gem.hours}
        </div>

      </div>


      <div className="rounded-xl flex flex-col justify-center items-center  border border-[var(--ambient-border)] bg-[#1A120D]/60">

        <div className="text-[var(--ambient-text-muted)] text-xs mb-1">
          Area
        </div>

        <div className="text-[var(--ambient-text)] text-xs font-medium flex items-center gap-2">
          <i className="ti ti-map-pin" />
          {gem.area}
        </div>

      </div>

    </div>


    {/* Author */}

    <div className="rounded-2xl border border-[var(--ambient-border)] bg-[#1A120D]/60 p-4">

      <div className="text-xs text-[var(--ambient-text-muted)] mb-3">
        Submitted by
      </div>

      <div className="flex items-center gap-3">

        <div className="w-11 h-11 rounded-full bg-[var(--ambient-accent)] flex items-center justify-center font-semibold text-[var(--ambient-on-accent)]">
          KD
        </div>

        <div>

          <div className="text-[var(--ambient-text)]">
            Karan Dave
          </div>

          <div className="text-xs text-[var(--ambient-text-muted)]">
            Local Explorer
          </div>

        </div>

      </div>

    </div>


    {/* Tags */}

    <div>

      <div className="text-sm text-[var(--ambient-text-muted)] font-bold mb-2 flex items-center">
        <i className="ti ti-hash"></i> Tags 
      </div>

      <div className="flex flex-wrap gap-2">

        <span className="px-3 py-1 rounded-full bg-[var(--ambient-surface-raised)] text-[#D9A27B] text-xs">
          #StreetFood
        </span>

        <span className="px-3 py-1 rounded-full bg-[var(--ambient-surface-raised)] text-[#D9A27B] text-xs">
          #Dessert
        </span>

        <span className="px-3 py-1 rounded-full bg-[var(--ambient-surface-raised)] text-[#D9A27B] text-xs">
          #LocalFavorite
        </span>

      </div>

    </div>

  </div>


  {/* Sticky Bottom */}

  <div className="sticky bottom-0 p-4 bg-gradient-to-t from-[var(--ambient-bg)] to-transparent">

    <button className="w-full rounded-xl bg-[var(--ambient-accent)] cursor-pointer  text-[var(--ambient-on-accent)] font-semibold py-3 hover:opacity-90 transition">
      Open in Maps <i className="ti ti-map"></i>
    </button>

  </div>

    </div>
  )
}

  