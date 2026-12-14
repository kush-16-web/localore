import { useNavigate } from "react-router-dom";
import GemForm from "../../components/GemForm/GemForm";

export default function SubmitGem() {
  const navigate = useNavigate();

  return (
    <div className="h-full overflow-y-auto scrollbar-thin scrollbar-thumb-[var(--ambient-border)] scrollbar-track-[var(--ambient-bg)]">
      <div className="max-w-lg mx-auto px-5 py-8 md:py-12 font-sans">
        {/* Page heading */}
        <div className="mb-6">
          <h1
            className="flex items-center gap-2.5 text-2xl font-bold text-[var(--ambient-text)]"
            style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
          >
            <i className="ti ti-diamond-filled text-xl text-[var(--ambient-accent)]" />
            Share a Gem
          </h1>
          <p className="text-[13px] text-[var(--ambient-text-muted)] mt-1.5 leading-relaxed">
            Know a hidden spot? Share it with the city.
          </p>
        </div>

        <div className="bg-[var(--ambient-surface)]/80 border border-[var(--ambient-border)] rounded-2xl p-5 backdrop-blur-sm">
          <GemForm onSuccess={() => navigate("/profile?tab=gems")} />
        </div>
      </div>
    </div>
  );
}
