import { useEffect, useState } from 'react';
import { fetchNearbyPOIs, normalizePlaces } from './api/grabmaps';
import AgentPanel from './components/AgentPanel';
import CitySearch from './components/CitySearch';
import MapView from './components/MapView';
import PlaceDetailPanel from './components/PlaceDetailPanel';
import SidePanel from './components/SidePanel';
import UnlockToast from './components/UnlockToast';
import useQuestStore from './store/useQuestStore';
import { mergeWithSeeds } from './utils/constants';
import { primeAudio } from './utils/sound';

export default function App() {
  const activeCity = useQuestStore((state) => state.activeCity);
  const collected = useQuestStore((state) => state.collected);
  const mascotTraveling = useQuestStore((state) => state.mascotTraveling);
  const setMascotTraveling = useQuestStore((state) => state.setMascotTraveling);
  const panelOpen = useQuestStore((state) => state.panelOpen);
  const togglePanel = useQuestStore((state) => state.togglePanel);
  const selectedPOI = useQuestStore((state) => state.selectedPOI);
  const setPois = useQuestStore((state) => state.setPois);
  const setLoadingPOIs = useQuestStore((state) => state.setLoadingPOIs);
  const loadingPOIs = useQuestStore((state) => state.loadingPOIs);
  const error = useQuestStore((state) => state.error);
  const setError = useQuestStore((state) => state.setError);
  const [agentTriggerToken, setAgentTriggerToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadPOIs() {
      setLoadingPOIs(true);
      try {
        const response = await fetchNearbyPOIs({
          lat: activeCity.lat,
          lng: activeCity.lng,
          radius: activeCity.radius ?? 7,
          limit: 24,
        });
        if (cancelled) {
          return;
        }
        setPois(mergeWithSeeds(normalizePlaces(response, activeCity), activeCity.country));
        setError('');
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError.message);
          setPois([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingPOIs(false);
        }
      }
    }

    loadPOIs();

    return () => {
      cancelled = true;
    };
  }, [activeCity, setError, setLoadingPOIs, setPois]);

  useEffect(() => {
    const unlockAudio = () => primeAudio();
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    return () => window.removeEventListener('pointerdown', unlockAudio);
  }, []);

  return (
    <div className="map-shell relative h-full w-full overflow-hidden">
      <div className="grain" />
      <MapView />
      <CitySearch />
      <AgentPanel triggerToken={agentTriggerToken} showTrigger={false} />
      <UnlockToast />

      <div className="pointer-events-none absolute bottom-4 left-4 z-10 max-w-[18rem] md:left-6">
        <div className="pointer-events-auto pixel-panel bg-[var(--panel-bg)] px-4 py-3 shadow-2xl">
          <div className="stamp mb-2 inline-block text-[var(--accent)]">Quest HUD</div>
          <p className="font-display text-xl leading-tight text-[var(--text-primary)]">Collect stops. Plan route. Launch mascot.</p>
          <div className="mt-3 flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.1em]">
            <span className="pixel-chip px-2 py-1 text-slate-950">{collected.length} quests</span>
            <span className="pixel-chip px-2 py-1 text-slate-950">{activeCity.name}</span>
            <span className="pixel-chip px-2 py-1 text-slate-950">{selectedPOI ? 'detail open' : 'map focus'}</span>
          </div>
          <div className="mt-3 border-t border-white/10 pt-3 text-[11px] text-[var(--text-secondary)]">
            <p className="mb-2 text-[var(--text-primary)]">Legend</p>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1">
              <span>🥥 Beach</span>
              <span>💧 Waterfall</span>
              <span>🥾 Hike</span>
              <span>🛕 Temple</span>
              <span>🗿 Monument</span>
              <span>🎡 Amusement</span>
              <span>🌿 Nature</span>
              <span>⭐ Famous place</span>
            </div>
            <div className="mt-3 space-y-1">
              <p>⭐ hot pick</p>
              <p>🔥 must-see / most viral</p>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3">
        <button
          type="button"
          disabled={collected.length < 2}
          onClick={() => setAgentTriggerToken((token) => token + 1)}
          className="pointer-events-auto border-4 border-slate-950 bg-[#fff6d6] px-4 py-3 font-display text-[10px] uppercase tracking-[0.16em] text-slate-950 shadow-[8px_8px_0_#101010] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Plan With Agent
        </button>
        <button
          type="button"
          disabled={collected.length < 2}
          onClick={() => setMascotTraveling(!mascotTraveling)}
          className="pointer-events-auto border-4 border-slate-950 bg-[var(--accent)] px-4 py-3 font-display text-[10px] uppercase tracking-[0.16em] text-slate-950 shadow-[8px_8px_0_#101010] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {mascotTraveling ? 'Stop Mascot' : 'Send Mascot'}
        </button>
        <button
          type="button"
          onClick={togglePanel}
          className="pointer-events-auto border-4 border-slate-950 bg-[#fff6d6] px-4 py-3 font-display text-[10px] uppercase tracking-[0.16em] text-slate-950 shadow-[8px_8px_0_#101010]"
        >
          {panelOpen ? 'Hide Routebook' : 'Show Routebook'}
        </button>
      </div>

      <SidePanel />
      <PlaceDetailPanel />

      <div className="pointer-events-none absolute left-4 top-[6.6rem] z-20 max-w-[13rem] space-y-2 md:left-6">
        <div className="pixel-panel px-3 py-2 text-sm text-white/80">
          <p className="font-display text-[10px] uppercase tracking-[0.28em] text-[var(--electric)]">Active city</p>
          <p className="mt-1 font-display text-xl text-[var(--text-primary)]">{activeCity.name}</p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">Tap pins to unlock your route.</p>
        </div>

        {loadingPOIs && (
          <div className="pixel-panel px-3 py-2 text-sm text-white/75">
            Loading popular spots from GrabMaps...
          </div>
        )}

        {error && (
          <div className="pixel-panel px-3 py-2 text-sm text-red-100">
            {error}. Add `VITE_GRABMAPS_API_KEY` in `.env` to enable live data.
          </div>
        )}
      </div>

      <div className="pointer-events-none absolute bottom-2 left-6 z-20 text-[9px] font-mono text-white/45">
        © Grab | © OpenStreetMap contributors
      </div>
    </div>
  );
}
