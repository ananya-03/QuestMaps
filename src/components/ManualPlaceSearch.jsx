import { useState } from 'react';
import { normalizeCityResults, searchCity } from '../api/grabmaps';
import useQuestStore from '../store/useQuestStore';
import { playUiClickSound } from '../utils/sound';

export default function ManualPlaceSearch() {
  const pois = useQuestStore((state) => state.pois);
  const setPois = useQuestStore((state) => state.setPois);
  const collectPOI = useQuestStore((state) => state.collectPOI);
  const setSelectedPOI = useQuestStore((state) => state.setSelectedPOI);
  const activeCity = useQuestStore((state) => state.activeCity);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);

  async function doSearch() {
    if (!query.trim()) {
      return;
    }

    const data = await searchCity(query, activeCity?.country ?? 'SGP');
    setResults(normalizeCityResults(data, activeCity?.country ?? 'SGP'));
  }

  function addPlace(place) {
    playUiClickSound();
    const custom = {
      id: `custom-${place.id ?? Date.now()}`,
      name: place.name,
      lat: place.lat,
      lng: place.lng,
      category: 'custom',
      popularityScore: 0.58,
      address: place.address ?? '',
      isCustom: true,
    };

    setPois([...pois, custom]);
    collectPOI(custom.id);
    setSelectedPOI(custom);
    setResults([]);
    setQuery('');
  }

  return (
    <div className="border-b-4 border-slate-950 bg-[#fff6d6] px-4 py-3">
      <p className="mb-2 font-display text-[10px] uppercase tracking-[0.2em] text-slate-950/60">Add Any Place</p>
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              doSearch();
            }
          }}
          placeholder="Gardens by the Bay..."
          className="h-11 flex-1 border-4 border-slate-950 bg-white px-3 text-sm text-slate-950 outline-none"
        />
        <button
          type="button"
          onClick={doSearch}
          className="border-4 border-slate-950 bg-[var(--accent)] px-3 font-display text-[10px] uppercase tracking-[0.14em] text-slate-950"
        >
          Add
        </button>
      </div>

      {results.length > 0 && (
        <ul className="mt-2 border-4 border-slate-950 bg-white">
          {results.slice(0, 5).map((result) => (
            <li key={result.id}>
              <button
                type="button"
                onClick={() => addPlace(result)}
                className="flex w-full items-center justify-between border-b border-slate-950/10 px-3 py-2 text-left text-sm text-slate-950 hover:bg-[#fff1ba]"
              >
                <span>{result.name}</span>
                <span className="font-display text-[10px] uppercase tracking-[0.14em]">+ Add</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
