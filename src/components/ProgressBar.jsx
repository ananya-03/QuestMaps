export default function ProgressBar({ current, total }) {
  const pct = total > 0 ? Math.min(100, (current / total) * 100) : 0;

  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between font-display text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
        <span>{current} quests unlocked</span>
        <span>{total} live pins</span>
      </div>
      <div className="h-4 overflow-hidden border-4 border-slate-950 bg-white">
        <div
          className="h-full bg-[linear-gradient(90deg,#ff5d9e_0%,#ffd400_50%,#43d7ff_100%)] transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
