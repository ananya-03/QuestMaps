import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { buildItinerary } from '../api/itinerary';
import useQuestStore from '../store/useQuestStore';
import DayGroup from './DayGroup';
import ManualPlaceSearch from './ManualPlaceSearch';
import ProgressBar from './ProgressBar';
import { playTravelStartSound, playUiClickSound } from '../utils/sound';

function EmptyState() {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/5 text-3xl">
        🧭
      </div>
      <h3 className="font-display text-xl text-[var(--text-primary)]">Start collecting city quests</h3>
      <p className="mt-2 max-w-xs text-sm text-[var(--text-secondary)]">
        Tap the glowing pins to unlock stops. QuestMaps will turn them into a multi-day route automatically.
      </p>
    </div>
  );
}

export default function SidePanel() {
  const pois = useQuestStore((state) => state.pois);
  const collected = useQuestStore((state) => state.collected);
  const itinerary = useQuestStore((state) => state.itinerary);
  const setItinerary = useQuestStore((state) => state.setItinerary);
  const setAccommodation = useQuestStore((state) => state.setAccommodation);
  const panelOpen = useQuestStore((state) => state.panelOpen);
  const mascotTraveling = useQuestStore((state) => state.mascotTraveling);
  const setMascotTraveling = useQuestStore((state) => state.setMascotTraveling);

  useEffect(() => {
    const collectedPOIs = pois.filter((poi) => collected.includes(poi.id));

    if (collectedPOIs.length === 0) {
      setItinerary([]);
      setAccommodation(null);
      return;
    }

    let cancelled = false;

    buildItinerary(collectedPOIs).then((result) => {
      if (cancelled) {
        return;
      }
      setItinerary(result.itinerary);
      setAccommodation(result.accommodation);
    });

    return () => {
      cancelled = true;
    };
  }, [collected, pois, setAccommodation, setItinerary]);

  const collectedPOIs = pois.filter((poi) => collected.includes(poi.id));

  return (
    <AnimatePresence>
      {panelOpen && (
        <motion.aside
          initial={{ x: '102%' }}
          animate={{ x: 0 }}
          exit={{ x: '102%' }}
          transition={{ type: 'spring', stiffness: 220, damping: 28 }}
          className="absolute right-0 top-0 z-20 h-full w-full max-w-[21rem] border-l-4 border-slate-950 bg-[var(--panel-bg)] shadow-2xl"
        >
          <div className="flex h-full flex-col">
            <header className="border-b-4 border-slate-950 bg-[var(--panel-accent)] px-6 pb-4 pt-8">
              <p className="font-display text-[10px] uppercase tracking-[0.3em] text-slate-950/70">Quest planner</p>
              <h2 className="mt-2 font-display text-3xl leading-none text-[var(--text-primary)]">Your Routebook</h2>
              <ProgressBar current={collected.length} total={pois.length} />
            </header>

            <ManualPlaceSearch />

            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
              {itinerary.length ? itinerary.map((day) => <DayGroup key={day.day} {...day} />) : <EmptyState />}
            </div>

            <footer className="border-t-4 border-slate-950 bg-[#fff6d6] px-6 py-4">
              <p className="font-display text-[10px] uppercase tracking-[0.28em] text-slate-950/70">Stay zone</p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {collectedPOIs.length >= 2
                  ? 'Best accommodation zone is calculated from the centroid of your collected places and shown on the map.'
                  : 'Collect at least 2 quest stops to generate a route and send the mascot on an adventure.'}
              </p>
              <div className="mt-4 border-4 border-slate-950 bg-white px-4 py-3 font-display text-[9px] uppercase tracking-[0.16em] text-slate-950/75">
                {mascotTraveling ? 'Mascot currently traveling' : 'Use the floating mascot button on the map to start travel mode.'}
              </div>
            </footer>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
