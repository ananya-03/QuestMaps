import { useMemo } from 'react';

export default function HotelWidget({ poi }) {
  const hotels = useMemo(() => createHotelSuggestions(poi), [poi]);

  return (
    <div className="space-y-3">
      <p className="text-xs text-[var(--text-secondary)]">
        Best stays near <span className="text-[var(--accent)]">{poi.name}</span>
      </p>
      {hotels.map((hotel) => (
        <div key={hotel.name} className="pixel-panel bg-[var(--panel-strong)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-sm text-[var(--text-primary)]">{hotel.name}</p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{hotel.distance} away</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[var(--accent)]">{hotel.priceRange}</p>
              <p className="text-xs text-[var(--text-secondary)]">{hotel.rating.toFixed(1)} ★</p>
            </div>
          </div>
          <p className="mt-3 text-xs italic text-[var(--text-secondary)]">"{hotel.reviewSnippet}"</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {hotel.tags.map((tag) => (
              <span key={tag} className="pixel-chip px-2 py-1 text-[9px] text-slate-950">
                {tag}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function createHotelSuggestions(poi) {
  const area = poi?.city || poi?.name || 'the district';
  return [
    {
      name: `${area} Atlas Hotel`,
      distance: '4 min walk',
      priceRange: '$$',
      rating: 4.4,
      reviewSnippet: 'Great base for short city quests, with fast check-in and reliable breakfast.',
      tags: ['Breakfast', 'Fast WiFi', 'Quest HQ'],
    },
    {
      name: `${area} Lantern Suites`,
      distance: '8 min walk',
      priceRange: '$$$',
      rating: 4.6,
      reviewSnippet: 'Guests love the rooftop views and the easy evening return after busy sightseeing.',
      tags: ['Rooftop', 'Pool', 'Late Check-in'],
    },
    {
      name: `${area} Scout Inn`,
      distance: '12 min walk',
      priceRange: '$',
      rating: 4.1,
      reviewSnippet: 'Simple, clean, and well-placed if you care more about location than luxury.',
      tags: ['Budget', 'Transit', '24/7 Desk'],
    },
  ];
}
