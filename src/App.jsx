import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchNearbyPOIs, normalizePlaces } from './api/grabmaps';
import { buildQuestRunOptions } from './api/questRun';
import AgentPanel from './components/AgentPanel';
import CitySearch from './components/CitySearch';
import MapView from './components/MapView';
import PlaceDetailPanel from './components/PlaceDetailPanel';
import SidePanel from './components/SidePanel';
import UnlockAnimation from './components/UnlockAnimation';
import UnlockToast from './components/UnlockToast';
import useQuestStore from './store/useQuestStore';
import { mergeWithSeeds } from './utils/constants';
import {
  playFoodRecoverySound,
  playHungerWarningSound,
  playLowLifeWarning,
  playMascotDeathSound,
  playTargetCycleSound,
  primeAudio,
} from './utils/sound';

export default function App() {
  const activeCity = useQuestStore((state) => state.activeCity);
  const pois = useQuestStore((state) => state.pois);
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
  const run = useQuestStore((state) => state.run);
  const triggerFlash = useQuestStore((state) => state.triggerFlash);
  const enterRunMode = useQuestStore((state) => state.enterRunMode);
  const exitRunMode = useQuestStore((state) => state.exitRunMode);
  const setRunOptions = useQuestStore((state) => state.setRunOptions);
  const setRunSelectedTargetId = useQuestStore((state) => state.setRunSelectedTargetId);
  const beginRunTravel = useQuestStore((state) => state.beginRunTravel);
  const [agentTriggerToken, setAgentTriggerToken] = useState(0);
  const previousRunStatusRef = useRef(run.status);
  const selectedRunTarget = useMemo(
    () => run.targetOptions.find((option) => option.poi.id === run.selectedTargetId) ?? null,
    [run.selectedTargetId, run.targetOptions]
  );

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

  useEffect(() => {
    if (!run.active || run.status !== 'loading_targets') {
      return;
    }

    const currentPoi = pois.find((poi) => poi.id === run.currentPoiId);
    if (!currentPoi) {
      return;
    }

    let cancelled = false;

    buildQuestRunOptions({
      currentPoi,
      pois,
      visitedIds: run.visitedIds,
    }).then((options) => {
      if (!cancelled) {
        setRunOptions(options);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pois, run.active, run.currentPoiId, run.status, run.visitedIds, setRunOptions]);

  useEffect(() => {
    if (!run.active) {
      previousRunStatusRef.current = run.status;
      return;
    }

    const previousStatus = previousRunStatusRef.current;
    if (run.status !== previousStatus) {
      if (run.status === 'ready' && (run.life < 32 || run.pinsSinceFood >= 2)) {
        playLowLifeWarning();
      }
      if (run.status === 'ready' && run.pinsSinceFood >= 2) {
        playHungerWarningSound();
        triggerFlash('HUNGER ALERT: Reach a food stop before one more pin.');
      }
      if (run.status === 'loading_targets' && previousStatus === 'traveling' && run.lastArrivalCategory === 'food') {
        playFoodRecoverySound();
      }
      if (run.status === 'game_over') {
        playMascotDeathSound();
      }
    }

    previousRunStatusRef.current = run.status;
  }, [run.active, run.lastArrivalCategory, run.life, run.pinsSinceFood, run.status, triggerFlash]);

  useEffect(() => {
    if (!run.active || !run.targetOptions.length || run.status !== 'ready') {
      return;
    }

    const currentIndex = Math.max(
      0,
      run.targetOptions.findIndex((option) => option.poi.id === run.selectedTargetId)
    );

    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        exitRunMode();
        return;
      }

      if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key.toLowerCase() === 'd') {
        event.preventDefault();
        const next = run.targetOptions[(currentIndex + 1) % run.targetOptions.length];
        playTargetCycleSound();
        setRunSelectedTargetId(next.poi.id);
        return;
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key.toLowerCase() === 'a') {
        event.preventDefault();
        const next = run.targetOptions[(currentIndex - 1 + run.targetOptions.length) % run.targetOptions.length];
        playTargetCycleSound();
        setRunSelectedTargetId(next.poi.id);
        return;
      }

      if (event.key.toLowerCase() === 'w' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (run.selectedTargetId) {
          beginRunTravel(run.selectedTargetId);
        }
        return;
      }

      if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        const foodOption =
          run.targetOptions.find((option) => option.poi.category === 'food') ??
          run.targetOptions[currentIndex];
        if (foodOption) {
          playTargetCycleSound();
          setRunSelectedTargetId(foodOption.poi.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [beginRunTravel, exitRunMode, run.active, run.selectedTargetId, run.status, run.targetOptions, setRunSelectedTargetId]);

  return (
    <div className="map-shell relative h-full w-full overflow-hidden">
      <div className="grain" />
      <MapView />
      <CitySearch />
      <AgentPanel triggerToken={agentTriggerToken} showTrigger={false} />
      <UnlockAnimation />
      <UnlockToast />

      {run.active && (run.pinsSinceFood >= 2 || run.status === 'game_over') && (
        <div className="pointer-events-none absolute left-1/2 top-5 z-[110] -translate-x-1/2">
          <div
            className={`pixel-panel px-6 py-4 text-center shadow-2xl ${
              run.status === 'game_over' ? 'quest-banner-danger' : 'quest-banner-warning'
            }`}
          >
            <p className="font-display text-[11px] uppercase tracking-[0.32em] text-slate-950/80">
              {run.status === 'game_over' ? 'Mascot Down' : 'Hunger Warning'}
            </p>
            <p className="mt-2 font-display text-2xl text-slate-950">
              {run.status === 'game_over'
                ? 'The mascot fainted.'
                : 'One more non-food stop will kill the mascot.'}
            </p>
            <p className="mt-2 text-sm text-slate-950/80">
              {run.status === 'game_over'
                ? 'Restart the quest run and route to a food stop sooner.'
                : 'Press S to snap to a food stop, then W to move.'}
            </p>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-4 left-4 z-10 max-w-[18rem] md:left-6">
        <div className="pointer-events-auto pixel-panel bg-[var(--panel-bg)] px-4 py-3 shadow-2xl">
          <div className="stamp mb-2 inline-block text-[var(--accent)]">Quest HUD</div>
          <p className="font-display text-xl leading-tight text-[var(--text-primary)]">
            {run.active ? 'Pick a start. Survive the route. Feed the mascot.' : 'Collect stops. Plan route. Launch mascot.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.1em]">
            <span className="pixel-chip px-2 py-1 text-slate-950">{collected.length} quests</span>
            <span className="pixel-chip px-2 py-1 text-slate-950">{activeCity.name}</span>
            <span className="pixel-chip px-2 py-1 text-slate-950">{run.active ? `${run.life} life` : selectedPOI ? 'detail open' : 'map focus'}</span>
          </div>
          {run.active && (
            <div className="mt-3 border-t border-white/10 pt-3 text-[11px] text-[var(--text-secondary)]">
              <p className="font-display text-[10px] uppercase tracking-[0.26em] text-[var(--electric)]">Quest Run</p>
              <div className="mt-2 h-3 overflow-hidden rounded-full border border-white/10 bg-white/5">
                <div className="h-full bg-[linear-gradient(90deg,#18c37e_0%,#ffd166_60%,#ff6b6b_100%)]" style={{ width: `${run.life}%` }} />
              </div>
              <p className="mt-2">{run.message}</p>
              <p className="mt-1">Pins since food: {run.pinsSinceFood} / 3</p>
              {run.pinsSinceFood >= 2 && (
                <p className="mt-2 rounded border border-[#ff6b6b]/40 bg-[#ff6b6b]/12 px-2 py-1 text-[#ffd6d6]">
                  Hunger danger: one more non-food stop and the mascot dies.
                </p>
              )}
              <p className="mt-1">Keys: `A/D` choose route, `W` go, `S` snap to food.</p>
              {selectedRunTarget && (
                <p className="mt-1 text-[var(--text-primary)]">
                  Target: {selectedRunTarget.poi.name} · {Math.round((selectedRunTarget.route.distance ?? 0) / 1000)} km ·
                  {' '}
                  -{selectedRunTarget.lifeCost} life
                </p>
              )}
            </div>
          )}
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
              <span>🍜 Food stop</span>
            </div>
            <div className="mt-3 space-y-1">
              <p>⭐ hot pick</p>
              <p>🔥 must-see / most viral</p>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3">
        {run.active ? (
          <>
            <button
              type="button"
              onClick={exitRunMode}
              className="pointer-events-auto border-4 border-slate-950 bg-[#fff6d6] px-4 py-3 font-display text-[10px] uppercase tracking-[0.16em] text-slate-950 shadow-[8px_8px_0_#101010]"
            >
              Exit Quest Run
            </button>
            <div className="pointer-events-auto border-4 border-slate-950 bg-[var(--accent)] px-4 py-3 font-display text-[10px] uppercase tracking-[0.16em] text-slate-950 shadow-[8px_8px_0_#101010]">
              {run.status === 'pick_start'
                ? 'Pick Start On Map'
                : run.status === 'loading_targets'
                  ? 'Routing...'
                  : run.status === 'traveling'
                    ? 'Mascot Moving'
                    : run.status === 'game_over'
                      ? 'Mascot Down'
                      : run.status === 'won'
                        ? 'Quest Cleared'
                        : 'Use W/A/S/D'}
            </div>
            <button
              type="button"
              onClick={togglePanel}
              className="pointer-events-auto border-4 border-slate-950 bg-[#fff6d6] px-4 py-3 font-display text-[10px] uppercase tracking-[0.16em] text-slate-950 shadow-[8px_8px_0_#101010]"
            >
              {panelOpen ? 'Hide Routebook' : 'Show Routebook'}
            </button>
          </>
        ) : (
          <>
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
              onClick={enterRunMode}
              className="pointer-events-auto border-4 border-slate-950 bg-[#53d7ff] px-4 py-3 font-display text-[10px] uppercase tracking-[0.16em] text-slate-950 shadow-[8px_8px_0_#101010]"
            >
              Start Quest Run
            </button>
            <button
              type="button"
              onClick={togglePanel}
              className="pointer-events-auto border-4 border-slate-950 bg-[#fff6d6] px-4 py-3 font-display text-[10px] uppercase tracking-[0.16em] text-slate-950 shadow-[8px_8px_0_#101010]"
            >
              {panelOpen ? 'Hide Routebook' : 'Show Routebook'}
            </button>
          </>
        )}
      </div>

      <SidePanel />
      <PlaceDetailPanel />

      <div className="pointer-events-none absolute left-4 top-[6.6rem] z-20 max-w-[13rem] space-y-2 md:left-6">
        <div className="pixel-panel px-3 py-2 text-sm text-white/80">
          <p className="font-display text-[10px] uppercase tracking-[0.28em] text-[var(--electric)]">Active city</p>
          <p className="mt-1 font-display text-xl text-[var(--text-primary)]">{activeCity.name}</p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {run.active ? 'Click a hotspot to start, then use mouse or keys to travel.' : 'Tap pins to unlock your route.'}
          </p>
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
