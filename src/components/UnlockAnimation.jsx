import { useEffect } from 'react';
import useQuestStore from '../store/useQuestStore';

export default function UnlockAnimation() {
  const flash = useQuestStore((state) => state.flash);
  const clearFlash = useQuestStore((state) => state.clearFlash);

  useEffect(() => {
    if (!flash.visible) {
      return undefined;
    }

    const timer = window.setTimeout(() => clearFlash(), 1100);
    return () => window.clearTimeout(timer);
  }, [flash.visible, clearFlash]);

  if (!flash.visible) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
      <div className="pixel-panel unlock-flash relative overflow-hidden px-10 py-8 text-center shadow-2xl">
        <div className="scan-line absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-cyan-300/30 to-transparent" />
        <p className="mb-2 font-display text-[10px] uppercase tracking-[0.36em] text-[var(--electric)]">Quest unlocked</p>
        <h2 className="font-display text-3xl text-[var(--text-primary)]">{flash.poiName}</h2>
      </div>
    </div>
  );
}
