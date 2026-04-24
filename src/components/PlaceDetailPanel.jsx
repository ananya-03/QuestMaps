import { AnimatePresence, motion } from 'framer-motion';
import useQuestStore from '../store/useQuestStore';
import HotelWidget from './HotelWidget';
import { CATEGORY_EMOJI } from '../utils/constants';
import { playUiClickSound, playUnlockSound } from '../utils/sound';

const VIBE_TAGS = {
  attraction: ['Famous Place', 'Best Photos', 'Big Ticket'],
  nature: ['Open Air', 'Sunrise Ready', 'Wander Slow'],
  beach: ['Ocean View', 'Coconut Zone', 'Sunset Ready'],
  waterfall: ['Misty Trail', 'Freshwater', 'Photo Spot'],
  hike: ['Trail Time', 'Scenic Climb', 'Outdoor Quest'],
  amusement: ['Big Thrills', 'Queue Worthy', 'Theme Park'],
  monument: ['Iconic Landmark', 'Must See', 'Camera Ready'],
  temple: ['Sacred Site', 'Cultural Icon', 'Quiet Mornings'],
  food: ['Local Eats', 'Snack Break', 'Crowd Magnet'],
  culture: ['Heritage', 'Story Rich', 'Good Guide Stop'],
  nightlife: ['After Dark', 'Music', 'Late Energy'],
  custom: ['Player Added', 'Personal Pick', 'Flexible'],
};

export default function PlaceDetailPanel() {
  const selectedPOI = useQuestStore((state) => state.selectedPOI);
  const setSelectedPOI = useQuestStore((state) => state.setSelectedPOI);
  const collected = useQuestStore((state) => state.collected);
  const collectPOI = useQuestStore((state) => state.collectPOI);
  const removePOI = useQuestStore((state) => state.removePOI);

  const isCollected = selectedPOI ? collected.includes(selectedPOI.id) : false;
  const tags = VIBE_TAGS[selectedPOI?.category] ?? ['Point of Interest'];

  return (
    <AnimatePresence>
      {selectedPOI && (
        <motion.aside
          initial={{ x: '110%' }}
          animate={{ x: 0 }}
          exit={{ x: '110%' }}
          transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          className="absolute bottom-4 right-4 top-4 z-50 w-[min(92vw,20.5rem)] overflow-hidden rounded-[1.25rem] border-4 border-slate-950 bg-[var(--panel-bg)] shadow-[10px_10px_0_#101010]"
        >
          <div className="flex h-full flex-col">
            <div className="relative border-b-4 border-slate-950 bg-[linear-gradient(135deg,#ff5d9e_0%,#43d7ff_48%,#ffd400_100%)] px-5 pb-5 pt-6">
              <button
                type="button"
                onClick={() => {
                  playUiClickSound();
                  setSelectedPOI(null);
                }}
                className="absolute right-4 top-4 border-4 border-slate-950 bg-white px-2 py-1 font-display text-[9px] uppercase tracking-[0.14em] text-slate-950"
              >
                Close
              </button>
              <div className="stamp mb-3 inline-block text-slate-950">Hotspot</div>
              <p className="mb-2 text-4xl">{CATEGORY_EMOJI[selectedPOI.category] ?? '📍'}</p>
              <h2 className="max-w-[15rem] font-display text-lg leading-snug text-slate-950">{selectedPOI.name}</h2>
              <p className="mt-2 text-xs text-slate-950/75">{selectedPOI.address}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span key={tag} className="border-2 border-slate-950 bg-white/50 px-2 py-1 text-[10px] uppercase tracking-[0.12em] text-slate-950">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
              <section className="pixel-panel bg-[var(--panel-strong)] p-4">
                <p className="mb-3 font-display text-[10px] uppercase tracking-[0.22em] text-[var(--electric)]">Crowd Levels</p>
                <div className="flex h-20 items-end gap-2">
                  {[
                    { label: 'AM', value: 0.35 },
                    { label: 'Noon', value: 0.88 },
                    { label: 'PM', value: 0.64 },
                    { label: 'Night', value: 0.46 },
                  ].map((slot) => (
                    <div key={slot.label} className="flex flex-1 flex-col items-center gap-1">
                      <div className="w-full border-2 border-slate-950" style={{ height: `${slot.value * 100}%`, backgroundColor: slot.value > 0.75 ? '#ff5d9e' : slot.value > 0.5 ? '#ffd400' : '#43d7ff' }} />
                      <span className="text-[9px] text-[var(--text-secondary)]">{slot.label}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="pixel-panel bg-[var(--panel-strong)] p-4">
                <p className="mb-2 font-display text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">Insider Tip</p>
                <p className="text-sm text-[var(--text-secondary)]">
                  Hit this stop early if you want cleaner photos, then use the surrounding blocks for food or coffee before moving on.
                </p>
              </section>

              <HotelWidget poi={selectedPOI} />
            </div>

            <div className="border-t-4 border-slate-950 bg-[#fff6d6] px-5 py-4">
              <button
                type="button"
                onClick={() => {
                  if (isCollected) {
                    playUiClickSound();
                    removePOI(selectedPOI.id);
                  } else {
                    const added = collectPOI(selectedPOI.id);
                    if (added) {
                      playUnlockSound();
                    }
                  }
                }}
                className={`w-full border-4 border-slate-950 px-4 py-3 font-display text-[10px] uppercase tracking-[0.18em] text-slate-950 ${
                  isCollected ? 'bg-white' : 'bg-[var(--accent)]'
                }`}
              >
                {isCollected ? 'Remove From Quest' : 'Add To Quest'}
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
