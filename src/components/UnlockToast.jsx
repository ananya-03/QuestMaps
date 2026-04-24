import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import useQuestStore from '../store/useQuestStore';

export default function UnlockToast() {
  const pois = useQuestStore((state) => state.pois);
  const collected = useQuestStore((state) => state.collected);
  const [flash, setFlash] = useState(null);
  const prevCount = useRef(0);

  useEffect(() => {
    if (collected.length > prevCount.current) {
      const newId = collected[collected.length - 1];
      const poi = pois.find((item) => item.id === newId);
      if (poi) {
        setFlash(poi);
        window.setTimeout(() => setFlash(null), 1800);
      }
    }
    prevCount.current = collected.length;
  }, [collected, pois]);

  return (
    <AnimatePresence>
      {flash && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.7 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -30, scale: 1.05 }}
          className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center"
        >
          <div className="pixel-panel unlock-burst max-w-sm bg-[var(--panel-bg)] px-8 py-6 text-center">
            <div className="stamp mx-auto mb-3 inline-block text-[var(--accent)]">Quest Unlocked</div>
            <div className="mb-3 text-4xl">🏅</div>
            <p className="font-display text-xl text-[var(--text-primary)]">{flash.name}</p>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">{flash.address}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
