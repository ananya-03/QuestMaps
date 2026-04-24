import { CATEGORY_EMOJI } from '../utils/constants';

export default function PlaceCard({ poi }) {
  return (
    <div className="pixel-panel w-72 p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="mb-1 font-display text-[10px] uppercase tracking-[0.28em] text-[var(--electric)]">Unlocked stop</p>
          <h3 className="font-display text-xl leading-tight text-[var(--text-primary)]">{poi.name}</h3>
        </div>
        <span className="text-2xl">{CATEGORY_EMOJI[poi.category] ?? '📍'}</span>
      </div>
      <p className="mb-3 text-sm text-[var(--text-secondary)]">{poi.address}</p>
      <div className="pixel-chip flex items-center justify-between px-3 py-2 text-xs text-slate-950">
        <span>Popularity</span>
        <span>{Math.round((poi.popularityScore ?? 0.5) * 100)}%</span>
      </div>
    </div>
  );
}
