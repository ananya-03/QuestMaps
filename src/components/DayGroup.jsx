import { DAY_COLORS } from '../utils/constants';

export default function DayGroup({ day, stops, route, theme }) {
  const color = DAY_COLORS[(day - 1) % DAY_COLORS.length];
  const durationMinutes = route?.duration ? Math.round(route.duration / 60) : null;
  const distanceKm = route?.distance ? (route.distance / 1000).toFixed(1) : null;
  const title = theme ? `Day ${day}: ${theme}` : `Day ${day}`;

  return (
    <section className="pixel-panel overflow-hidden">
      <div
        className="flex items-center justify-between border-b-4 border-slate-950 px-4 py-3"
        style={{ backgroundColor: color }}
      >
        <div>
          <p className="font-display text-[10px] uppercase tracking-[0.25em] text-slate-950/70">Quest Route</p>
          <h3 className="font-display text-lg font-bold text-slate-950">{title}</h3>
        </div>
        <div className="text-right text-xs text-slate-950/80">
          <p>{stops.length} stops</p>
          {durationMinutes ? <p>{durationMinutes} min · {distanceKm} km</p> : <p>Route pending</p>}
        </div>
      </div>

      <ul className="divide-y-2 divide-slate-950/10">
        {stops.map((poi, index) => (
          <li key={poi.id} className="flex items-start gap-3 bg-[var(--panel-bg)] px-4 py-3">
            <span
              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border-2 border-slate-950 text-xs font-bold text-slate-950"
              style={{ backgroundColor: color }}
            >
              {index + 1}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[var(--text-primary)]">{poi.name}</p>
              <p className="truncate text-xs text-[var(--text-secondary)]">{poi.address}</p>
              {poi.arrivalTime ? (
                <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-[var(--electric)]">
                  {poi.arrivalTime} · {poi.duration}
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
