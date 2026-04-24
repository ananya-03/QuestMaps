import { useState } from 'react';
import { motion } from 'framer-motion';
import { normalizeCityResults, searchCity } from '../api/grabmaps';
import useQuestStore from '../store/useQuestStore';
import { PRESET_CITIES } from '../utils/constants';

export default function CitySearch() {
  const setActiveCity = useQuestStore((state) => state.setActiveCity);
  const setError = useQuestStore((state) => state.setError);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  async function handleSearch() {
    if (!query.trim()) {
      return;
    }

    setSearching(true);
    try {
      const response = await searchCity(query, 'IDN');
      setResults(normalizeCityResults(response, 'IDN'));
      setError('');
    } catch (error) {
      setError(error.message);
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  function chooseCity(city) {
    setActiveCity(city);
    setResults([]);
    setQuery('');
  }

  return (
    <div className="absolute left-1/2 top-4 z-30 w-[min(92vw,26rem)] -translate-x-1/2">
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="pixel-panel bg-[var(--panel-bg)]/95 p-2.5 shadow-2xl"
      >
        <div className="flex items-center gap-2">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                handleSearch();
              }
            }}
            className="h-11 flex-1 border-4 border-slate-950 bg-[#fff6d6] px-3 text-sm text-slate-950 outline-none placeholder:text-slate-950/40 focus:bg-white"
            placeholder="Search city..."
          />
          <button
            type="button"
            onClick={handleSearch}
            className="h-11 border-4 border-slate-950 bg-[var(--accent)] px-4 font-display text-[10px] uppercase tracking-[0.14em] text-slate-950 transition hover:-translate-y-0.5"
          >
            {searching ? '...' : 'Go'}
          </button>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {PRESET_CITIES.map((city) => (
            <button
              key={city.name}
              type="button"
              onClick={() => chooseCity(city)}
              className="border-4 border-slate-950 bg-[var(--electric)] px-2.5 py-1.5 font-display text-[9px] uppercase tracking-[0.1em] text-slate-950 transition hover:-translate-y-0.5"
            >
              {city.name}
            </button>
          ))}
        </div>

        {results.length > 0 && (
          <ul className="mt-3 overflow-hidden border-4 border-slate-950">
            {results.map((result) => (
              <li key={result.id}>
                <button
                  type="button"
                  onClick={() =>
                    chooseCity({
                      name: result.name,
                      lat: result.lat,
                      lng: result.lng,
                      country: result.country,
                      radius: 7,
                    })
                  }
                  className="flex w-full items-start justify-between gap-3 border-b-2 border-slate-950/10 bg-[#fff6d6] px-4 py-3 text-left transition hover:bg-white"
                >
                  <span>
                    <span className="block text-sm font-medium text-slate-950">{result.name}</span>
                    <span className="block text-xs text-slate-950/60">{result.address}</span>
                  </span>
                  <span className="pt-0.5 font-display text-[10px] uppercase tracking-[0.22em] text-slate-950/50">{result.country}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </motion.div>
    </div>
  );
}
