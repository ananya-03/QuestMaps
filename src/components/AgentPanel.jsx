import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { runPlannerAgent } from '../api/agent';
import useQuestStore from '../store/useQuestStore';
import { playUiClickSound } from '../utils/sound';

export default function AgentPanel({ triggerToken = 0, showTrigger = true }) {
  const pois = useQuestStore((state) => state.pois);
  const collected = useQuestStore((state) => state.collected);
  const activeCity = useQuestStore((state) => state.activeCity);
  const setItinerary = useQuestStore((state) => state.setItinerary);
  const [open, setOpen] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [stream, setStream] = useState('');
  const [result, setResult] = useState(null);

  const collectedPOIs = pois.filter((poi) => collected.includes(poi.id));

  async function runAgent() {
    if (collectedPOIs.length < 2) {
      return;
    }

    playUiClickSound();
    setOpen(true);
    setThinking(true);
    setStream('');
    setResult(null);

    const plan = await runPlannerAgent(collectedPOIs, activeCity?.name ?? 'the city', setStream);
    setThinking(false);

    if (plan) {
      setResult(plan);
      setItinerary(
        plan.days.map((day) => ({
          day: day.day,
          theme: day.theme,
          narrative: day.narrative,
          mealBreak: day.mealBreak,
          stops: day.stops,
          route: day.route,
        }))
      );
    }
  }

  useTrigger(triggerToken, runAgent);

  return (
    <>
      {showTrigger ? (
        <button
          type="button"
          onClick={runAgent}
          disabled={collectedPOIs.length < 2}
          className="absolute bottom-6 left-6 z-30 border-4 border-slate-950 bg-[#fff6d6] px-5 py-3 font-display text-[10px] uppercase tracking-[0.16em] text-slate-950 shadow-[8px_8px_0_#101010] disabled:opacity-40"
        >
          Plan With Agent
        </button>
      ) : null}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 250, damping: 28 }}
            className="absolute bottom-0 left-0 z-40 h-[52%] w-[min(100%-2rem,48rem)] border-r-4 border-t-4 border-slate-950 bg-[var(--panel-bg)] shadow-2xl"
          >
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b-4 border-slate-950 bg-[var(--panel-accent)] px-5 py-4">
                <div>
                  <p className="font-display text-[10px] uppercase tracking-[0.18em] text-slate-950/70">Quest Agent</p>
                  <p className="font-display text-base text-slate-950">{thinking ? 'Planning...' : 'Adventure Plan Ready'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="border-4 border-slate-950 bg-white px-2 py-1 font-display text-[10px] uppercase tracking-[0.12em] text-slate-950"
                >
                  Close
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4">
                {thinking && (
                  <div className="pixel-panel bg-[var(--panel-strong)] p-4 font-mono text-xs leading-relaxed text-[var(--electric)]">
                    {stream || 'Scanning quest graph...'}
                    <span className="cursor" />
                  </div>
                )}

                {!thinking && result && (
                  <div className="space-y-4">
                    {result.days.map((day) => (
                      <section key={day.day} className="pixel-panel overflow-hidden bg-[var(--panel-strong)]">
                        <div className="border-b-4 border-slate-950 bg-[var(--accent)] px-4 py-3">
                          <p className="font-display text-sm text-slate-950">
                            Day {day.day}: {day.theme}
                          </p>
                          <p className="mt-1 text-xs text-slate-950/75">{day.narrative}</p>
                        </div>
                        <ul className="space-y-2 px-4 py-4">
                          {day.stops.map((stop) => (
                            <li key={stop.poiId} className="flex items-start justify-between gap-3 text-sm">
                              <div>
                                <p className="text-[var(--text-primary)]">{stop.name}</p>
                                <p className="text-xs text-[var(--text-secondary)]">{stop.tip}</p>
                              </div>
                              <div className="text-right text-xs text-[var(--electric)]">
                                <p>{stop.arrivalTime}</p>
                                <p>{stop.duration}</p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function useTrigger(triggerToken, callback) {
  const previous = useRef(triggerToken);

  useEffect(() => {
    if (triggerToken && triggerToken !== previous.current) {
      callback();
    }
    previous.current = triggerToken;
  }, [callback, triggerToken]);
}
